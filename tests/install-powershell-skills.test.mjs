import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { tempProject, cleanup, invokePowerShell } from './helpers/install.mjs';

const allModules = 'ci,husky,github-templates,adr,boundaries';

const invoke = invokePowerShell;

test(
  'PowerShell interactive selector uses Enter, J/K, and explicit confirmation',
  { skip: process.platform !== 'win32' },
  async () => {
    const project = await tempProject();
    try {
      const down = '\u001b[B';
      const input = `${down}\n\nk\n\njj\nj\nk\n`;
      const result = invoke(['-Project', project], { SDD_ALLOW_STDIN: '1' }, input);
      assert.equal(result.status, 0, result.stderr);
      await access(path.join(project, '.claude/skills/clean-code/SKILL.md'));
      await access(path.join(project, '.claude/skills/backend-modules/SKILL.md'));
      await access(path.join(project, '.claude/skills/mobile-modules/SKILL.md'));
      await assert.rejects(access(path.join(project, '.claude/skills/frontend-modules/SKILL.md')));
      assert.match(result.stdout, /Continue and confirm/);
      assert.match(result.stdout, /Architecture skill: frontend/);
    } finally {
      await cleanup(project);
    }
  },
);

test(
  'PowerShell only-skills flow derives baseline and architecture skills without a generic skill selector',
  { skip: process.platform !== 'win32' },
  async () => {
    const project = await tempProject();
    try {
      const down = '\u001b[B';
      const input = `\n\n${down}\n${down.repeat(6)}\n${down.repeat(2)}\n${down}\n`;
      const result = invoke(['-Project', project], { SDD_ALLOW_STDIN: '1' }, input);
      assert.equal(result.status, 0, result.stderr);
      for (const agentRoot of ['.claude/skills', '.kiro/skills']) {
        await access(path.join(project, agentRoot, 'clean-code/SKILL.md'));
        await access(path.join(project, agentRoot, 'code-analyze/SKILL.md'));
        await access(path.join(project, agentRoot, 'flow-walkthrough/SKILL.md'));
        await access(path.join(project, agentRoot, 'mobile-modules/SKILL.md'));
        await access(path.join(project, agentRoot, 'visual-design/SKILL.md'));
        await assert.rejects(access(path.join(project, agentRoot, 'backend-modules/SKILL.md')));
        await assert.rejects(access(path.join(project, agentRoot, 'frontend-modules/SKILL.md')));
        await assert.rejects(access(path.join(project, agentRoot, 'speckit-specify/SKILL.md')));
      }
      assert.doesNotMatch(result.stdout, /Which skills\?/);
      assert.doesNotMatch(result.stdout, /\(\*\)/);
      assert.match(result.stdout, /\[x\] only skills/);
    } finally {
      await cleanup(project);
    }
  },
);

test(
  'PowerShell interactive selector cancels on Escape and truncated input',
  { skip: process.platform !== 'win32' },
  async () => {
    const down = '\u001b[B';
    for (const input of [`${down}\n\nk\n\u001b`, `${down}\n\nk\n`]) {
      const project = await tempProject();
      try {
        const result = invoke(['-Project', project], { SDD_ALLOW_STDIN: '1' }, input);
        assert.equal(result.status, 1);
        assert.match(result.stderr, /Cancelled|Input ended before selection was confirmed/i);
        await assert.rejects(access(path.join(project, '.specify/integration.json')));
      } finally {
        await cleanup(project);
      }
    }
  },
);

test(
  'PowerShell details wrap to a narrow terminal width',
  { skip: process.platform !== 'win32' },
  async () => {
    const project = await tempProject();
    try {
      const down = '\u001b[B';
      const result = invoke(
        ['-Project', project],
        { SDD_ALLOW_STDIN: '1', SDD_TERMINAL_WIDTH: '32' },
        `${down}\n\nk\nq`,
      );
      assert.equal(result.status, 1);
      const plain = result.stdout.replace(/\u001b\[[0-9;]*[A-Za-z]/g, '');
      const lines = plain.split(/\r?\n/);
      const start = lines.indexOf('Architecture skill: backend');
      assert(start >= 0);
      for (const line of lines.slice(start).filter(Boolean)) assert(line.length <= 32, line);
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

test(
  'PowerShell installs visual-design with frontend or mobile and never with backend alone',
  { skip: process.platform !== 'win32' },
  async () => {
    const project = await tempProject();
    try {
      const plan = (modules) => {
        const result = invoke(['-Template', '-Project', project, '-Agent', 'claude', '-ModuleSkills', modules, '-ProjectModules', 'none', '-DryRun', '-Json']);
        assert.equal(result.status, 0, result.stderr);
        return JSON.parse(result.stdout).operations.map((operation) => operation.path);
      };
      assert.equal(plan('backend').some((p) => p.includes('/visual-design/')), false, 'backend alone');
      assert.ok(plan('frontend').includes('.claude/skills/visual-design/SKILL.md'), 'frontend');
    } finally {
      await cleanup(project);
    }
  },
);
