import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const node = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'template', 'common', 'project', '.specify', 'scripts', 'node');
const run = (cwd, script, ...args) => spawnSync(process.execPath, [path.join(node, script), ...args], { cwd, encoding: 'utf8' });
const git = (cwd, ...args) => spawnSync('git', ['-c', 'user.name=kit', '-c', 'user.email=kit@example.test', ...args], { cwd, encoding: 'utf8' });

const SOURCE = {
  pages: [
    {
      id: 'R01',
      name: 'Inscrever-se num curso',
      lanes: ['Aluno', 'Sistema'],
      nodes: [
        { id: 'R01-INI', kind: 'start', text: 'Aluno abre o curso', lane: 'Aluno', row: 1 },
        { id: 'R01-P01', kind: 'action', text: '[Inscrever-se]', lane: 'Aluno', row: 2 },
        { id: 'R01-D01', kind: 'decision', text: 'Ainda há vaga?', lane: 'Sistema', row: 3 },
        { id: 'R01-E01', kind: 'error', text: 'E1 · As vagas acabaram.', lane: 'Sistema', row: 3, column: 1 },
        { id: 'R01-P02', kind: 'action', text: 'Sistema grava a inscrição', lane: 'Sistema', row: 4 },
        { id: 'R01-FIM', kind: 'end', text: 'Inscrição confirmada', lane: 'Sistema', row: 5 },
      ],
      edges: [
        { from: 'R01-INI', to: 'R01-P01' },
        { from: 'R01-P01', to: 'R01-D01' },
        { from: 'R01-D01', to: 'R01-E01', label: 'Não' },
        { from: 'R01-D01', to: 'R01-P02', label: 'Sim' },
        { from: 'R01-E01', to: 'R01-FIM' },
        { from: 'R01-P02', to: 'R01-FIM' },
      ],
    },
  ],
};

const script = (happy, stress) =>
  [`**${happy}**`, '', '| # | Passo | Esperado | Situação |', '|---|---|---|---|', '| ① | a | b | ⏳ |', '| ② | c | d | ⏳ |', '', `**${stress}**`, '', '| # | Caso | Esperado | Situação |', '|---|---|---|---|', '| E1 | x | y | ⏳ |', ''].join('\n');

test('flows-drawio generates a draw.io and validates it against a script, in pt-BR or English titles', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-flows-'));
  fs.writeFileSync(path.join(dir, 'source.json'), JSON.stringify(SOURCE));
  const drawio = path.join(dir, 'fluxos.drawio');
  const generated = run(dir, 'flows-drawio.mjs', 'generate', path.join(dir, 'source.json'), drawio);
  assert.equal(generated.status, 0, generated.stderr + generated.stdout);
  assert.match(run(dir, 'flows-drawio.mjs', 'text', drawio).stdout, /Ainda há vaga\?/);

  fs.mkdirSync(path.join(dir, 'roteiros'));
  for (const [happy, stress] of [['Caminho feliz', 'Estresse'], ['Happy path', 'Stress']]) {
    fs.writeFileSync(path.join(dir, 'roteiros', 'R01-inscrever.md'), script(happy, stress));
    const valid = run(dir, 'flows-drawio.mjs', 'validate', drawio, path.join(dir, 'roteiros'));
    assert.equal(valid.status, 0, `${happy}: ${valid.stdout}${valid.stderr}`);
  }

  fs.writeFileSync(path.join(dir, 'roteiros', 'R01-inscrever.md'), script('Caminho feliz', 'Estresse').replace('| ② | c | d | ⏳ |\n', ''));
  assert.notEqual(run(dir, 'flows-drawio.mjs', 'validate', drawio, path.join(dir, 'roteiros')).status, 0);
});

const MAP = {
  pages: [
    {
      id: 'mapa',
      name: 'Fluxo completo',
      layout: 'horizontal',
      flowPages: true,
      title: 'Inscrição',
      flowTitles: [{ id: 'R01', title: 'Inscrever-se' }],
      nodes: [
        { id: 'R01-INI', kind: 'start', actor: 'Aluno', title: 'Abre o curso', col: 0, row: 0 },
        { id: 'R01-P01', kind: 'screen', actor: 'Aluno', title: 'Inscrição', caption: 'Campos:\nTurma · obrigatória', col: 1, row: 0 },
        { id: 'R01-D01', kind: 'decision', actor: 'Sistema', title: 'Ainda há vaga?', col: 2, row: 0 },
        { id: 'R01-E01', kind: 'error', actor: 'Sistema', title: 'E1 · Vagas esgotadas', caption: 'Mensagem:\nAs vagas acabaram.', col: 2, row: 1 },
        { id: 'R01-FIM', kind: 'end', actor: 'Sistema', title: 'Inscrição confirmada', col: 3, row: 0 },
      ],
      edges: [
        { from: 'R01-INI', to: 'R01-P01' },
        { from: 'R01-P01', to: 'R01-D01' },
        { from: 'R01-D01', to: 'R01-E01', label: 'Não' },
        { from: 'R01-D01', to: 'R01-FIM', label: 'Sim' },
      ],
    },
  ],
};

