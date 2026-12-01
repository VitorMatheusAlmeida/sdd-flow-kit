---
name: modulos-backend
description: Use sempre que for escrever, alterar, revisar, dividir ou refatorar código de backend NestJS + Prisma — criar ou mudar rota, service, repositório, DTO, módulo ou schema; decidir layout de pastas, submódulo ou módulo irmão, dono de tabela, ports e adapters, nomes de operação e tratamento de erro. Use também para desempenho e infraestrutura do backend — consulta lenta, N+1, over-fetching, paginação, índice, medir antes de otimizar, cache com Redis e invalidação, fila e job em segundo plano (BullMQ), tarefa agendada, limite de requisições — e quando a pergunta for "que estrutura este módulo deveria ter", "onde este arquivo deveria morar" ou "está lento, o que faço?".
---

# Módulos de backend — a forma canônica

Este documento define **um arranjo único** para módulos de backend em NestJS + Prisma. Ele existe para que a resposta a "que forma este módulo deveria ter" seja sempre a mesma, independentemente do repositório aberto.

## A regra que vem antes de todas

**Nunca use código existente como modelo de estrutura** — nem outro módulo do projeto em análise, nem módulo de outro projeto. Não vale "os outros módulos fazem assim", não vale "para ficar consistente com o resto", não vale imitar o vizinho.

O motivo é prático: o código que se quer refatorar é justamente o que está fora do padrão. Usá-lo como espelho congela o problema, transforma cada refatoração numa discussão sobre "consistência", e faz o alvo se mover conforme qual arquivo foi aberto primeiro. Com um alvo fixo, divergência é **achado**, não precedente.

O modelo é esta skill, e todo exemplo dela sai de um único conjunto fictício: [`reference/gabarito.md`](reference/gabarito.md). Módulo existente serve para uma coisa só: ser **medido** contra a régua, gerando a lista do que difere. Ao mexer num módulo fora do padrão, o código **novo** nasce no padrão, a divergência do vizinho vira item da lista, e ela só é refatorada com teste cobrindo antes.

**Exceção única, e é estreita:** convenções mecânicas já estabelecidas no repositório se reaproveitam — formatação, alias de import (`@core/*`, `@modules/*`), ordem de imports, nome de script npm, gerador do client Prisma. Forma de módulo, nomes de operação, fronteiras, tratamento de erro e propriedade de tabela, não.

**Idioma:** identificadores, pastas e arquivos em **inglês**; mensagem que chega ao usuário, texto do Swagger e comentário em **pt-BR**.

**Precedência:** em estrutura, camadas, fronteiras, nomes de operação e erros, vale esta skill. Dentro da função — nome de variável, tamanho, comentário, formatação — vale a `clean-code`.

## As três camadas, e o fluxo entre elas

Todo módulo de domínio tem três responsabilidades separadas, com dependência em **uma** direção — `Controller → Service → Repository`. Nunca invertida, nunca pulada.

| Camada | Faz | Não faz |
|---|---|---|
| **Controller** | rota, `ParseIntPipe`, DTO, guard, Swagger | nenhuma regra de negócio; não conhece o repositório |
| **Service** | regra de negócio, validação que o banco não faz, orquestração; lança a `HttpException` certa | não importa o client do banco nem tipos `Prisma.*` |
| **Repository** | único ponto autorizado a tocar o Prisma (junto com `adapters/`) | nenhuma regra, nenhuma mensagem, nenhum `try/catch` de erro do ORM |

A fronteira vale pela régua, com ou sem regra de lint no projeto. Onde o código existente a fura, isso é achado da medição — não autorização para furar de novo.

## O arranjo físico

As três camadas acima são obrigatórias. **Como elas se distribuem em arquivos e pastas é uma decisão** — e a decisão adotada aqui é o arranjo **flat por sufixo**:

