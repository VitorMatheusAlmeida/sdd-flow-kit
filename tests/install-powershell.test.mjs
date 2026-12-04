import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { tempProject, cleanup, run, root } from './helpers/install.mjs';

const ps = process.platform === 'win32' ? 'powershell' : 'pwsh';
const script = path.join(root, 'install.ps1');
const allModules = 'ci,husky,github-templates,adr,boundaries';

function invoke(args, env = {}) {
  return run(ps, ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', script, ...args], {
    cwd: root,
    env: { ...process.env, ...env },
  });
}

test(
  'PowerShell installs only selected project modules and reports conflicts',
  { skip: process.platform !== 'win32' },
  async () => {
    const project = await tempProject();
    try {
      const args = [
        '-Template',
        '-Project',
        project,
        '-Agent',
        'kiro',
        '-ProjectModules',
        allModules,
      ];
      let result = invoke([...args, '-DryRun', '-Json']);
      assert.equal(result.status, 0, result.stderr);
      const plan = JSON.parse(result.stdout);
      assert.equal(plan.resultClass, 0);
      assert.ok(plan.operations.some((operation) => operation.path === '.github/workflows/ci.yml'));
      assert.ok(plan.operations.some((operation) => operation.path === '.husky/pre-commit'));

      result = invoke(args);
      assert.equal(result.status, 0, result.stderr || result.stdout);
      const metadata = JSON.parse(await readFile(path.join(project, '.specify/integration.json')));
      assert.equal(metadata.integration, 'kiro');
      await access(path.join(project, '.kiro/skills/clean-code/SKILL.md'));
      await access(path.join(project, '.github/workflows/ci.yml'));
      await access(path.join(project, '.github/pull_request_template.md'));
      await access(path.join(project, '.husky/pre-push'));
      await access(path.join(project, 'docs/adr/0000-template.md'));
      await access(path.join(project, 'eslint.boundaries.mjs'));

      assert.equal(invoke(args).status, 3);
      assert.equal(invoke([...args, '-DryRun']).status, 3);
    } finally {
      await cleanup(project);
    }
  },
);

test(
  'PowerShell automated full install preserves pre-modular defaults when selection is omitted',
  { skip: process.platform !== 'win32' },
  async () => {
    const project = await tempProject();
    try {
      const result = invoke(['-Template', '-Project', project, '-Agent', 'claude']);
      assert.equal(result.status, 0, result.stderr);
      await access(path.join(project, '.husky/commit-msg'));
      await access(path.join(project, '.husky/pre-commit'));
      await access(path.join(project, '.husky/pre-push'));
      await access(path.join(project, '.github/ISSUE_TEMPLATE/bug.md'));
      await access(path.join(project, '.github/pull_request_template.md'));
      await access(path.join(project, 'docs/adr/README.md'));
      await access(path.join(project, 'eslint.boundaries.mjs'));
      await assert.rejects(access(path.join(project, '.github/workflows/ci.yml')));
    } finally {
      await cleanup(project);
    }
  },
);

test(
  'PowerShell core-only installation excludes every optional project module',
  { skip: process.platform !== 'win32' },
  async () => {
    const project = await tempProject();
    try {
      const result = invoke([
        '-Template',
        '-Project',
        project,
        '-Agent',
        'claude',
        '-ProjectModules',
        'none',
      ]);
      assert.equal(result.status, 0, result.stderr);
      await access(path.join(project, '.specify/integration.json'));
      await assert.rejects(access(path.join(project, '.github/workflows/ci.yml')));
      await assert.rejects(access(path.join(project, '.husky/pre-commit')));
      await assert.rejects(access(path.join(project, '.github/pull_request_template.md')));
      await assert.rejects(access(path.join(project, 'docs/adr/README.md')));
      await assert.rejects(access(path.join(project, 'eslint.boundaries.mjs')));
    } finally {
      await cleanup(project);
    }
  },
);

