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
  'Bash installs multiple AI integrations with selected project modules in paths with metacharacters',
  { skip: !available },
  async () => {
    const project = await tempProject('sdd [exact] space ');
    try {
      const result = invoke([
        '--template',
        '--project',
        project,
        '--agent',
        'cursor,gemini',
        '--project-modules',
        allModules,
        '--json',
      ]);
      assert.equal(result.status, 0, result.stderr);
      assert.equal(JSON.parse(result.stdout).resultClass, 0);
      assert.match(await readFile(path.join(project, '.cursor/skills/clean-code/SKILL.md'), 'utf8'), /^---/);
      assert.match(await readFile(path.join(project, '.gemini/skills/clean-code/SKILL.md'), 'utf8'), /^---/);
      const metadata = JSON.parse(await readFile(path.join(project, '.specify/integration.json'), 'utf8'));
      assert.equal(metadata.version, '0.16.5.dev0');
      assert.equal(metadata.integration_state_schema, 1);
      assert.deepEqual(metadata.installed_integrations, ['cursor', 'gemini']);
      assert.equal(metadata.default_integration, 'cursor');
      assert.deepEqual(metadata.sdd_flow_kit.integrations.map((item) => item.id), ['cursor', 'gemini']);
      assert.equal(metadata.integration_settings.cursor.script, 'sh');
      const initOptions = JSON.parse(await readFile(path.join(project, '.specify/init-options.json'), 'utf8'));
      assert.equal(initOptions.ai_skills, true);
      assert.equal(initOptions.feature_numbering, 'sequential');
      assert.equal(initOptions.here, true);
      assert.equal(initOptions.speckit_version, '0.16.5.dev0');
      assert.deepEqual(initOptions.integrations, ['cursor', 'gemini']);
      await access(path.join(project, '.cursor/rules/sdd-flow-kit.md'));
      await access(path.join(project, 'GEMINI.md'));
      await access(path.join(project, '.github/workflows/ci.yml'));
      await access(path.join(project, '.husky/pre-commit'));
      await access(path.join(project, '.github/pull_request_template.md'));
      await access(path.join(project, 'docs/adr/README.md'));
      await access(path.join(project, 'eslint.boundaries.mjs'));
      assert.equal(invoke([
        '--template', '--project', project, '--agent', 'cursor,gemini',
        '--project-modules', allModules,
      ]).status, 3);
    } finally {
      await cleanup(project);
    }
  },
);

test('Bash deduplicates full integrations that share the codex identity and destination', { skip: !available }, async () => {
  const project = await tempProject('sdd codex alias ');
  try {
    const result = invoke([
      '--template', '--project', project, '--agent', 'codex,agents',
      '--module-skills', 'none', '--project-modules', 'none',
    ]);
    assert.equal(result.status, 0, result.stderr);
    await access(path.join(project, '.agents/skills/clean-code/SKILL.md'));
    const metadata = JSON.parse(await readFile(path.join(project, '.specify/integration.json'), 'utf8'));
    assert.deepEqual(metadata.installed_integrations, ['codex']);
    assert.deepEqual(metadata.sdd_flow_kit.integrations.map((item) => item.id), ['codex']);
  } finally {
    await cleanup(project);
  }
});

test('Bash all alias installs every supported AI integration once', { skip: !available }, async () => {
  const project = await tempProject('sdd all agents ');
  try {
    const result = invoke([
      '--template', '--project', project, '--agent', 'all',
      '--module-skills', 'none', '--project-modules', 'none',
    ]);
    assert.equal(result.status, 0, result.stderr);
    for (const expected of [
      '.claude/skills/clean-code/SKILL.md', '.kiro/skills/clean-code/SKILL.md',
      '.agents/skills/clean-code/SKILL.md', '.cursor/skills/clean-code/SKILL.md',
      '.github/skills/clean-code/SKILL.md', '.gemini/skills/clean-code/SKILL.md',
    ]) await access(path.join(project, expected));
    const metadata = JSON.parse(await readFile(path.join(project, '.specify/integration.json'), 'utf8'));
    assert.deepEqual(metadata.installed_integrations, ['claude', 'kiro', 'codex', 'cursor', 'copilot', 'gemini']);
  } finally {
    await cleanup(project);
  }
});

test('Bash installs only selected architecture skills and always keeps clean-code', { skip: !available }, async () => {
  const project = await tempProject('sdd mobile only ');
  try {
    const result = invoke([
      '--template', '--project', project, '--agent', 'claude',
      '--module-skills', 'mobile', '--project-modules', 'none',
    ]);
    assert.equal(result.status, 0, result.stderr);
    await access(path.join(project, '.claude/skills/clean-code/SKILL.md'));
    await access(path.join(project, '.claude/skills/mobile-modules/SKILL.md'));
    await access(path.join(project, '.claude/skills/visual-design/SKILL.md'));
    await access(path.join(project, '.claude/skills/speckit-specify/SKILL.md'));
    assert.match(await readFile(path.join(project, '.claude/skills/code-analyze/SKILL.md'),'utf8'),/architecture skills apply only when their package exists/i);
    await assert.rejects(access(path.join(project, '.claude/skills/backend-modules/SKILL.md')));
    await assert.rejects(access(path.join(project, '.claude/skills/frontend-modules/SKILL.md')));
  } finally {
    await cleanup(project);
  }
});