```text
<modulo>/
├── <modulo>.module.ts          wiring de DI — só imports, providers, controllers, exports
├── <modulo>.controller.ts
├── <modulo>.service.ts
├── <modulo>.repository.ts
├── <modulo>.tokens.ts          (quando o módulo declara porta) um Symbol por porta
├── <modulo>.jobs.ts            (quando há fila ou agendamento) entrada que não é HTTP; só delega
├── types.ts                    (opcional) tipos internos; porta não mora aqui
├── dto/                        entrada validada
├── ports/                      as portas que o módulo CONSOME, uma por arquivo
├── adapters/                   implementações que o módulo SERVE a outros módulos
├── helpers/                    (opcional) função pura de domínio reusada dentro do módulo
└── <subdominio>/               (quando houver) outro conjunto completo, mesma forma
```

**Um controller, um service, um repository por pasta.** Nunca dois. O prefixo dos arquivos é o nome da pasta.

É **proibido** resolver crescimento com `services/`, `controllers/`, `repositories/`. Pasta por camada espalha um caso de uso por três diretórios e agrupa arquivos pelo que têm de mecânico em comum, não pelo que têm de domínio. As únicas pastas por tipo são as de apoio acima — elas guardam peças, não casos de uso.

## Crescimento: submódulo nomeado

Segunda responsabilidade ganha **uma pasta com o nome do subdomínio**, contendo o seu próprio conjunto completo. O pai importa o módulo do filho e injeta o service dele; **o filho nunca importa o pai**.

Profundidade máxima: **dois níveis**. Quando um submódulo precisaria de submódulos próprios, ele é promovido a módulo irmão, ou o novo subdomínio entra como irmão dele dentro do mesmo pai.

**Antes de aninhar, pergunte quem chama quem.** Se nenhum caso de uso do pai chama o módulo e é ele quem precisa de dado do pai, ele não é submódulo: é **módulo cliente**, fica ao lado do pai, tem o próprio controller e recebe o dado por porta que ele declara.

Detalhe em `reference/submodulos.md`.

## Dado de outro módulo: porta declarada por quem consome

O grafo de módulos é **acíclico**: o módulo **consumidor** importa o módulo **provedor**, nunca o contrário. A seta aponta para o mais **estável**: o módulo genérico, usado por mais módulos, é provedor da capacidade específica, nunca o inverso. Leitura que precisaria ir contra a seta:
- a tela só exibe o dado → o cliente compõe as duas rotas;
- precisa filtrar, ordenar ou paginar por ele → read model.

Quando o consumidor precisa de dado de outro domínio, ele **declara a interface** do que precisa, e o dono **implementa e registra**:

```text
consumidor/ports/<recurso>.provider.ts   interface I<Recurso>Provider              ← folha
consumidor/<consumidor>.tokens.ts        export const <RECURSO>_PROVIDER = Symbol(…) ← folha
provedor/adapters/<recurso>.adapter.ts   class <Recurso>DbAdapter implements I<Recurso>Provider
provedor/<provedor>.module.ts            providers: [{ provide: <RECURSO>_PROVIDER, useClass: <Recurso>DbAdapter }]
                                         exports: [<RECURSO>_PROVIDER]
consumidor/<consumidor>.module.ts        imports: [<Provedor>Module]
```

O provedor conhece **só as duas folhas** do consumidor — a porta e o token —, e nada mais dele. O consumidor conhece só o token e a interface: nunca a classe do adapter. A porta responde à pergunta do consumidor, com o mínimo, sem devolver `null` nem a linha da tabela.

Detalhe em `reference/propriedade-de-tabelas.md`.

## Escrita: uma transação, um dono

A transação **nunca atravessa módulo**: cada uma grava as tabelas de um dono só, dentro do repositório dele, e altera **um agregado**. Mais de um agregado do mesmo módulo só com a invariante que os cruza escrita no método e na spec. Entre módulos passam só três coisas:
- **pergunta**: leitura pela porta;
- **comando inteiro** ao dono da tabela, quando o dono da regra é outro. Este valida e delega;
- **consequência** depois do commit, idempotente; a que não pode se perder vai pelo **outbox**, gravado na mesma transação.

Requisição que encadeia transações de donos diferentes:
- verifica **toda recusa de negócio antes da primeira escrita**;
- deixa um estado válido a cada passo;
- retoma ao ser repetida.

