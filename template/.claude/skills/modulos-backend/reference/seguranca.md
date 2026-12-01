# Segurança no back — a API é a última palavra

## 1. Princípio

A API é o único lugar onde a regra é garantida: o front pode ser contornado por qualquer um com o navegador aberto. Toda rota:
- **autentica** por padrão (pública só por marca explícita);
- **autoriza pelo recurso**, não só pelo papel: "esta pessoa pode mexer **neste** curso?";
- **aceita só o que o DTO declara**;
- **responde sem revelar** o que não foi perguntado.

Segredo vive no ambiente, senha e token vivem como hash, e todo trabalho caro ou sensível tem limite de requisições.

## 2. Por quê

Controle de acesso quebrado é o primeiro risco do OWASP Top 10 (2025). Na forma de API, ele é o BOLA (*Broken Object Level Authorization*), o primeiro do OWASP API Security Top 10: a rota confere o papel, mas não confere que o objeto do id é daquela pessoa. Trocar `/courses/41` por `/courses/42` é o ataque mais barato que existe.

Corpo aceito sem lista fechada vira *mass assignment*: o cliente manda `isPublished: true` num campo que ninguém expôs. Erro com detalhe do banco entrega o schema a quem procura. E rota de login sem limite é convite a tentativa e erro.

## 3. Exemplo

Todos os trechos são do [gabarito](./gabarito.md).

### Autenticado por padrão, público por marca

O guard de autenticação é **global**. Rota pública leva `@Public()`, e a lista de públicas se lê com um `grep`. Esquecer o decorador fecha a rota, nunca a abre.

### Autorização pelo recurso, no service, com o dono

```ts
// courses/courses.service.ts
async update(id: number, changes: UpdateCourseDto, caller: RequestUser) {
  const course = await this.findById(id);
  this.assertCanManage(course, caller); // papel E vínculo com este curso
  return this.repository.update(id, changes);
}

private assertCanManage(course: { authorId: number }, caller: RequestUser) {
  if (caller.role !== 'ADMIN' && course.authorId !== caller.id) {
    throw new NotFoundException('Curso não encontrado'); // não revela que o curso existe
  }
}
```

A regra de quem pode é do **dono do recurso**. Outro módulo pergunta pela porta (`canManage(courseId, userId)`), nunca refaz a conta. Listagem filtra no `where` do repositório pelo que a pessoa pode ver; não traz tudo para filtrar depois.

Produto com várias organizações filtra pela organização no `where` de **toda** consulta do repositório, e o teste roda com duas organizações. A política de linha do Postgres (RLS) como rede de segurança atrás desse filtro é a evolução registrada para dado sensível de várias organizações: exige uma transação por consulta com `set_config` e um papel de banco sem privilégio de dono, e só entra com essa necessidade.

### Só entra o que o DTO declara

```ts
// main.ts
app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
```

O DTO de atualização lista os campos editáveis, e campo que só a regra muda (`isPublished`, `authorId`) não está nele. O repositório recebe um tipo próprio (`CourseChanges`), nunca o corpo da requisição. Todo texto tem `@MaxLength`, toda lista `@ArrayMaxSize`, todo número limite. Paginação tem teto (`consultas.md`).

### Consulta sem injeção

Prisma parametriza. `$queryRaw` só com *tagged template* (`` $queryRaw`… ${value}` ``), nunca `$queryRawUnsafe` com texto montado. Ordenação e filtro vindos do cliente passam por lista fechada (`enum` no DTO), nunca viram nome de coluna direto.

### Resposta que não revela

- Erro com a mensagem do conceito, sem nome de coluna, constraint ou stack (`vocabulario-e-ordem.md`, filtro global).
- Recurso que a pessoa não pode ver responde **404**, não 403, quando o 403 confirmaria que ele existe.
- "Esqueci a senha" responde igual, exista ou não a conta.
- `select` de saída nunca inclui hash de senha, token ou campo interno: o recorte é constante com `satisfies`, revisada como contrato.

### Segredo, senha e token

- Segredo só no ambiente (`.env` fora do git), lido por um config tipado em `core/` e **validado ao subir**: faltou variável ou o valor é inválido, a API não sobe e diz qual. Log nunca imprime segredo nem token.
- Senha com bcrypt (ou argon2), custo configurado. Token de uso único (convite, link, redefinição): aleatório de 32 bytes, gravado como **hash** (SHA-256), com validade e invalidado ao usar ou reemitir.
- JWT com segredo forte, validade curta e propósito no payload (sessão × redefinição); o de redefinição morre ao trocar a senha.
- **Sessão revogável:** a pessoa tem `sessionVersion`, que vai no token e é conferida a cada requisição (leitura enxuta, cacheável no dono). Trocar a senha, sair de todos os dispositivos ou desativar a pessoa soma 1, e todo token antigo é recusado na hora. *Refresh token* rotativo, gravado como hash e invalidado em família ao ser reusado, entra quando houver app móvel ou sessão longa. Segundo fator em ato de autoridade é decisão da spec.

### Sessão por cookie

Cookie `httpOnly`, `Secure`, `SameSite=Lax` (ou `Strict`). Se a API aceita outra origem com credenciais, o CORS lista as origens (nunca `*` com credenciais) e a mutação confere o `Origin` ou um token anti-CSRF.

