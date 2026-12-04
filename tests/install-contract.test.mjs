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
