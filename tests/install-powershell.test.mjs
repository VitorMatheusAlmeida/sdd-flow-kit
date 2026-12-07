import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { tempProject, cleanup, run, root } from './helpers/install.mjs';

const ps = process.platform === 'win32' ? 'powershell' : 'pwsh';
const script = path.join(root, 'install.ps1');
const allModules = 'ci,husky,github-templates,adr,boundaries';

function invoke(args, env = {}, input) {
  return run(ps, ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', script, ...args], {
    cwd: root,
    env: { ...process.env, ...env },
    input,
  });
}

test(
  'PowerShell installs multiple AI integrations with selected project modules and reports conflicts',
  { skip: process.platform !== 'win32' },
  async () => {
    const project = await tempProject();
    try {
      const args = [
        '-Template',
        '-Project',
        project,
        '-Agent',
        'claude,kiro',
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
      assert.equal(metadata.integration, 'claude');
      assert.equal(metadata.version, '0.16.5.dev0');
      assert.equal(metadata.integration_state_schema, 1);
      assert.deepEqual(metadata.installed_integrations, ['claude', 'kiro']);
      assert.equal(metadata.default_integration, 'claude');
      assert.deepEqual(metadata.sdd_flow_kit.integrations.map((item) => item.id), ['claude', 'kiro']);
      assert.equal(metadata.integration_settings.claude.script, 'ps');
      assert.equal(metadata.integration_settings.kiro.invoke_separator, '-');
      const initOptions = JSON.parse(await readFile(path.join(project, '.specify/init-options.json')));
      assert.equal(initOptions.ai_skills, true);
      assert.equal(initOptions.feature_numbering, 'sequential');
      assert.equal(initOptions.here, true);
      assert.equal(initOptions.speckit_version, '0.16.5.dev0');
      assert.deepEqual(initOptions.integrations, ['claude', 'kiro']);
      await access(path.join(project, '.claude/skills/clean-code/SKILL.md'));
      await access(path.join(project, '.kiro/skills/clean-code/SKILL.md'));
      await access(path.join(project, 'CLAUDE.md'));
      await access(path.join(project, '.kiro/steering/sdd-flow-kit.md'));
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
  'PowerShell deduplicates full integrations that share the codex identity and destination',
  { skip: process.platform !== 'win32' },
  async () => {
    const project = await tempProject();
    try {
      const result = invoke([
        '-Template', '-Project', project, '-Agent', 'codex,agents',
        '-ModuleSkills', 'none', '-ProjectModules', 'none',
      ]);
      assert.equal(result.status, 0, result.stderr);
      await access(path.join(project, '.agents/skills/clean-code/SKILL.md'));
      const metadata = JSON.parse(await readFile(path.join(project, '.specify/integration.json')));
      assert.deepEqual(metadata.installed_integrations, ['codex']);
      assert.deepEqual(metadata.sdd_flow_kit.integrations.map((item) => item.id), ['codex']);
    } finally {
      await cleanup(project);
    }
  },
);

test(
  'PowerShell all alias plans every supported AI integration once',
  { skip: process.platform !== 'win32' },
  async () => {
    const project = await tempProject();
    try {
      const result = invoke([
        '-Template', '-Project', project, '-Agent', 'all',
        '-ModuleSkills', 'none', '-ProjectModules', 'none', '-DryRun', '-Json',
      ]);
      assert.equal(result.status, 0, result.stderr);
      const paths = JSON.parse(result.stdout).operations.map((operation) => operation.path);
      for (const expected of [
        '.claude/skills/clean-code/SKILL.md', '.kiro/skills/clean-code/SKILL.md',
        '.agents/skills/clean-code/SKILL.md', '.cursor/skills/clean-code/SKILL.md',
        '.github/skills/clean-code/SKILL.md', '.gemini/skills/clean-code/SKILL.md',
      ]) assert(paths.includes(expected), expected);
    } finally {
      await cleanup(project);
    }
  },
);

test(
  'PowerShell installs only the selected architecture skill and always keeps clean-code',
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
        '-ModuleSkills',
        'mobile',
        '-ProjectModules',
        'none',
      ]);
      assert.equal(result.status, 0, result.stderr);
      await access(path.join(project, '.claude/skills/clean-code/SKILL.md'));
      await access(path.join(project, '.claude/skills/mobile-modules/SKILL.md'));
      await access(path.join(project, '.claude/skills/speckit-specify/SKILL.md'));
      assert.match(await readFile(path.join(project, '.claude/skills/code-analyze/SKILL.md'),'utf8'),/architecture skills apply only when their package exists/i);
      await assert.rejects(access(path.join(project, '.claude/skills/backend-modules/SKILL.md')));
      await assert.rejects(access(path.join(project, '.claude/skills/frontend-modules/SKILL.md')));
    } finally {
      await cleanup(project);
    }
  },
);

test(
  'PowerShell architecture skill none still installs clean-code',
  { skip: process.platform !== 'win32' },
  async () => {
    const project = await tempProject();
    try {
      const result = invoke([
        '-Template', '-Project', project, '-Agent', 'claude',
        '-ModuleSkills', 'none', '-ProjectModules', 'none',
      ]);
      assert.equal(result.status, 0, result.stderr);
      assert.match(result.stdout, /Selected architecture skills: none \(clean-code remains installed\)/);
      assert.match(result.stdout, /Selected optional project modules: none/);
      await access(path.join(project, '.claude/skills/clean-code/SKILL.md'));
      for (const skill of ['backend-modules', 'frontend-modules', 'mobile-modules']) {
        await assert.rejects(access(path.join(project, `.claude/skills/${skill}/SKILL.md`)));
      }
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
      for (const skill of ['backend-modules', 'frontend-modules', 'mobile-modules']) {
        await access(path.join(project, `.claude/skills/${skill}/SKILL.md`));
      }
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

test(
  'PowerShell multi-agent full-template failure restores every applied file',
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
          'claude,kiro',
          '-ProjectModules',
          'husky',
          '-Force',
          '-Json',
        ],
        { SDD_INSTALL_FAIL_ON_PATH_PREFIX: '.kiro/' },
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