### Limite de requisições e cabeçalhos

`@nestjs/throttler` global, mais estrito em login, "esqueci a senha", envio de e-mail e rota pública com corpo; com mais de uma instância, o contador fica no Redis (`cache-e-filas.md`). `helmet()` no `main.ts`.

### Fluxo de negócio sensível

Limite de requisições conta pedidos por IP ou por conta; ele não vê cem cadastros falsos vindos de cem IPs. Fluxo que vale dinheiro ou abre acesso (cadastro público, compra, convite, resgate) é protegido **como fluxo** (OWASP API6:2023, *Unrestricted Access to Sensitive Business Flows*), com medidas decididas na spec:
- limite **por fluxo** e pelo dado de negócio (por documento, por e-mail, por curso), não só por IP;
- verificação humana em rota pública que cria algo;
- confirmação por e-mail antes de o pedido valer;
- revisão manual quando o volume foge do padrão.

### Chamada para fora e arquivo

- URL de saída montada com dado do cliente é **SSRF**: a API chama só hosts de uma lista fechada, com tempo limite.
- Upload: tipo conferido pelo conteúdo (não só pela extensão), tamanho máximo, nome gerado pelo servidor e armazenamento fora da pasta pública. Download sensível só por rota autenticada que confere o recurso.

### Integração externa

A resposta de um serviço externo é **entrada não confiável**, como o corpo de uma requisição (OWASP API10:2023, *Unsafe Consumption of APIs*). O cliente do serviço:
- mora em `core/integrations/<serviço>/` e implementa a porta que o módulo consumidor declarou, como o `Mailer`;
- chama com **tempo limite**, e nunca dentro de uma transação;
- **valida o formato** da resposta por schema antes de usar; resposta fora do formato é falha da integração;
- repete só **leitura** ou operação idempotente, com espera crescente; o resto falha na primeira e, se precisar, vai para a fila;
- traduz a falha para o conceito: `ServiceUnavailableException` (503) "A consulta a <serviço> está indisponível; tente mais tarde", com o detalhe técnico só no log.

*Circuit breaker* (parar de chamar depois de N falhas seguidas) entra só com volume medido.

### Auditoria e dado pessoal

Ação sensível (decisão, troca de senha, alteração de conta bancária) grava quem, quando e o quê num registro só de inserção, a tabela de auditoria do módulo (`dados-pessoais.md`). Log não carrega CPF, conta nem e-mail de terceiro; se precisar correlacionar, usa o id.

### Dependência

`npm audit` no CI, sem vulnerabilidade alta aberta; pacote novo só com necessidade (`clean-code`, complexidade e dependências).

## 4. Checklist

- [ ] O guard de autenticação é global, e toda rota pública tem marca explícita?
- [ ] Toda rota com id confere que **aquele** recurso é da pessoa (BOLA), no service do dono?
- [ ] Listagem filtra no `where` pelo que a pessoa pode ver?
- [ ] Com várias organizações, toda consulta filtra pela organização, testado com duas?
- [ ] `ValidationPipe` com `whitelist` e `forbidNonWhitelisted`, e o DTO de atualização sem campo que só a regra muda?
- [ ] Texto, lista e número com limite no DTO; paginação com teto?
- [ ] Nenhum `$queryRawUnsafe`, e ordenação/filtro do cliente por lista fechada?
- [ ] Erro sem detalhe técnico; 404 quando o 403 revelaria existência; "esqueci a senha" com resposta igual?
- [ ] Nenhum `select` de saída com hash, token ou campo interno?
- [ ] Trocar a senha ou desativar a pessoa derruba as sessões dela (`sessionVersion`)?
- [ ] Segredo só no ambiente, com o config validado ao subir; log sem segredo, token ou dado pessoal?
- [ ] Senha com bcrypt/argon2; token de uso único gravado como hash, com validade e invalidação?
- [ ] Cookie `httpOnly`/`Secure`/`SameSite`; CORS com lista de origens; CSRF tratado se houver outra origem?
- [ ] Throttler global, mais estrito nas rotas sensíveis; `helmet()` ligado?
- [ ] Chamada para fora só para hosts de lista fechada (SSRF), dentro de adapter?
- [ ] Upload com tipo pelo conteúdo, tamanho máximo, nome do servidor e fora da pasta pública?
- [ ] Ação sensível auditada em registro só de inserção?
- [ ] `npm audit` sem vulnerabilidade alta aberta?
- [ ] Fluxo sensível (cadastro público, compra, convite) tem proteção de fluxo decidida na spec, além do limite de requisições?
- [ ] Integração externa em `core/integrations/`, com tempo limite, resposta validada por schema, nova tentativa só em leitura e falha traduzida para 503 com o conceito?

## 5. Cross-links

- Erro com mensagem do conceito, filtro global: `vocabulario-e-ordem.md`.
- Limite de requisições com Redis: `cache-e-filas.md`.
- Recorte de `select` como contrato: `anatomia-do-modulo.md`.
- O lado do front (token fora do JavaScript, XSS, redirecionamento): `../../frontend-modules/reference/security.md`.
