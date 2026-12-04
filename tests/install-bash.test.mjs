import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile, writeFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { tempProject, cleanup, run, root } from './helpers/install.mjs';

const available = process.platform !== 'win32' && run('bash', ['--version']).status === 0;
const script = path.join(root, 'install.sh');
const allModules = 'ci,husky,github-templates,adr,boundaries';
const invoke = (args, env = {}) =>
  run('bash', [script, ...args], { cwd: root, env: { ...process.env, ...env } });

test('Bash uses arrays or exact equality for selectors and target matching', async () => {
  const source = await readFile(script, 'utf8');
  assert.doesNotMatch(source, /grep -q "\^\$r/);
  assert.match(source, /\[ "\$pr" = "\$r" \]/);
});

test(
  'Bash installs only selected project modules in paths with metacharacters',
  { skip: !available },
  async () => {
    const project = await tempProject('sdd [exact] space ');
    try {
      const result = invoke([
        '--template',
        '--project',
        project,
        '--agent',
        'cursor',
        '--project-modules',
        allModules,
        '--json',
      ]);
      assert.equal(result.status, 0, result.stderr);
      assert.equal(JSON.parse(result.stdout).resultClass, 0);
      assert.match(await readFile(path.join(project, '.cursor/skills/clean-code/SKILL.md'), 'utf8'), /^---/);
      await access(path.join(project, '.github/workflows/ci.yml'));
      await access(path.join(project, '.husky/pre-commit'));
      await access(path.join(project, '.github/pull_request_template.md'));
      await access(path.join(project, 'docs/adr/README.md'));
      await access(path.join(project, 'eslint.boundaries.mjs'));
    } finally {
      await cleanup(project);
    }
  },
);

test('Bash automated full install preserves pre-modular defaults', { skip: !available }, async () => {
  const project = await tempProject('sdd defaults ');
  try {
    const result = invoke(['--template', '--project', project, '--agent', 'claude']);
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
});

test('Bash core-only installation excludes optional project modules', { skip: !available }, async () => {
  const project = await tempProject('sdd core ');
  try {
    const result = invoke([
      '--template',
      '--project',
      project,
      '--agent',
      'claude',
      '--project-modules',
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
});

test('Bash installs an individual hook without sibling hooks', { skip: !available }, async () => {
  const project = await tempProject('sdd one hook ');
  try {
    const result = invoke([
      '--template',
      '--project',
      project,
      '--agent',
      'claude',
      '--project-modules',
      'commit-message',
    ]);
    assert.equal(result.status, 0, result.stderr);
    await access(path.join(project, '.husky/commit-msg'));
    await access(path.join(project, 'commitlint.config.mjs'));
    await assert.rejects(access(path.join(project, '.husky/pre-commit')));
    await assert.rejects(access(path.join(project, '.husky/pre-push')));
  } finally {
    await cleanup(project);
  }
});

test('Bash accepts an intact CRLF skill checkout as unchanged', { skip: !available }, async () => {
  const project = await tempProject('sdd crlf ');
  try {
    const args = ['--project', project, '--agent', 'claude', '--skills', 'clean-code'];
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
    result = invoke([...args, '--dry-run', '--json']);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(
      JSON.parse(result.stdout).operations.find((operation) => operation.skill === 'clean-code').action,
      'unchanged',
    );
    assert.equal(invoke([...args, '--check']).status, 0);
  } finally {
    await cleanup(project);
  }
});

test('Bash conflict, force, check, dry-run and full rollback', { skip: !available }, async () => {
  const project = await tempProject('sdd [rollback] ');
  try {
    const args = ['--project', project, '--agent', 'claude', '--skills', 'clean-code'];
    assert.equal(invoke([...args, '--dry-run']).status, 0);
    assert.equal(invoke(args).status, 0);
    const skill = path.join(project, '.claude/skills/clean-code/SKILL.md');
    await writeFile(skill, `${await readFile(skill, 'utf8')}\nlocal`);
    assert.equal(invoke(args).status, 3);
    assert.equal(invoke([...args, '--check']).status, 4);
    assert.equal(invoke([...args, '--force']).status, 0);

    const full = await tempProject('sdd [full] ');
    try {
      await writeFile(path.join(full, 'commitlint.config.mjs'), 'local\n');
      const result = invoke(
        [
          '--template',
          '--project',
          full,
          '--agent',
          'kiro',
          '--project-modules',
          'husky',
          '--force',
          '--json',
        ],
        { SDD_INSTALL_FAIL_AFTER: '3' },
      );
      assert.equal(result.status, 5);
      assert.equal(JSON.parse(result.stdout).rollback.attempted, true);
      assert.equal(await readFile(path.join(full, 'commitlint.config.mjs'), 'utf8'), 'local\n');
      assert.deepEqual((await readdir(full)).sort(), ['commitlint.config.mjs']);
    } finally {
      await cleanup(full);
    }
  } finally {
    await cleanup(project);
  }
});