Passo que pode ser recusado por regra de negócio vira **etapa** própria. Passo externo e irreversível (cobrança) é o **pivô** da saga: antes dele só passos compensáveis, com a compensação escrita; depois, só repetíveis.

Um caso de uso que parece exigir dois donos gravando juntos **redesenha a fronteira**. As saídas: as tabelas vão para o mesmo agregado, o fluxo se divide em etapas inteiras, ou o fato do outro lado vira consequência. Contexto de transação, `tx` na porta e *unit of work* entre módulos não são saída. Tabela que só nasce junto com a raiz fica no pai, não em submódulo.

Detalhe em `reference/escrita-entre-modulos.md`.

## Propriedade de tabela

Toda tabela tem **exatamente um** módulo dono: aquele cujo repositório a consulta e a persiste. Só ele monta query sobre ela.

Um módulo (ou submódulo) pode ser dono de **várias** tabelas quando formam um agregado: a raiz, suas filhas dependentes e as tabelas de junção vão juntas, escritas pelo repositório do dono. O agregado é **pequeno**: só o que precisa estar certo junto e na hora (a invariante); o resto é outro agregado, atualizado por consequência. Chave estrangeira entre domínios é legítima — integridade é do banco; **navegar** por ela com `include`/`select`/`where` para ler tabela alheia, não.

## Vocabulário de operações

`findAll` · `findOne` (detalhe) · `findById` (leitura enxuta, que também é a guarda de existência) · `create` · `update` · `delete`. Operação que não é uma dessas recebe nome de **propósito** (`publish`, `cancel`, `reorder`, `countByCourse`), nunca nome de recorte de colunas.

Privados com prefixo de intenção: `assert*` valida e lança, `compute*` calcula puro.

Pedido repetido não vira dois registros: chave natural com `@@unique` primeiro; `Idempotency-Key` (rascunho IETF) só quando não há chave natural e repetir custa.

## Erros

- O **service** lança a `HttpException` certa com a mensagem do **conceito de domínio**, sem id, nome de campo ou detalhe técnico. Contexto técnico vai para o log.
  - **400**: formato do DTO, pelo `ValidationPipe`;
  - **404**: não existe, ou existe e a pessoa não pode saber;
  - **409**: choca com o estado atual (já matriculado);
  - **422**: entrada válida que a regra recusa (curso sem aulas não publica);
  - **403**: sem permissão, quando dizer não revela nada.
- Ausência é tratada no padrão *look-before*: o repositório devolve `T | null` na leitura por id, e o service converte em 404 na linha seguinte. `null` não circula dali para fora.
- O repositório **não** captura erro do ORM. Violação de restrição do banco (unicidade, FK, linha que sumiu) vai para o **filtro global** de `core/`, que responde com status e mensagem **genéricos**.
- Quando a frase precisa nomear o conceito ("Este aluno já está matriculado neste curso"), o service confere antes; a restrição do banco continua como garantia contra a corrida.
- **Formato:** o padrão do Nest, `{ statusCode, message, error }`, normalizado pelo filtro global. Backend em outra linguagem, fora desta skill, usa o RFC 9457 (`application/problem+json`).
- **As duas camadas convivem sempre:** o tratamento do service não sai porque o filtro existe, e o filtro não sai porque o service confere.

Detalhe em `reference/vocabulario-e-ordem.md`.

## Modelagem do schema

Model em `PascalCase` singular e tabela `snake_case` no plural via `@@map`, campos `camelCase`; PK `Int @id @default(autoincrement())`; todo instante em `@db.Timestamptz(3)`; entidade editável com `createdAt` **e** `updatedAt`; junção e registro append-only sem `updatedAt`; chave natural com `@unique`; N:N sempre por **tabela de junção explícita** com `@@id([a, b])` composto; `onDelete` escolhido pela semântica, e `Cascade` nunca atravessa fronteira de domínio.

Entidade editada por tela usa `updatedAt` como versão (controle otimista): a tela devolve o que leu, e alteração sobre versão velha vira 409. Contador usa update atômico.