test(
  'PowerShell installs an individual GitHub template without sibling templates',
  { skip: process.platform !== 'win32' },
  async () => {
    const project = await tempProject();
    try {
      const result = invoke([
        '-Template',
        '-Project',
        project,
        '-Agent',
        'claude',
        '-ProjectModules',
        'github-pr',
      ]);
      assert.equal(result.status, 0, result.stderr);
      await access(path.join(project, '.github/pull_request_template.md'));
      await assert.rejects(access(path.join(project, '.github/ISSUE_TEMPLATE/bug.md')));
      await assert.rejects(access(path.join(project, '.husky/pre-commit')));
    } finally {
      await cleanup(project);
    }
  },
);

test(
  'PowerShell full-template failure restores every applied file',
  { skip: process.platform !== 'win32' },
  async () => {
    const project = await tempProject();
    try {
      await writeFile(path.join(project, 'commitlint.config.mjs'), 'local\n');
      const result = invoke(
        [
          '-Template',
          '-Project',
          project,
          '-Agent',
          'kiro',
          '-ProjectModules',
          'husky',
          '-Force',
          '-Json',
        ],
        { SDD_INSTALL_FAIL_AFTER: '3' },
      );
      assert.equal(result.status, 5);
      assert.equal(JSON.parse(result.stdout).rollback.succeeded, true);
      assert.equal(await readFile(path.join(project, 'commitlint.config.mjs'), 'utf8'), 'local\n');
      assert.deepEqual((await readdir(project)).sort(), ['commitlint.config.mjs']);
    } finally {
      await cleanup(project);
    }
  },
);

test('PowerShell accepts an intact CRLF skill checkout as unchanged', async () => {
  const project = await tempProject();
  try {
    const args = ['-Project', project, '-Agent', 'claude', '-Skills', 'clean-code'];
    let result = invoke(args);
    assert.equal(result.status, 0, result.stderr);
    const directory = path.join(project, '.claude/skills/clean-code');
    for (const name of await readdir(directory, { recursive: true })) {
      const file = path.join(directory, name);
      try {
        const text = await readFile(file, 'utf8');
        await writeFile(file, text.replace(/\r?\n/g, '\r\n'));
      } catch {}
    }
    result = invoke([...args, '-DryRun', '-Json']);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(
      JSON.parse(result.stdout).operations.find((operation) => operation.skill === 'clean-code').action,
      'unchanged',
    );
    assert.equal(invoke([...args, '-Check']).status, 0);
  } finally {
    await cleanup(project);
  }
});

test('PowerShell skills create, reinstall, update, conflict, force, check and rollback', async () => {
  const project = await tempProject();
  try {
    const args = ['-Project', project, '-Agent', 'claude', '-Skills', 'clean-code'];
    let result = invoke([...args, '-DryRun', '-Json']);
    assert.equal(result.status, 0, result.stderr || result.stdout);
    assert.equal(JSON.parse(result.stdout).operations[0].action, 'create');
    assert.equal(invoke(args).status, 0);
    assert.equal(invoke(args).status, 0);
    assert.equal(invoke([...args, '-Check']).status, 0);

    const skill = path.join(project, '.claude/skills/clean-code/SKILL.md');
    await writeFile(skill, `${await readFile(skill, 'utf8')}\nlocal`);
    assert.equal(invoke(args).status, 3);
    result = invoke([...args, '-Check', '-Json']);
    assert.equal(result.status, 4);
    assert.equal(JSON.parse(result.stdout).status, 'drift');
    assert.equal(invoke([...args, '-Force']).status, 0);

    const before = await readFile(skill);
    result = invoke(
      ['-Project', project, '-Agent', 'claude,cursor', '-Skills', 'clean-code', '-Force', '-Json'],
      { SDD_INSTALL_FAIL_ON: 'cursor' },
    );
    assert.equal(result.status, 5);
    assert.equal(JSON.parse(result.stdout).rollback.succeeded, true);
    assert.deepEqual(await readFile(skill), before);
  } finally {
    await cleanup(project);
  }
});
