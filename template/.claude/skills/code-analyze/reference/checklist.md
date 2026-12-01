# Checklist de análise — por eixo, com a peça da régua

Use os eixos que o diff toca. Cada item que falha vira um ponto com prioridade (`../SKILL.md`, seção 5) e cita a peça que define a regra.

**Isto é um índice, não a régua.** Para cada eixo tocado, abra a peça citada e passe pelo checklist (seção 4) dela, item a item. A peça tem mais do que o resumo daqui, e o que ela pede para evitar é achado mesmo sem bug.

## Estrutura e camadas (backend) — `modulos-backend`

- [ ] Um controller, um service e um repository por pasta; crescimento virou submódulo nomeado, sem `services/`, `controllers/` ou `repositories/`? → `anatomia-do-modulo.md`, `submodulos.md`
- [ ] Controller sem regra; service sem client do banco e sem tipos `Prisma.*`; só repositório e `adapters/` tocam o Prisma? → `anatomia-do-modulo.md`
- [ ] Cada tabela consultada só pelo repositório do dono; dado de outro módulo por porta declarada pelo consumidor, sem `include` atravessando? → `propriedade-de-tabelas.md`
- [ ] Filho não importa o pai; nenhum `forwardRef`; fluxo que cruza é coordenado pelo pai, com o dado por argumento? → `submodulos.md`
- [ ] Nomes de operação do vocabulário (`findAll`, `findOne`, `findById`, `create`, `update`, `delete`) ou de propósito; privados `assert*`/`compute*`? → `vocabulario-e-ordem.md`
- [ ] Fila e agendamento entram por `<modulo>.jobs.ts`, que só delega? → `cache-e-filas.md`
- [ ] Log em JSON com `requestId` (levado também ao job) e `GET /health` com banco e Redis? → `anatomia-do-modulo.md`

## Escrita entre módulos (backend) — `modulos-backend`

- [ ] Cada transação grava as tabelas de um dono só; nenhum `tx`, tipo do ORM ou contexto de transação em service, porta ou adapter? → `escrita-entre-modulos.md`
- [ ] Agregado pequeno (só a invariante); transação com mais de um agregado tem a invariante escrita no método e na spec? → `propriedade-de-tabelas.md`, `escrita-entre-modulos.md`
- [ ] Requisição que encadeia donos verifica toda recusa de negócio antes da primeira escrita, deixa estado válido a cada passo e retoma ao ser repetida? → `escrita-entre-modulos.md`
- [ ] Passo que pode ser recusado por regra de negócio virou etapa própria? → `escrita-entre-modulos.md`
- [ ] Passo externo irreversível é o pivô: compensáveis com compensação escrita antes, só repetíveis depois? → `escrita-entre-modulos.md`
- [ ] Consequência (e-mail, aviso, link, convite) depois do commit e idempotente; a que não pode se perder vai pelo outbox na mesma transação, não por fila chamada depois? → `escrita-entre-modulos.md`, `cache-e-filas.md`
- [ ] Grafo apontando para o módulo mais estável; leitura contra a seta por composição no cliente ou read model declarado? → `escrita-entre-modulos.md`, `propriedade-de-tabelas.md`
- [ ] Entidade editada por tela grava só se o `updatedAt` lido não mudou (409 se mudou); contador por update atômico? → `modelagem-prisma.md`

## Erros e `null` — `modulos-backend` + `clean-code`

- [ ] Pedido repetido não duplica: chave natural com `@@unique`, ou `Idempotency-Key` onde não há chave natural e repetir custa? → `vocabulario-e-ordem.md`
- [ ] O service lança a `HttpException` certa (404/409/422/403); o repositório não captura erro do ORM? → `vocabulario-e-ordem.md`
- [ ] `null` só no retorno de leitura do repositório, convertido em exceção na linha seguinte? → `tratamento-erros.md`
- [ ] Mensagem em pt-BR, com o conceito de domínio, sem id, nome de campo, constraint ou detalhe do ORM; contexto técnico no log? → `tratamento-erros.md`
- [ ] Nenhum `catch` vazio; o que não se sabe tratar é relançado? → `tratamento-erros.md`

## Schema e migration — `modulos-backend`

- [ ] `@@map` em `snake_case` plural, instantes em `Timestamptz`, `createdAt`/`updatedAt` em entidade editável? → `modelagem-prisma.md`
- [ ] Unicidade e integridade no banco; `onDelete` escolhido pela semântica, `Cascade` sem atravessar domínio? → `modelagem-prisma.md`
- [ ] Migration faz uma coisa, SQL revisado (sem `DROP` inesperado), compatível para frente quando o deploy não é atômico? → `modelagem-prisma.md`

## Consultas e desempenho — `modulos-backend`

- [ ] `select` com o recorte usado; nenhuma consulta dentro de laço; dado alheio em lote? → `consultas.md`
- [ ] Listagem paginada no banco, `orderBy` determinístico, teto de `pageSize`, `total` com os mesmos filtros? → `consultas.md`
- [ ] Nenhuma chamada externa dentro de `$transaction`? → `consultas.md`
- [ ] Cache só com dor medida, no repositório do dono, com chave, prazo e invalidação; nenhuma rota autenticada cacheada por URL? → `cache-e-filas.md`
- [ ] Job com payload só de ids, `jobId` determinístico com retenção (`removeOnComplete`/`removeOnFail`), seguro de rodar duas vezes, enfileirado depois do commit? → `cache-e-filas.md`