Detalhe em `reference/modelagem-prisma.md`.

## Dados pessoais e auditoria

- **Estrutura auditável:** escrita relevante grava quem, quando, o quê e o antes e depois na tabela de auditoria do **módulo**, só de inserção, na mesma transação. O que a auditoria ou outro dado referencia não é apagado: encerra por estado.
- **Referência ou retrato:** toda coluna derivada responde se o dado influencia dado de outro lugar (referência viva: o id) ou só vale no momento da criação (retrato: o valor congelado, nunca sincronizado).
- **Classificação:** `/// @pessoal` e `/// @sensivel` no schema, com a finalidade. O sensível é cifrado na aplicação (`FieldCipher`, chave fora do banco).
- **Guarda:** prazo escrito na spec por tabela; "permanente" vale com a base legal escrita (LGPD, art. 16).
- **Saída sem máscara:** a proteção é quem recebe (autorização pelo recurso) e o que sai (`select` do que a tela usa). Dado pessoal nunca vai para log, erro, fila ou URL.

Detalhe em `reference/dados-pessoais.md`.

## Desempenho: consulta, cache e fila

Só com dor medida, e na ordem: **medir** → recorte (`select`) e **lote** pela porta → **paginação** no banco → **índice** confirmado no `EXPLAIN` → **read model** para relatório que cruza domínios → **cache** → **fila**. Pular degrau é complicar à toa.

- **Cache** (Redis, atrás da interface `CacheStore` de `core/cache`) mora no **repositório do dono da tabela**, que o invalida nas próprias escritas. Antes de cachear, quatro respostas: dor, chave (`<modulo>:<id>:<recorte>`), prazo, quem invalida. Nenhum módulo cacheia dado de outro dono; nenhuma rota autenticada é cacheada por URL; ausência não vai para o cache.
- **Fila** (BullMQ, mesmo Redis) tira da requisição o que o usuário não precisa esperar. O job entra por `<modulo>.jobs.ts`, leva **só ids**, tem `jobId` determinístico com retenção (`removeOnComplete`/`removeOnFail`), é seguro de rodar duas vezes e é enfileirado **depois** do commit. Consequência que não pode se perder vai pelo **outbox** do módulo, lido por polling; CDC só quando o polling medido doer.
- **Agendamento** com mais de uma instância é job repetível da fila; `@Cron` roda em cada instância.
- **Limite de requisições** em login, recuperação de senha, envio de e-mail e rota pública com corpo; com mais de uma instância, o contador fica no Redis.

Detalhe em `reference/consultas.md` e `reference/cache-e-filas.md`.

## Observabilidade

Log em JSON sem dado pessoal; `requestId` lido do `X-Request-Id` (ou gerado), presente em todo log e levado ao job; `GET /health` com banco e Redis (Terminus). Tracing e métricas (OpenTelemetry) só com dor medida.

Detalhe em `reference/anatomia-do-modulo.md`.

## Segurança

A API é a última palavra; o front pode ser contornado.
- **Autenticação** global, com rota pública só por marca explícita.
- **Autorização pelo recurso** (BOLA): "esta pessoa pode mexer **neste** registro?", no service do dono. A listagem filtra no `where`; com várias organizações, toda consulta filtra pela organização (RLS no banco é a evolução registrada).
- **Entrada:** `ValidationPipe` com `whitelist` e `forbidNonWhitelisted`, DTO sem campo que só a regra muda, e limites em texto, lista e número.
- **Consulta:** nenhum `$queryRawUnsafe`. Ordenação e filtro do cliente por lista fechada.
- **Resposta:** sem detalhe técnico; 404 quando o 403 revelaria existência; `select` de saída sem hash nem token.
- **Segredo e senha:** segredo só no ambiente, com o config validado ao subir (a API não sobe sem ele); senha com bcrypt/argon2; token de uso único gravado como hash, com validade.
- **Sessão revogável:** `sessionVersion` na pessoa, conferida a cada requisição; trocar a senha ou desativar derruba as sessões. Refresh rotativo com app móvel ou sessão longa.
- **Cookie, CORS e CSRF:** cookie `httpOnly`/`Secure`/`SameSite`; CORS com lista de origens; CSRF tratado se houver outra origem.
- **Fluxo sensível** (cadastro público, compra, convite): protegido como fluxo, com limite pelo dado de negócio, verificação humana ou confirmação, decididos na spec; o throttler sozinho não basta.
- **Proteção da superfície:** throttler nas rotas sensíveis, `helmet()`, chamada para fora só para hosts de lista fechada (SSRF), upload conferido pelo conteúdo.
- **Integração externa:** resposta tratada como entrada não confiável, validada por schema; tempo limite; nova tentativa só em leitura; falha vira 503 com o conceito.
- **Rastro:** ação sensível auditada na tabela de auditoria do módulo; log sem dado pessoal.