test('Bash architecture skill none still installs clean-code', { skip: !available }, async () => {
  const project = await tempProject('sdd no architecture ');
  try {
    const result = invoke([
      '--template', '--project', project, '--agent', 'claude',
      '--module-skills', 'none', '--project-modules', 'none',
    ]);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stderr, /Selected architecture skills: none \(clean-code remains installed\)/);
    assert.match(result.stderr, /Selected optional project modules: none/);
    await access(path.join(project, '.claude/skills/clean-code/SKILL.md'));
    for (const skill of ['backend-modules', 'frontend-modules', 'mobile-modules', 'visual-design']) {
      await assert.rejects(access(path.join(project, `.claude/skills/${skill}/SKILL.md`)));
    }
  } finally {
    await cleanup(project);
  }
});

test('Bash automated full install preserves pre-modular defaults', { skip: !available }, async () => {
  const project = await tempProject('sdd defaults ');
  try {
    const result = invoke(['--template', '--project', project, '--agent', 'claude']);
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

test('Bash interactive module selector uses Enter to toggle and explicit confirmation', { skip: !available }, async () => {
  const project = await tempProject('sdd interactive ');
  try {
    const down = '\u001b[B';
    const input = `${down}\n\n${down}\n${down.repeat(5)}\n${down.repeat(3)}\n\n${down}\n${down.repeat(7)}\n`;
    const result = run('bash', [script, '--project', project], {
      cwd: root,
      env: { ...process.env, SDD_ALLOW_STDIN: '1' },
      input,
    });
    assert.equal(result.status, 0, result.stderr);
    await access(path.join(project, '.github/workflows/ci.yml'));
    await access(path.join(project, '.claude/skills/clean-code/SKILL.md'));
    await access(path.join(project, '.kiro/skills/clean-code/SKILL.md'));
    await access(path.join(project, '.husky/commit-msg'));
    assert.match(result.stderr, /Architecture module skills/);
    assert.match(result.stderr, /clean-code is always installed/);
    assert.match(result.stderr, /Architecture skill: backend/);
    assert.match(result.stderr, /Continue and confirm/);
    assert.match(result.stderr, /Module: ci/);
    assert.match(result.stderr, /Purpose:/);
    assert.match(result.stderr, /Requirements:/);
  } finally {
    await cleanup(project);
  }
});

test('Bash only-skills flow derives baseline and architecture skills without a generic skill selector', { skip: !available }, async () => {
  const project = await tempProject('sdd only skills ');
  try {
    const down = '\u001b[B';
    const input = `\n\n${down}\n${down.repeat(6)}\n${down.repeat(2)}\n${down}\n`;
    const result = run('bash', [script, '--project', project], {
      cwd: root,
      env: { ...process.env, SDD_ALLOW_STDIN: '1' },
      input,
    });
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
    assert.doesNotMatch(result.stderr, /Which skills\?/);
    assert.doesNotMatch(result.stderr, /\(\*\)/);
    assert.match(result.stderr, /\[x\] only skills/);
  } finally {
    await cleanup(project);
  }
});

test('Bash interactive selector supports J/K and selecting two architecture skills', { skip: !available }, async () => {
  const project = await tempProject('sdd keyboard ');
  try {
    const down = '\u001b[B';
    const input = `${down}\n\nk\n\njj\nj\nk\n`;
    const result = run('bash', [script, '--project', project], {
      cwd: root,
      env: { ...process.env, SDD_ALLOW_STDIN: '1' },
      input,
    });
    assert.equal(result.status, 0, result.stderr);
    await access(path.join(project, '.claude/skills/clean-code/SKILL.md'));
    await access(path.join(project, '.claude/skills/backend-modules/SKILL.md'));
    await access(path.join(project, '.claude/skills/mobile-modules/SKILL.md'));
    await assert.rejects(access(path.join(project, '.claude/skills/frontend-modules/SKILL.md')));
  } finally {
    await cleanup(project);
  }
});

test('Bash interactive selector cancels on Escape and truncated input', { skip: !available }, async () => {
  const down = '\u001b[B';
  for (const input of [`${down}\n\nk\n\u001b`, `${down}\n\nk\n`]) {
    const project = await tempProject('sdd cancel ');
    try {
      const result = run('bash', [script, '--project', project], {
        cwd: root,
        env: { ...process.env, SDD_ALLOW_STDIN: '1' },
        input,
      });
      assert.equal(result.status, 1);
      assert.match(result.stderr, /Cancelled|Input ended before selection was confirmed/i);
      await assert.rejects(access(path.join(project, '.specify/integration.json')));
    } finally {
      await cleanup(project);
    }
  }
});

test('Bash details wrap to a narrow terminal width', { skip: !available }, async () => {
  const project = await tempProject('sdd narrow ');
  try {
    const down = '\u001b[B';
    const result = run('bash', [script, '--project', project], {
      cwd: root,
      env: { ...process.env, SDD_ALLOW_STDIN: '1', SDD_TERMINAL_WIDTH: '32' },
      input: `${down}\n\nk\nq`,
    });
    assert.equal(result.status, 1);
    const plain = result.stderr.replace(/\u001b\[[0-9;]*[A-Za-z]/g, '');
    const lines = plain.split(/\r?\n/);
    const start = lines.indexOf('Architecture skill: backend');
    assert(start >= 0);
    for (const line of lines.slice(start).filter(Boolean)) assert(line.length <= 32, line);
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

test('Bash conflict, force, check, dry-run and multi-agent full rollback', { skip: !available }, async () => {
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
          'claude,kiro',
          '--project-modules',
          'husky',
          '--force',
          '--json',
        ],
        { SDD_INSTALL_FAIL_ON_PATH_PREFIX: '.kiro/' },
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