test('flows-drawio extracts the process map back to a faithful source and finds overlaps', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-extract-'));
  const file = (name) => path.join(dir, name);
  fs.writeFileSync(file('source.json'), JSON.stringify(MAP));
  assert.equal(run(dir, 'flows-drawio.mjs', 'generate', file('source.json'), file('fluxos.drawio')).status, 0);
  const clear = run(dir, 'flows-drawio.mjs', 'overlaps', file('fluxos.drawio'));
  assert.equal(clear.status, 0, clear.stdout);

  const extracted = run(dir, 'flows-drawio.mjs', 'extract', file('fluxos.drawio'), file('back.json'));
  assert.equal(extracted.status, 0, extracted.stderr);
  assert.equal(run(dir, 'flows-drawio.mjs', 'generate', file('back.json'), file('back.drawio')).status, 0);
  assert.match(run(dir, 'flows-drawio.mjs', 'diff', file('back.drawio'), file('fluxos.drawio')).stdout, /no changes/);

  const stacked = structuredClone(MAP);
  stacked.pages[0].nodes.push({ id: 'R01-N01', kind: 'note', title: 'Regra: em cima do início', col: 0, row: 0 });
  fs.writeFileSync(file('stacked.json'), JSON.stringify(stacked));
  run(dir, 'flows-drawio.mjs', 'generate', file('stacked.json'), file('stacked.drawio'));
  const overlapping = run(dir, 'flows-drawio.mjs', 'overlaps', file('stacked.drawio'));
  assert.equal(overlapping.status, 1);
  assert.match(overlapping.stdout, /R01-INI × R01-N01|R01-N01 × R01-INI/);
});

test('flows-drawio records the spec base in the draw.io and lists what changed in the spec since', () => {
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-spec-'));
  git(repo, 'init', '-q');
  const feature = path.join(repo, 'specs', '001-x');
  fs.mkdirSync(feature, { recursive: true });
  fs.writeFileSync(path.join(feature, 'spec.md'), '- FR-001: a pessoa se inscreve numa turma aberta.\n');
  fs.writeFileSync(path.join(feature, 'plan.md'), '# Plano\n');
  fs.writeFileSync(path.join(repo, 'source.json'), JSON.stringify(MAP));
  const drawio = path.join(feature, 'fluxos.drawio');
  run(repo, 'flows-drawio.mjs', 'generate', path.join(repo, 'source.json'), drawio);

  assert.match(run(repo, 'flows-drawio.mjs', 'spec-diff', drawio, feature).stdout, /no spec base/);
  assert.equal(run(repo, 'flows-drawio.mjs', 'spec-mark', drawio, feature).status, 0);
  assert.match(fs.readFileSync(drawio, 'utf8'), /<mxfile [^>]*spec="spec\.md=[0-9a-f]{40};plan\.md=[0-9a-f]{40}"/);
  assert.match(run(repo, 'flows-drawio.mjs', 'spec-diff', drawio, feature).stdout, /no spec changes/);

  fs.writeFileSync(path.join(feature, 'spec.md'), '- FR-001: a pessoa se inscreve numa turma aberta, com fila de espera.\n');
  fs.mkdirSync(path.join(feature, 'contracts'));
  fs.writeFileSync(path.join(feature, 'contracts', 'api.md'), 'POST /enrollments\n');
  run(repo, 'flows-drawio.mjs', 'generate', path.join(repo, 'source.json'), drawio); // regenerating keeps the base
  const changed = run(repo, 'flows-drawio.mjs', 'spec-diff', drawio, feature).stdout;
  assert.match(changed, /## spec\.md/);
  assert.match(changed, /\{\+.*fila de espera.*\+\}/);
  assert.match(changed, /## contracts\/api\.md \(new since the base\)/);
  assert.doesNotMatch(changed, /plan\.md/);
});

test('tables-dbml checks that the planned file opens on its own and lists what changes against the schema', () => {
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-tables-'));
  git(repo, 'init', '-q');
  fs.mkdirSync(path.join(repo, 'dbml'));
  fs.writeFileSync(path.join(repo, 'sdd.config.json'), JSON.stringify({ tables: { source: 'dbml/schema.dbml' } }));
  const level = 'Enum Level {\n  BASIC\n  ADVANCED\n}\n';
  fs.writeFileSync(path.join(repo, 'dbml', 'schema.dbml'), `Table courses {\n  id String [pk]\n  title String [not null]\n}\n\n${level}`);
  const feature = path.join(repo, 'specs', '001-x');
  fs.mkdirSync(feature, { recursive: true });
  const planned = path.join(feature, 'tabelas.planejado.dbml');
  const courses = 'Table courses {\n  id String [pk]\n  title String [not null]\n  seatLimit Int\n}\n';
  const enrollments = 'Table enrollments {\n  id String [pk]\n  courseId String [ref: > courses.id]\n  level Level\n}\n';

  fs.writeFileSync(planned, enrollments);
  const missing = run(repo, 'tables-dbml.mjs', feature);
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /ref to "courses"/);
  assert.match(missing.stderr, /enum "Level" is used but not defined/);

  fs.writeFileSync(planned, `${courses}\n${enrollments}\n${level}\nTableGroup inscricao {\n  courses\n  enrollments\n}\n`);
  const ok = run(repo, 'tables-dbml.mjs', feature);
  assert.equal(ok.status, 0, ok.stderr + ok.stdout);
  assert.match(ok.stdout, /courses: changes \+seatLimit/);
  assert.match(ok.stdout, /enrollments: new/);
  assert.deepEqual(fs.readdirSync(feature), ['tabelas.planejado.dbml']);
});
