# Escrita entre módulos — uma transação, um dono

## 1. Princípio

A **transação é a fronteira de consistência**, e ela nunca atravessa módulo: cada transação grava as tabelas de **um** dono, dentro do repositório dele. O que cruza módulos é **pergunta** (leitura pela porta), **comando inteiro** entregue ao dono da tabela, ou **consequência** depois do commit. Quando um caso de uso parece exigir dois donos gravando juntos, a fronteira ou o fluxo estão errados, e é isso que se redesenha.

As sete regras:

1. **Uma transação, um dono.** A transação mora no repositório do dono, num método com nome de propósito (`anatomia-do-modulo.md`). Nunca há `tx` em assinatura de service, de porta ou de adapter. Pai e submódulo também têm, cada um, a sua.

   Dentro do dono, a transação altera **um agregado**. Mais de um agregado do mesmo módulo na mesma transação só quando uma invariante cruza os dois, escrita num comentário `// invariante: <regra>` sobre o método do repositório e na spec. Sem invariante escrita, o segundo agregado é consequência (regra 4).
2. **Uma requisição, um resultado.** O normal é um dono escrevendo por requisição. Quando a requisição encadeia transações de donos diferentes (o pai que orquestra o filho, o comando a outro módulo):
   - **toda recusa de negócio** é verificada **antes da primeira escrita**;
   - cada passo deixa um estado válido e recuperável;
   - um passo posterior só falha por infraestrutura ou corrida, e repetir a requisição retoma do ponto em que parou (idempotente).

   Se um passo posterior pode ser recusado por regra de negócio (um e-mail que já está em uso, uma vaga que acabou), ele não fica na mesma requisição: vira **etapa** própria (regra 5).

   Passo **externo e irreversível** (cobrança, emissão de nota, chamada a outro sistema que não se desfaz) é o **pivô**, e a ordem é a da saga:
   - antes do pivô, só passos **compensáveis**, cada um com a sua compensação escrita (desfazer a reserva);
   - o pivô, uma vez;
   - depois do pivô, só passos **repetíveis**: idempotentes, que acabam dando certo e nunca são recusados.

   Se o pivô falha, as compensações rodam na ordem inversa. Depois dele, nada mais desfaz: o que falha é repetido.
3. **Dono da regra × dono da tabela.** Quando quem conhece a regra não é quem guarda a tabela, o dono da regra valida (lendo pela porta) e envia o **comando inteiro** ao dono da tabela, pela porta que declarou. O dono da tabela grava numa transação dele.
4. **Consequência depois do commit.** Aviso, e-mail, link, convite e recálculo acontecem depois que a escrita confirmou, de forma idempotente. Consequência cuja perda é tolerável, ou que tem caminho de recuperação (reenvio pela tela, nova tentativa pelo usuário), pode ir direto para a fila depois do commit. A que não pode se perder vai para o **outbox**: uma linha gravada na **mesma transação** da escrita e entregue à fila por um leitor (`cache-e-filas.md`). Fila chamada depois do commit não é atômica: se o processo cai entre o commit e o `add`, a consequência some.
5. **Dois donos gravando juntos é sinal de fronteira errada.** As saídas, nesta ordem:
   - as tabelas formam um agregado e vão para o **mesmo dono**, se a invariante exige e o agregado continua pequeno (`propriedade-de-tabelas.md`);
   - o **fluxo se divide em etapas**, cada uma inteira, com um dono por etapa e o estado entre elas visível e recuperável;
   - o fato do lado de lá vira **consequência** (regra 4).

   Transação compartilhada (contexto de transação, `tx` na porta, *unit of work* entre módulos) não é saída.
6. **Tabela que só nasce junto com a raiz fica no pai.** Uma filha 1:1 ou dependente, sem ciclo de vida próprio e gravada sempre junto com a raiz, é do agregado da raiz. Submódulo é para quem tem gatilho, rotas e tabela próprios. Quando o primeiro registro do filho nasce junto com a raiz, o pai grava a raiz e chama o filho, pela regra 2 (`submodulos.md`).
7. **O mais estável é provedor.** A seta do grafo aponta para o módulo mais genérico, usado por mais módulos. Leitura que precisaria ir contra a seta:
   - se a tela **só exibe** o dado alheio, o cliente compõe as duas rotas;
   - se precisa **filtrar, ordenar ou paginar** por ele, vira read model dedicado (`propriedade-de-tabelas.md`, a exceção).

