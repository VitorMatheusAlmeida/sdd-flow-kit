import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { tempProject, cleanup, invokePowerShell } from './helpers/install.mjs';

const allModules = 'ci,husky,github-templates,adr,boundaries';

const invoke = invokePowerShell;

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
      await access(path.join(project, '.claude/skills/visual-design/SKILL.md'));
      await access(path.join(project, '.claude/skills/speckit-specify/SKILL.md'));
      assert.match(await readFile(path.join(project, '.claude/skills/code-analyze/SKILL.md'),'utf8'),/architecture skills apply only when their package exists/i);
      for (const skill of await readdir(path.join(project, '.claude/skills'))) {
        const entry = path.join(project, '.claude/skills', skill, 'SKILL.md');
        assert.doesNotMatch(await readFile(entry, 'utf8').catch(() => ''), /frontend-design:frontend-design/, skill);
      }
      assert.match(await readFile(path.join(project, 'sdd.config.json'), 'utf8'), /"designSkill": "visual-design"/);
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
      for (const skill of ['backend-modules', 'frontend-modules', 'mobile-modules', 'visual-design']) {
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
      for (const skill of ['backend-modules', 'frontend-modules', 'mobile-modules', 'visual-design']) {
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