Detalhe em `reference/seguranca.md`.

## Quando NÃO seguir ao pé da letra

- **Não crie submódulo por antecipação.** Subdomínio nasce quando existem gatilho, rotas e tabela próprios — não porque "vai crescer".
- **Tabela filha dependente não ganha submódulo.** Se ela só é escrita através da raiz do agregado, mora no conjunto da raiz.
- **Porta não é para dado do mesmo agregado.** Entre pai e submódulo, injeção direta resolve (respeitando a direção); porta ali é cerimônia sem ganho.
- **Não force padrão de projeto** onde a solução simples resolve. Padrão sem o problema que ele cura é complexidade acidental.
- Toda exceção à régua é **documentada com o motivo** — no PR, na spec ou num `TODO(<eixo>): <motivo>` no código. Exceção silenciosa não existe.

## Mapa de referência

| Assunto | Arquivo |
|---|---|
| O conjunto fictício completo de onde saem todos os exemplos | `reference/gabarito.md` |
| O conjunto de arquivos, o que vai em cada um, pastas de apoio | `reference/anatomia-do-modulo.md` |
| Quando dividir, submódulo vs cliente vs irmão, direção da dependência, onde mora a rota | `reference/submodulos.md` |
| Dono de tabela, ports e adapters, o que atravessa fronteira | `reference/propriedade-de-tabelas.md` |
| Escrita que envolve mais de um módulo, transação, etapas, consequência, direção do grafo | `reference/escrita-entre-modulos.md` |
| Autenticação, autorização por recurso, entrada, segredo, token, CORS, CSRF, limite, SSRF, upload | `reference/seguranca.md` |
| Estrutura auditável, referência ou retrato, classificação, cifra do sensível, guarda | `reference/dados-pessoais.md` |
| Nomes de operação, look-before, erros, DTO, ordem, testes | `reference/vocabulario-e-ordem.md` |
| Convenções de schema Prisma | `reference/modelagem-prisma.md` |
| Medir, recorte, lote, paginação, índice, read model | `reference/consultas.md` |
| Cache com Redis, invalidação, fila, agendamento, limite de requisições | `reference/cache-e-filas.md` |

## Procedência

Cada decisão, a fonte de onde vem e, quando a skill se afasta da fonte, o porquê.

**Estrutura**
- Três camadas, `Controller → Service → Repository`: Fowler, *Patterns of Enterprise Application Architecture* (*Service Layer*, *Repository*); Evans, *Domain-Driven Design* (*Repository*). **Diferença:** a receita de Prisma da documentação do NestJS injeta o client direto no service. A skill mantém o repositório para que o Prisma tenha um lugar só, o service seja testado sem banco, e cache e transação morem no dono.
- Flat por sufixo, um de cada por pasta: é a forma que o `nest g resource` gera; agrupar por domínio, e não por camada, vem de Martin, *Screaming Architecture*, e do *package by feature*. **Diferença:** o gerador cria `entities/`; a skill não, porque o tipo vem do Prisma e uma cópia dele teria dois donos.
- Grafo acíclico e seta para o mais estável: Martin, *Clean Architecture*, cap. 14 (*Acyclic Dependencies Principle*, *Stable Dependencies Principle*).
- Porta declarada pelo consumidor: Cockburn, *Hexagonal Architecture*; Martin, *Dependency Inversion Principle* (o cliente é dono da interface); Fowler, *Separated Interface*; o token por `Symbol` é o *custom provider* do NestJS. **Diferença:** no hexagonal clássico a porta é para infraestrutura; a skill a usa também entre módulos, para que cada consumidor receba só o que pergunta. A alternativa avaliada, contrato publicado pelo provedor (monólito modular, *named interfaces*), não foi adotada.
- **Decisão própria:** profundidade máxima de dois níveis, para forçar a promoção a módulo irmão antes do acoplamento fundo.