## 2. Por quê

Uma transação compartilhada faz dois módulos confirmarem e desfazerem juntos: eles dividem locks, tempo de transação e falhas. Na prática passam a ser um módulo só, enquanto o grafo de imports diz que são dois. As portas isolam o código, e a transação desfaz o isolamento por baixo. É acoplamento que não aparece em nenhum `import`.

A regra de agregado (Vernon, *Effective Aggregate Design*) é a mesma, vista do modelo: uma transação altera um agregado, e fora dele a consistência é eventual. A exceção para mais de um agregado no mesmo módulo é a que o próprio Vernon admite (*Implementing Domain-Driven Design*, cap. 10, "Reasons to break the rules"), e por isso exige o motivo escrito. A pergunta que decide é **de quem é a regra que precisa valer na hora**. Se ela exige duas tabelas de donos diferentes ao mesmo tempo, as tabelas são do mesmo agregado, ou a regra está descrita do jeito errado.

A regra 2 é o que separa um encadeamento sadio de um disfarçado. Se nenhum passo posterior pode ser recusado por regra de negócio, a requisição tem um resultado só (aceita ou recusada antes de gravar), e a falha rara de infraestrutura deixa um estado válido que a repetição completa. Se um passo posterior pode ser recusado, a requisição teria dois resultados ("a empresa foi gravada, os funcionários não"). Esse é o sinal de que são duas etapas, e o produto fica mais claro quando elas aparecem como tal.

A ordem do passo externo é a da **saga** (Garcia-Molina e Salem, *Sagas*, 1987; Richardson, *Saga*): passos compensáveis, o pivô e passos repetíveis. Ela estende a regra 2 para o caso em que algo irreversível acontece no meio: em vez de prometer que nada falha depois, ela garante que o que vem antes se desfaz e o que vem depois se completa.

O outbox é o *Transactional outbox* (Richardson): a mensagem nasce na mesma transação do dado, então os dois existem ou nenhum existe, e o leitor entrega ao menos uma vez.

A direção pelo mais estável (*Stable Dependencies Principle*) evita que o módulo genérico, de que todos dependem, passe a depender de uma capacidade específica. Isso fecharia um ciclo, e a próxima capacidade específica repetiria o problema.

## 3. Exemplo

Todos os trechos são do [gabarito](./gabarito.md).

### Bom: pergunta pela porta, escrita do dono, consequência depois

```ts
// enrollments/enrollments.service.ts
async create(dto: CreateEnrollmentDto) {
  await this.assertCourseIsOpen(dto.courseId);            // pergunta ao dono do curso
  await this.assertNotEnrolled(dto.courseId, dto.studentEmail);
  const enrollment = await this.repository.create(dto);   // só enrollments escreve
  await this.emails.add('welcome', { enrollmentId: enrollment.id }, { jobId: `welcome-${enrollment.id}` }); // depois do commit
  return enrollment;
}
```

### Ruim: o consumidor grava no dono dentro da sua transação

Para mostrar o total de matrículas na página do curso, alguém grava um contador em `courses` junto com a matrícula:

```ts
// ❌ enrollments.repository.ts — tx atravessando a porta
async create(data: CreateEnrollmentDto) {
  return this.db.$transaction(async (tx) => {
    const enrollment = await tx.enrollment.create({ data, select: ENROLLMENT_SUMMARY });
    await this.courseCatalog.incrementEnrollmentCount(tx, data.courseId); // tipo do ORM na porta, dois donos na transação
    return enrollment;
  });
}
```

O contador é um **fato derivado** de `enrollments`: quem conta é quem guarda as matrículas. `courses` não grava o total. Quem precisa dele pergunta ao dono (regra 7, para o lado da exibição).

### Encadeamento sadio: o pai grava a raiz e chama o filho

Se todo curso nascesse com uma primeira aula de boas-vindas:
1. `courses` confere tudo o que pode recusar (título, permissão);
2. grava o curso;
3. chama `lessonsService.createWelcome(courseId)`.

A criação da aula não tem recusa de negócio. Se falhar por infraestrutura, o curso fica em rascunho, sem aulas (estado válido), e repetir a operação cria a aula que falta.

### Ruim: um envio só com um passo que pode ser recusado