## Código — `clean-code`

- [ ] Nomes revelam intenção, em inglês, uma palavra por conceito; mensagens e comentários em pt-BR? → `nomes.md`
- [ ] Função faz uma coisa, num nível de abstração; sem flag booleana; sem efeito escondido? → `funcoes.md`
- [ ] Comentário só para o porquê, verdadeiro em relação ao código; TODO no formato `TODO(<eixo>): …`? → `comentarios.md`
- [ ] Terceiro encapsulado atrás de interface nossa; tipo do terceiro não atravessa assinatura pública? → `fronteiras.md`
- [ ] Padrão de projeto só com problema presente; a alternativa simples foi comparada? → `padroes-de-projeto.md`
- [ ] Dependência nova com motivo escrito (plataforma, framework e o que já está instalado não resolviam); camada ou abstração com problema presente? → `complexidade-e-dependencias.md`
- [ ] Mudança de estrutura separada de mudança de comportamento, com teste fixando o comportamento antes? → `refatoracao.md`

## Testes — `clean-code` + `modulos-backend`

- [ ] Regra nova ou alterada tem teste; o service spec cobre cada exceção; o controller spec só a delegação? → `vocabulario-e-ordem.md`
- [ ] Testes citados no commit ou no PR existem no diff?
- [ ] Teste legível, um conceito por `it`, sem relógio real nem rede? → `testes-limpos.md`
- [ ] Permissão e guarda por rota cobertas no teste de contrato ou no e2e?

## Dados pessoais e auditoria — `modulos-backend`

- [ ] Escrita relevante grava o rastro na tabela de auditoria do módulo, na mesma transação; o referenciado encerra por estado, sem `DELETE`? → `dados-pessoais.md`
- [ ] Coluna derivada decidida como referência viva (id) ou retrato (valor congelado, nunca sincronizado)? → `dados-pessoais.md`
- [ ] Campo pessoal com `@pessoal`/`@sensivel` e finalidade; sensível cifrado pelo `FieldCipher`; guarda e base legal na spec? → `dados-pessoais.md`

## Segurança (backend) — `modulos-backend`

- [ ] Com várias organizações, toda consulta filtra pela organização, testado com duas? → `seguranca.md`
- [ ] Trocar a senha ou desativar a pessoa derruba as sessões dela (`sessionVersion`)? → `seguranca.md`
- [ ] Integração externa: tempo limite, resposta validada por schema, nova tentativa só em leitura, falha traduzida para 503? → `seguranca.md`
- [ ] Autenticação global, rota pública só por marca explícita? → `seguranca.md`
- [ ] Toda rota com id confere que **aquele** recurso é da pessoa (BOLA), no service do dono; dado alheio tratado como inexistente (404), testado com duas contas? → `seguranca.md`
- [ ] `ValidationPipe` com `whitelist` + `forbidNonWhitelisted`; DTO sem campo que só a regra muda; limites em texto, lista e número? → `seguranca.md`
- [ ] Nenhum `$queryRawUnsafe`; ordenação e filtro do cliente por lista fechada? → `seguranca.md`
- [ ] `select` de saída sem hash, token ou campo interno; erro sem detalhe técnico; "esqueci a senha" com resposta igual? → `seguranca.md`
- [ ] Segredo só no ambiente, com o config validado ao subir; nenhum segredo, token ou dado pessoal em código, log, payload de fila ou mensagem? → `seguranca.md`
- [ ] Senha com bcrypt/argon2; token de uso único como hash, com validade e invalidação? → `seguranca.md`
- [ ] Cookie `httpOnly`/`Secure`/`SameSite`; CORS com lista de origens; CSRF tratado se houver outra origem? → `seguranca.md`
- [ ] Throttler nas rotas sensíveis; `helmet()`; chamada para fora só a hosts de lista fechada (SSRF); upload conferido pelo conteúdo? → `seguranca.md`
- [ ] Fluxo sensível (cadastro público, compra, convite) protegido como fluxo, além do throttler? → `seguranca.md`
- [ ] Resposta autenticada sai com `no-store`; ação sensível auditada?

## Estrutura e dados (front) — `frontend-modules`

