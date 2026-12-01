# Dados pessoais e auditoria — estrutura auditável, retrato ou referência

## 1. Princípio

Todo módulo nasce sobre uma **estrutura auditável**: a escrita relevante deixa rastro de quem, quando, o quê e o antes e depois, num registro só de inserção, gravado na mesma transação. Nada que a auditoria ou outro dado referencia é apagado: encerra-se por estado.

Toda coluna nova responde a uma pergunta antes de existir: **este dado influencia dado de outro lugar, ou só vale no momento da criação?**
- **Referência viva:** o dado segue a fonte. Guarda-se o id (FK ou leitura pela porta), e a mudança na fonte aparece em todo lugar.
- **Retrato congelado:** o dado vale como era no momento. Guarda-se a cópia, com a data e a origem, e ela nunca é atualizada quando a fonte muda.

Dado pessoal é **classificado** no schema, com a finalidade escrita. O **sensível** é cifrado na aplicação. O prazo de guarda é escrito na spec e pode ser **permanente**, com a base legal escrita. A saída não é mascarada: a proteção é **quem recebe**, pela autorização e pelo `select`.

## 2. Por quê

Sem rastro, "quem mudou a conta deste cadastro?" não tem resposta, e a resposta costuma ser exigida depois, quando já não dá para reconstruir. Apagar o registro apaga junto a prova do que aconteceu, e a FK que apontava para ele passa a apontar para o nada. Por isso o ciclo de vida é por estado, e a auditoria guarda o retrato do que mudou, sem depender da linha original existir.

A pergunta "referência ou retrato?" é a que mais erra em silêncio. Um preço copiado como referência faz a matrícula antiga mudar de valor quando o curso muda de preço. Um nome copiado como retrato fica velho na tela para sempre. As duas formas estão certas, cada uma para um tipo de dado, e a escolha precisa ser feita de propósito.

A LGPD pede segurança desde a concepção (art. 46, § 2º), dado só com finalidade (art. 6º, III) e eliminação ao fim do tratamento, **ressalvadas** as hipóteses de conservação do art. 16, como o cumprimento de obrigação legal ou regulatória. Guardar para sempre é legítimo quando a base legal está escrita, e é isso que torna a guarda defensável. Mascarar a saída protege pouco quando quem recebe já pode ver o dado; o que protege é não entregar a quem não pode, nem entregar o campo que a tela não usa.

## 3. Exemplo

Todos os trechos são do [gabarito](./gabarito.md).

### Classificação e finalidade no schema

```prisma
model Enrollment {
  id                 Int              @id @default(autoincrement())
  /// @pessoal finalidade: contato sobre o curso
  studentEmail       String           @db.VarChar(254)
  /// @sensivel finalidade: adaptação das aulas (dado de saúde, LGPD art. 5º, II) — cifrado pelo FieldCipher
  accessibilityNeeds String?
  /// retrato: o preço do curso no momento da matrícula; nunca atualizado
  priceCents         Int
  status             EnrollmentStatus @default(ACTIVE)   // ACTIVE → CANCELLED; nunca DELETE
  courseId           Int                                 // referência viva: o curso é do dono dele
  ...
}
```

A spec registra, para cada tabela com `@pessoal`: a finalidade, a base legal e o prazo de guarda ("permanente: obrigação legal de guardar o histórico acadêmico", por exemplo).

### Referência ou retrato

```text
              referência viva                         retrato congelado
matrícula ──courseId──► curso                 matrícula.priceCents = 10000 (em 03/02)
o curso muda de título → a tela mostra o novo o curso passa a custar 12000 → a matrícula continua 10000
guarda: o id                                   guarda: o valor; a data é o createdAt da matrícula
```

O retrato de dado de outro dono é lido pela porta no momento da criação (`findPriceCents`) e gravado pelo dono da tabela que o guarda. Ele nunca é "sincronizado" depois: se a regra pede o valor atual, era referência.

### Rastro na mesma transação