**Dados e escrita**
- Tabela com dono único: Richardson, *Database per service* e o antipadrão *Shared database*, aplicados a monólito modular. **Diferença:** a FK entre domínios é permitida (o banco garante a integridade), e só a navegação por ela é proibida; num monólito, a integridade vale mais que a extração futura.
- Agregado pequeno, referência a outro agregado só pela identidade, uma transação por agregado e consistência eventual fora dele: Vernon, *Effective Aggregate Design* (2011) e *Implementing Domain-Driven Design*, cap. 10, cuja seção "Reasons to break the rules" é a exceção com invariante escrita.
- Transação que não atravessa módulo: a mesma regra de Vernon, mais Helland, *Life beyond Distributed Transactions* (2007).
- Ordem compensáveis → pivô → repetíveis: Garcia-Molina e Salem, *Sagas* (1987); Richardson, *Saga*.
- Consequência depois do commit, idempotente, e outbox na mesma transação: Richardson, *Transactional outbox* e *Polling publisher*; Helland, *Idempotence Is Not a Medical Condition* (2012). O CDC como degrau seguinte é a outra forma de leitura que o mesmo padrão descreve.
- Leitura contra a seta: Fowler e Greg Young, *CQRS* (read model); Richardson, *API Composition* (composição no cliente).

**Vocabulário e erros**
- `findAll`, `findOne`, `create`, `update`: os nomes que o `nest g resource` gera. **Diferença:** o gerador usa `remove`; a skill usa `delete`, que é o verbo HTTP e o nome do método do Prisma.
- Look-before: o estilo LBYL (o oposto do EAFP do glossário do Python) e *Clean Code*, cap. 7, sobre `null`. **Diferença:** o Prisma oferece `findUniqueOrThrow`; a skill prefere o `null` convertido na hora, porque só o service sabe a frase do conceito. O filtro global continua como rede de segurança.
- Status: RFC 9110 (409, 422; o 404 no lugar do 403 está no §15.5.4). Mensagem sem detalhe técnico: OWASP, *Error Handling Cheat Sheet*. **Diferença:** o padrão da IETF para corpo de erro é o RFC 9457; a skill mantém o formato do Nest, que o ecossistema e o front já leem, e reserva o RFC 9457 para backend que não é Nest.
- Nome que revela intenção e ordem vertical: *Clean Code*, cap. 2 e cap. 5. **Decisão própria:** os prefixos `assert*` e `compute*`.
- Pedido repetido: rascunho IETF *The Idempotency-Key HTTP Header Field* (ainda não é RFC); o cabeçalho nasceu na prática de APIs de pagamento. **Decisão própria:** só onde falta chave natural, porque a `@@unique` resolve de graça.

**Schema**
- Nomes, `@@map`, junção explícita e ações referenciais: documentação do Prisma (*Naming conventions*, *Many-to-many relations*, *Referential actions*). **Diferença:** o Prisma oferece N:N implícita; a skill exige a explícita, que aceita colunas próprias e tem nome de domínio.
- Instante com fuso: PostgreSQL Wiki, *Don't Do This*. **Decisão própria:** precisão 3, a do `Date` do JS; com 6, o valor relido volta truncado e a comparação falha.
- Mudança compatível: expandir → migrar → contrair (documentação do Prisma; Fowler e Danilo Sato, *ParallelChange*).
- Edição concorrente: controle otimista (documentação do Prisma, *Transactions*, "optimistic concurrency control"). **Diferença:** a documentação usa uma coluna `version`; a skill usa o `updatedAt` que já existe, o que só funciona com a precisão 3.