- [ ] Todo arquivo em `src/<escopo>/<tipo>/` (`feature-*`, `ui`, `data-access`, `util`), em `src/shared/<tipo>/` ou em `src/app/` (casca); jornada inteira numa `feature-*`, mesmo com várias rotas; sem barril? → `module-anatomy.md`
- [ ] `feature` nunca importa outra `feature`; `ui` não importa `data-access`; `data-access` só do próprio escopo e de `shared`; `shared` não importa escopo; sem ciclo; regras no lint como `error`? → `boundaries.md`
- [ ] Composição de dois recursos numa `feature`, só juntando para exibir; bloco reusado desceu para `ui` + `data-access`? → `boundaries.md`
- [ ] Tipos e cliente da API gerados do OpenAPI, importados só pelo `data-access`; CI barra quebra de contrato? → `contract.md`
- [ ] Permissão e estado de ação (`canX`, etapa) lidos da API, nunca deduzidos de outros campos? → `frontend-modules` (SKILL.md, "The frontend follows the backend")
- [ ] Página nasce Server Component, `"use client"` só na folha interativa; dado do servidor no cliente só pelo TanStack Query, com fábrica de chaves; invalidação no hook de mutação? → `data-and-state.md`
- [ ] Nenhum dado do servidor copiado para `useState` ou store global; store global só para estado de interface? → `data-and-state.md`

## URL (front e contrato) — `frontend-modules`

- [ ] Caminho para identidade, searchParams só para filtro, busca, ordenação, página e aba, lidos por schema com padrão? → `urls-and-routes.md`
- [ ] Nada de dado sensível, estado transitório, derivado ou **lista de ids** na URL da tela? → `urls-and-routes.md`
- [ ] Nenhuma lista de ids em query string na chamada à API (`?ids=1,2,3`); rótulo de outro dono pela própria rota, por rota de opções (catálogo limitado) ou por lote no corpo? → `urls-and-routes.md`

## Segurança (front) — `frontend-modules`

- [ ] Token só em cookie `httpOnly`, nunca em storage ou URL; nenhum segredo em `NEXT_PUBLIC_*`; módulo de servidor com `server-only`? → `security.md`
- [ ] Permissão lida da sessão, nunca decidida no front; tela protegida confere a sessão no servidor? → `security.md`
- [ ] `href` e redirecionamento vindos de parâmetro validados; link externo com `rel="noopener noreferrer"`? → `security.md`
- [ ] CSP e cabeçalhos num lugar só; `npm audit` sem alta aberta? → `security.md`

## Front (Next/React)

- [ ] O front segue o back: nenhuma regra de negócio recriada na tela; lacuna da rota vira pedido ao back? → `frontend-modules` (SKILL.md)
- [ ] Estados cobertos: vazio, carregando, erro com nova tentativa, sem permissão, sessão vencida; falha de carga não vira lista vazia? → `flow-walkthrough`
- [ ] Quem não pode ver o dado vê "Página não encontrada"? → `flow-walkthrough`
- [ ] Efeito que depende de ref lista tudo o que decide se a ref existe; nada criado fora do React sem recriar ao remontar?
- [ ] Biblioteca pesada ou só de cliente carregada com `import()` dinâmico, com carregamento, erro e alternativa?
- [ ] `dangerouslySetInnerHTML` só com origem conhecida e conteúdo sanitizado, num componente único? → `frontend-modules/security.md`
- [ ] Mensagem de erro da API filtrada num helper só; três estados por leitura; mutação sem duplo envio? → `frontend-modules/errors-and-feedback.md`
- [ ] Componente de uma coisa só, estilo por variante e token, acessível pelo teclado? → `frontend-modules/components.md`
- [ ] 390 px sem rolagem horizontal, alvos de toque ≥ 40 px, rótulo ligado ao campo? → `flow-walkthrough`

## Contrato entre back e front

- [ ] Mudança de rota que o front usa é compatível (só acrescenta) ou vem com o PR do front que acompanha?
- [ ] Quebra inevitável segue expandir → migrar → contrair, sem derrubar quem já consome?

## Tipagem

- [ ] Sem `as` para calar o compilador onde um tipo ligado resolveria; `satisfies` em constante de configuração?
- [ ] Sem `any` novo; quando inevitável, comentado com o porquê?

## Ambiente e histórico

- [ ] Variável de ambiente nova está no `.env.example`?
- [ ] Funciona fora do ambiente de quem escreveu (CI, deploy), não só localmente?
- [ ] Antes de sugerir remover uma abstração, o `git log` do arquivo explica por que ela surgiu?

## Peças citadas

- `modulos-backend`: `../../modulos-backend/reference/` — `anatomia-do-modulo.md`, `submodulos.md`, `propriedade-de-tabelas.md`, `escrita-entre-modulos.md`, `dados-pessoais.md`, `vocabulario-e-ordem.md`, `modelagem-prisma.md`, `consultas.md`, `cache-e-filas.md`, `seguranca.md`, `gabarito.md`.
- `frontend-modules`: `../../frontend-modules/reference/` — `module-anatomy.md`, `boundaries.md`, `contract.md`, `data-and-state.md`, `urls-and-routes.md`, `errors-and-feedback.md`, `components.md`, `security.md`, `worked-example.md`.
- `clean-code`: `../../clean-code/reference/` — `nomes.md`, `funcoes.md`, `comentarios.md`, `tratamento-erros.md`, `fronteiras.md`, `testes-limpos.md`, `padroes-de-projeto.md`, `complexidade-e-dependencias.md`, `refatoracao.md`.
- `flow-walkthrough`: `../../flow-walkthrough/SKILL.md` e `../../flow-walkthrough/reference/points.md`.