"Criar o curso já com todas as aulas, num envio só", em que cada aula pode ser recusada (posição repetida, duração inválida para o tipo de curso), faria a requisição ter dois resultados. A saída é o fluxo em etapas, que o gabarito já tem: o curso nasce em rascunho, as aulas entram pelo submódulo, e `publish` confere a contagem perguntando ao dono das aulas. Cada etapa é inteira. O estado intermediário ("curso sem aulas, não publicado") é visível e não trava nada.

### Passo externo: compensáveis, pivô, repetíveis

Se a matrícula num curso pago cobrasse o cartão:

```text
compensável                 pivô                         repetíveis
reservar a vaga  ────────►  cobrar o cartão  ────────►  confirmar a matrícula, e-mail
  ↑ compensação: liberar      sem volta                   repetidos até dar certo
    a vaga se a cobrança falhar
```

Toda recusa de negócio (curso aberto, aluno ainda não matriculado) é conferida antes da reserva. A cobrança recusada pelo banco é falha do pivô: a vaga é liberada e a matrícula não existe. Cobrança aceita: a confirmação vem depois, com a chave da cobrança, e repetir não cobra de novo.

### Tabela que só nasce com a raiz

Se cada curso tivesse configurações 1:1 (`CourseSettings`), gravadas sempre junto com o curso e sem rota própria, elas seriam do agregado de `courses`, escritas pelo `courses.repository`. Não ganhariam submódulo `settings/` só porque têm tabela.

### Leitura contra a seta

`enrollments → courses`. A listagem de cursos quer mostrar quantos alunos cada curso tem, mas `courses` não pode perguntar a `enrollments` (ciclo).

- **Só exibir:** `enrollments` expõe a contagem em lote, com os ids no corpo (`POST /enrollments/course-counts` com `{ courseIds }`), e o cliente junta com a página de cursos. Lista de ids não vai em query string: suja a URL, cresce até o limite de tamanho e expõe identificadores em log (`../../frontend-modules/reference/urls-and-routes.md`).
- **Ordenar os cursos pelo número de alunos, paginando:** a ordenação precisa do dado no banco, então a consulta vira um read model dedicado (`course-reports/`), declarado como a exceção de `propriedade-de-tabelas.md`.

## 4. Checklist

- [ ] Cada transação grava as tabelas de **um** dono, dentro do repositório dele?
- [ ] Dentro do dono, a transação altera um agregado, e a que altera mais de um tem a invariante escrita no método e na spec?
- [ ] Nenhuma assinatura de service, porta ou adapter recebe `tx` ou tipo do ORM?
- [ ] Não há contexto de transação nem *unit of work* que atravesse módulo?
- [ ] Requisição que encadeia donos verifica toda recusa de negócio antes da primeira escrita, deixa estado válido a cada passo e retoma ao ser repetida?
- [ ] Passo que pode ser recusado por regra de negócio virou etapa própria, e não ficou no fim de uma requisição que já gravou algo?
- [ ] Passo externo irreversível é o pivô: antes dele só compensáveis com a compensação escrita, depois só repetíveis?
- [ ] Quando o dono da regra não é o dono da tabela, ele valida pela porta e envia o comando inteiro?
- [ ] Toda consequência (aviso, e-mail, link, convite, recálculo) sai depois do commit e é idempotente?
- [ ] Consequência que não pode se perder está no outbox, gravado na mesma transação da escrita, e não numa fila chamada depois do commit?
- [ ] Um caso de uso que pedia dois donos juntos foi resolvido por agregado, etapas ou consequência, e a escolha está registrada na spec?
- [ ] Tabela 1:1 ou dependente, gravada só junto com a raiz, mora no pai e não em submódulo?
- [ ] O grafo aponta para o módulo mais estável, e leitura contra a seta é composição no cliente (só exibir) ou read model (filtrar, ordenar, paginar)?

## 5. Cross-links

- Transação no repositório, com nome de propósito e plano calculado pelo service: `anatomia-do-modulo.md`.
- Pai orquestra filho; o filho não grava o pai: `submodulos.md`.
- Porta declarada pelo consumidor; comando pela porta; read model como exceção: `propriedade-de-tabelas.md`.
- Transação curta e nada externo dentro dela: `consultas.md`.
- Fila, `jobId` determinístico, enfileirar depois do commit: `cache-e-filas.md`.