**Desempenho, cache e fila**
- Medir antes: Knuth (1974). Índice: Winand, *Use The Index, Luke*. Recorte, N+1, paginação e transação curta (o limite de 5 s): documentação do Prisma.
- Cache no dono, que invalida: *Cache-Aside* (Microsoft Azure Architecture Center). Rota autenticada fora do cache por URL: o `CacheInterceptor` do NestJS cacheia `GET` pela URL.
- Job com ids: Sidekiq, *Best Practices*. `jobId` determinístico e retenção: documentação do BullMQ (*Job IDs*, *Idempotent jobs*). `@Cron` por instância: documentação do NestJS e do BullMQ (*Repeatable jobs*).
- **Decisão própria:** a escada em ordem fixa (medir → recorte e lote → paginação → índice → read model → cache → fila), para que nenhum degrau seja pulado.

**Segurança**
- OWASP API Security Top 10 (2023): BOLA (API1), autenticação (API2), propriedade e *mass assignment* (API3), consumo sem limite (API4), fluxo sensível (API6), SSRF (API7), configuração (API8). Cheat sheets da OWASP: *Password Storage*, *Forgot Password*, *Logging*, *File Upload*. Documentação do NestJS: *Validation*, *Authentication*, *Rate limiting*, *Helmet*, *CORS*, *CSRF*. Prisma: aviso de injeção em *Raw queries*. Segredo no ambiente: *The Twelve-Factor App*, III.
- Isolamento por organização: filtro da aplicação, com RLS como rede de segurança registrada (guias da AWS e do Atlas sobre RLS com Prisma).
- Sessão revogável: OWASP, *Session Management Cheat Sheet*; OWASP API2:2023. **Decisão própria:** a `sessionVersion` como mínimo, por revogar sem guardar sessão no servidor.
- Config validado ao subir: documentação do NestJS, *Configuration* (validação do ambiente).
- Integração externa: OWASP API10:2023, *Unsafe Consumption of APIs*.

**Dados pessoais e auditoria**
- LGPD (Lei 13.709/2018): segurança desde a concepção (art. 46, § 2º), necessidade (art. 6º, III), conservação ao fim do tratamento (art. 16), dado sensível (art. 5º, II). Guia gov.br de privacidade desde a concepção. **Decisão própria:** não eliminar nem mascarar por padrão. A guarda permanente se apoia na base legal escrita, a proteção da saída é a entrega só a quem pode e vai usar, e a auditoria vale mais que a eliminação. Referência ou retrato é a distinção de Vernon entre referência por identidade e valor copiado, aplicada a toda coluna.

**Observabilidade**
- Documentação do NestJS: *Health checks (Terminus)*, *Logger*. OpenTelemetry como degrau seguinte. O `X-Request-Id` é convenção de mercado, não norma.

**Método**
- **Decisão própria:** nenhum código existente como modelo, e um gabarito fictício único. O código a refatorar é justamente o que está fora do padrão, e um módulo real carrega acidentes e muda com o tempo.
- **Decisão própria:** o arranjo flat por sufixo como **o** arranjo. Projetos que aceitam dois arranjos (camadas em pastas e flat) fazem a estrutura variar de módulo para módulo; a skill fecha essa abertura, para projeto novo e como alvo de refatoração.

## Cross-links (não duplicar)

- **Um motivo de mudança por classe** — o porquê de três camadas: `../clean-code/reference/classes.md`.
- **Função faz uma coisa, num nível de abstração:** `../clean-code/reference/funcoes.md`.
- **Encapsular o que vem de fora** é o princípio de ports/adapters: `../clean-code/reference/fronteiras.md`.
- **Exceção no lugar de código de erro; onde `null` pode aparecer:** `../clean-code/reference/tratamento-erros.md`.
- **Padrões de projeto** (Adapter, Facade, Strategy…) e quando não usar: `../clean-code/reference/padroes-de-projeto.md`.
- **Mover código só com teste cobrindo antes:** `../clean-code/reference/refatoracao.md`.