```ts
// enrollments/enrollments.repository.ts — a mudança e o rastro juntos; tabela de auditoria do próprio módulo
async cancel(id: number, actorId: number) {
  return this.db.$transaction(async (tx) => {
    const before = await tx.enrollment.findUniqueOrThrow({ where: { id }, select: ENROLLMENT_SUMMARY });
    const after = await tx.enrollment.update({ where: { id }, data: { status: 'CANCELLED' }, select: ENROLLMENT_SUMMARY });
    await tx.enrollmentAudit.create({ data: { enrollmentId: id, action: 'cancel', actorId, before, after } });
    return after;
  });
}
```

- A tabela de auditoria é **do módulo** (`enrollment_audit`), escrita pelo repositório dele: não abre exceção ao dono único. Relatório que cruza a auditoria de vários módulos é read model (`consultas.md`).
- Ela é só de inserção, guarda ids como valores (sem FK) e o antes e depois como retrato. Por isso continua válida mesmo quando um rascunho que ela cita é apagado.
- Campo `@sensivel` que entre no antes e depois vai **cifrado**, como está na tabela.
- Escrita relevante é a que muda estado de negócio ou dado pessoal: criar, cancelar, decidir, mudar contato ou dado financeiro. A spec lista as do módulo.

### Encerrar por estado, apagar só o que nada referencia

`DELETE` físico só de registro que **nada** referencia, como a aula em rascunho que nenhum aluno concluiu (o `onDelete: Restrict` garante). O que já foi referenciado, por outra tabela ou por um processo, muda de estado (`CANCELLED`, `closedAt`) e continua lá.

### Sensível cifrado na aplicação

```ts
// core/crypto — interface nossa; a chave vem do ambiente ou de um cofre, nunca do banco
export interface FieldCipher {
  encrypt(plain: string): string;   // AES-256-GCM, com o id da chave no prefixo (para trocar a chave depois)
  decrypt(stored: string): string;
}
```

O repositório cifra ao gravar e decifra ao ler, porque só ele toca o banco. A busca exata por um campo cifrado usa uma coluna à parte com o HMAC do valor (*blind index*); busca por trecho num campo cifrado não existe, e isso é decidido na spec. Cifrar no banco (`pgcrypto`) faz a chave passar pela consulta e pelo log, e não é usado.

### Saída sem máscara, entrega controlada

- Só recebe o dado quem pode e vai usar: autorização pelo recurso (`seguranca.md`).
- Só sai o campo que a tela usa: o `select` de saída é o contrato (`consultas.md`).
- Dado pessoal nunca vai para log, mensagem de erro, payload de fila ou URL.

## 4. Checklist

- [ ] Toda escrita relevante grava o rastro (quem, quando, o quê, antes e depois) na tabela de auditoria do módulo, na mesma transação?
- [ ] A auditoria é só de inserção, sem FK, com o antes e depois como retrato?
- [ ] Registro referenciado por outra tabela ou pela auditoria encerra por estado, e `DELETE` físico só existe para o que nada referencia?
- [ ] Cada coluna derivada de outro lugar foi decidida como referência viva (id) ou retrato (valor, data e origem), e o retrato nunca é sincronizado depois?
- [ ] Todo campo pessoal tem `@pessoal` ou `@sensivel` no schema, com a finalidade?
- [ ] A spec registra, por tabela com dado pessoal, a finalidade, a base legal e o prazo de guarda, inclusive quando é permanente?
- [ ] Campo `@sensivel` é cifrado na aplicação pelo `FieldCipher`, com a chave fora do banco, e a busca exata usa *blind index*?
- [ ] A saída só chega a quem pode e vai usar, e só com os campos que a tela usa?
- [ ] Nenhum dado pessoal em log, mensagem de erro, payload de fila ou URL?

## 5. Cross-links

- Autorização pelo recurso e o que sai na resposta: `seguranca.md`.
- `select` de saída como contrato e read model: `consultas.md`.
- `onDelete` pela semântica e `Timestamptz(3)`: `modelagem-prisma.md`.
- Transação no repositório do dono: `escrita-entre-modulos.md`.
- Encapsular a criptografia atrás de uma interface nossa: `../../clean-code/reference/fronteiras.md`.
