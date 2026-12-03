# Personal data and audit — auditable structure, snapshot or reference

## 1. Principle

Every module is born on an **auditable structure**: a relevant write leaves a trail of who, when, what and the before and after, in an insert-only record, written in the same transaction. Nothing that the audit or other data references is deleted: it ends by state.

Every new column answers a question before it exists: **does this data influence data elsewhere, or does it only hold at the moment of creation?**
- **Live reference:** the data follows the source. The id is stored (FK or read through the port), and a change in the source shows up everywhere.
- **Frozen snapshot:** the data holds as it was at the moment. The copy is stored, with the date and origin, and it is never updated when the source changes.

Personal data is **classified** in the schema, with the purpose written down. The **sensitive** one is encrypted in the application. The retention period is written down and may be **permanent**, with the legal basis written down. The output is not masked: the protection is **who receives**, through authorization and the `select`.

## 2. Why

Without a trail, "who changed this registration's account?" has no answer, and the answer is usually demanded later, when it can no longer be reconstructed. Deleting the record deletes along with it the proof of what happened, and the FK that pointed to it now points to nothing. That is why the life cycle is by state, and the audit keeps the snapshot of what changed, without depending on the original row existing.

The question "reference or snapshot?" is the one that fails most silently. A price copied as a reference makes the old enrollment change value when the course changes price. A name copied as a snapshot stays stale on screen forever. Both forms are right, each for one kind of data, and the choice has to be made on purpose.

The LGPD asks for security by design (art. 46, § 2), data only with a purpose (art. 6, III) and deletion at the end of processing, **except** for the retention cases of art. 16, such as compliance with a legal or regulatory obligation. Keeping forever is legitimate when the legal basis is written down, and that is what makes the retention defensible. Masking the output protects little when the recipient can already see the data; what protects is not delivering to someone who cannot, nor delivering a field the screen does not use.

## 3. Example

All snippets are from the [worked example](./worked-example.md).

### Classification and purpose in the schema

```prisma
model Enrollment {
  id                 Int              @id @default(autoincrement())
  /// @pessoal finalidade: contato sobre o curso
  studentEmail       String           @db.VarChar(254)
  /// @sensivel finalidade: adaptação das aulas (dado de saúde, LGPD art. 5º, II) — cifrado pelo FieldCipher
  accessibilityNeeds String?
  /// snapshot: the course price at the moment of enrollment; never updated
  priceCents         Int
  status             EnrollmentStatus @default(ACTIVE)   // ACTIVE → CANCELLED; never DELETE
  courseId           Int                                 // live reference: the course belongs to its owner
  ...
}
```

The project documentation records, for each table with `@pessoal`: the purpose, the legal basis and the retention period ("permanent: legal obligation to keep the academic history", for example).

### Reference or snapshot

```text
              live reference                          frozen snapshot
enrollment ──courseId──► course               enrollment.priceCents = 10000 (on 03/02)
the course changes title → screen shows new   the course now costs 12000 → the enrollment stays 10000
stores: the id                                stores: the value; the date is the enrollment's createdAt
```

The snapshot of another owner's data is read through the port at the moment of creation (`findPriceCents`) and written by the owner of the table that stores it. It is never "synchronized" afterwards: if the rule asks for the current value, it was a reference.

### Trail in the same transaction

```ts
// enrollments/enrollments.repository.ts — the change and the trail together; audit table of the module itself
async cancel(id: number, actorId: number) {
  return this.db.$transaction(async (tx) => {
    const before = await tx.enrollment.findUniqueOrThrow({ where: { id }, select: ENROLLMENT_SUMMARY });
    const after = await tx.enrollment.update({ where: { id }, data: { status: 'CANCELLED' }, select: ENROLLMENT_SUMMARY });
    await tx.enrollmentAudit.create({ data: { enrollmentId: id, action: 'cancel', actorId, before, after } });
    return after;
  });
}
```

- The audit table is **the module's** (`enrollment_audit`), written by its repository: it does not open an exception to the single owner. A report that crosses the audit of several modules is a read model (`queries.md`).
- It is insert-only, stores ids as values (without FK) and the before and after as a snapshot. That is why it stays valid even when a draft it mentions is deleted.
- A `@sensivel` field that enters the before and after goes **encrypted**, as it is in the table.
- A relevant write is one that changes business state or personal data: create, cancel, decide, change contact or financial data. The project documentation lists the module's.

### End by state, delete only what nothing references

Physical `DELETE` only of a record that **nothing** references, such as the draft lesson that no student has completed (`onDelete: Restrict` guarantees it). What has already been referenced, by another table or by a process, changes state (`CANCELLED`, `closedAt`) and stays there.

### Sensitive encrypted in the application

```ts
// core/crypto — our own interface; the key comes from the environment or a vault, never from the database
export interface FieldCipher {
  encrypt(plain: string): string;   // AES-256-GCM, with the key id in the prefix (to change the key later)
  decrypt(stored: string): string;
}
```

The repository encrypts on write and decrypts on read, because only it touches the database. Exact search by an encrypted field uses a separate column with the HMAC of the value (*blind index*); substring search on an encrypted field does not exist, and that is decided and documented. Encrypting in the database (`pgcrypto`) makes the key pass through the query and the log, and is not used.

### Output without masking, controlled delivery

- Only who can and will use it receives the data: authorization by resource (`security.md`).
- Only the field the screen uses goes out: the output `select` is the contract (`queries.md`).
- Personal data never goes to a log, error message, queue payload or URL.

## 4. Checklist

- [ ] Does every relevant write record the trail (who, when, what, before and after) in the module's audit table, in the same transaction?
- [ ] Is the audit insert-only, without FK, with the before and after as a snapshot?
- [ ] Does a record referenced by another table or by the audit end by state, and does physical `DELETE` exist only for what nothing references?
- [ ] Was each column derived from elsewhere decided as a live reference (id) or snapshot (value, date and origin), and is the snapshot never synchronized afterwards?
- [ ] Does every personal field have `@pessoal` or `@sensivel` in the schema, with the purpose?
- [ ] Does the project documentation record, per table with personal data, the purpose, the legal basis and the retention period, including when it is permanent?
- [ ] Is a `@sensivel` field encrypted in the application by `FieldCipher`, with the key outside the database, and does exact search use a *blind index*?
- [ ] Does the output only reach who can and will use it, and only with the fields the screen uses?
- [ ] No personal data in a log, error message, queue payload or URL?

## 5. Cross-links

- Authorization by resource and what goes out in the response: `security.md`.
- Output `select` as a contract and read model: `queries.md`.
- `onDelete` by semantics and `Timestamptz(3)`: `prisma-modeling.md`.
- Transaction in the owner's repository: `cross-module-writes.md`.
- Encapsulating the cryptography behind our own interface: `../../clean-code/reference/fronteiras.md`.
