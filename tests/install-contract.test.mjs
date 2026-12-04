import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { tempProject, cleanup, run, root } from './helpers/install.mjs';

const ps = process.platform === 'win32' ? 'powershell' : 'pwsh';
const script = path.join(root, 'install.ps1');
const invoke = (args) => run(ps, ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', script, ...args], { cwd: root });

test('unsupported and missing full integration fail before writes', async () => {
  const project = await tempProject();
  try {
    assert.equal(invoke(['-Template', '-Project', project]).status, 2);
    assert.equal(invoke(['-Template', '-Project', project, '-Agent', 'unknown']).status, 2);
  } finally {
    await cleanup(project);
  }
});

test('integration listing exposes capabilities', () => {
  const result = invoke(['-ListIntegrations']);
  assert.equal(result.status, 0);
  assert.match(result.stdout, /claude: full=True skills=True/i);
});

test('Node installation is explicit and mutually exclusive in automated runs', async () => {
  const project = await tempProject();
  try {
    const conflict = invoke([
      '-Template',
      '-Project',
      project,
      '-Agent',
      'claude',
      '-InstallNode',
      '-SkipNode',
    ]);
    assert.equal(conflict.status, 2);
    assert.match(conflict.stderr, /either -InstallNode or -SkipNode/i);

    const skipped = invoke([
      '-Template',
      '-Project',
      project,
      '-Agent',
      'claude',
      '-SkipNode',
      '-DryRun',
    ]);
    assert.equal(skipped.status, 0);
  } finally {
    await cleanup(project);
  }
});

test('project module selection rejects unknown and contradictory values before writes', async () => {
  const project = await tempProject();
  try {
    let result = invoke([
      '-Template',
      '-Project',
      project,
      '-Agent',
      'claude',
      '-ProjectModules',
      'unknown',
    ]);
    assert.equal(result.status, 2);
    assert.match(result.stderr, /Unknown project module/i);

    result = invoke([
      '-Template',
      '-Project',
      project,
      '-Agent',
      'claude',
      '-ProjectModules',
      'none,ci',
    ]);
    assert.equal(result.status, 2);
    assert.match(result.stderr, /cannot be combined/i);

    result = invoke([
      '-Template', '-Project', project, '-Agent', 'claude',
      '-ModuleSkills', 'unknown', '-ProjectModules', 'none',
    ]);
    assert.equal(result.status, 2);
    assert.match(result.stderr, /Unknown architecture skill/i);

    result = invoke([
      '-Template', '-Project', project, '-Agent', 'claude',
      '-ModuleSkills', 'none,mobile', '-ProjectModules', 'none',
    ]);
    assert.equal(result.status, 2);
    assert.match(result.stderr, /cannot be combined/i);
  } finally {
    await cleanup(project);
  }
});

test('selected project modules explain their utility and requirements in terminal output', async () => {
  const project = await tempProject();
  try {
    const result = invoke([
      '-Template',
      '-Project',
      project,
      '-Agent',
      'claude',
      '-ProjectModules',
      'ci,husky,adr',
      '-DryRun',
    ]);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /Selected architecture skills/i);
    assert.match(result.stdout, /backend -> backend-modules/i);
    assert.match(result.stdout, /frontend -> frontend-modules/i);
    assert.match(result.stdout, /mobile -> mobile-modules/i);
    assert.match(result.stdout, /clean-code.*installed automatically/is);
    assert.match(result.stdout, /ci\s+Adds an honest pull-request diff-hygiene baseline/i);
    assert.match(result.stdout, /Needs: A GitHub repository with GitHub Actions enabled/i);
    assert.match(result.stdout, /commit-message\s+Rejects commit messages that do not follow Conventional Commits/i);
    assert.match(result.stdout, /pre-commit\s+Formats supported staged text files/i);
    assert.match(result.stdout, /pre-push\s+Runs the repository-owned validation selected for push time/i);
    assert.match(result.stdout, /adr\s+Adds a lightweight Architecture Decision Record process/i);
  } finally {
    await cleanup(project);
  }
});
