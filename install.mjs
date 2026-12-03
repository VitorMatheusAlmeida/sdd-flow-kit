#!/usr/bin/env node
// Copies template/ into a project. Never overwrites a file that already exists (it lists it instead),
// unless --force. Node 18+, no dependency.
//
//   node install.mjs <project-dir> [--dry-run] [--force] [--only <prefix,...>]
//   node install.mjs --user [--dry-run] [--force]    # the non-speckit skills into ~/.claude/skills
//
// Skills only, for Claude, Kiro or both (each skill is installed as a unit, with a manifest of hashes):
//   node install.mjs <project-dir> --agent <agent>[,<agent>] [--skills a,b] [--dry-run [--json]] [--force] [--check]
//   agents: claude (.claude/skills), kiro (.kiro/skills), codex and agents (.agents/skills), cursor (.cursor/skills),
//           copilot (.github/skills), gemini (.gemini/skills); both = claude + kiro; all = every agent above.
//   node install.mjs --user --agent <agent> [--skills a,b] [...]   # user folders: ~/.claude, $KIRO_HOME or ~/.kiro, ~/.agents, ~/.cursor, ~/.copilot, ~/.gemini (all under skills/)
//   Exit codes: 0 ok / conforming, 1 conflict or drift, 2 invalid usage or source.
//
// --only limits the copy to paths starting with the given prefixes (e.g. --only .claude/skills,.specify).
// Updating the kit: pull it and run again with --force --only .claude/skills,.specify/scripts,.specify/templates
// (sdd.config.json, CLAUDE.md, extensions.yml and the constitution are yours after the first copy).
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KIT = path.dirname(fileURLToPath(import.meta.url));
const TEMPLATE = path.join(KIT, 'template');
const USER_SKILLS = ['clean-code', 'modulos-backend', 'frontend-modules', 'mobile-modules', 'code-analyze', 'flow-walkthrough'];

function parse(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--dry-run' || a === '--force' || a === '--user' || a === '--check' || a === '--json') out[a.slice(2)] = true;
    else if (a === '--agent') out.agent = argv[++i] ?? '';
    else if (a === '--skills') out.skills = (argv[++i] ?? '').split(',').filter(Boolean);
    else if (a === '--only') out.only = (argv[++i] ?? '').split(',').filter(Boolean);
    else out._.push(a);
  }
  return out;
}

function filesOf(dir, base = dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...filesOf(full, base));
    else out.push(path.relative(base, full).split(path.sep).join('/'));
  }
  return out;
}

function plan(source, target, { force = false, only } = {}) {
  const files = filesOf(source).filter((rel) => !only?.length || only.some((p) => rel === p || rel.startsWith(p.endsWith('/') ? p : `${p}/`)));
  const copy = [];
  const skip = [];
  for (const rel of files) {
    const exists = fs.existsSync(path.join(target, rel));
    if (exists && !force) skip.push(rel);
    else copy.push({ rel, overwrite: exists });
  }
  return { copy, skip };
}

function apply(source, target, steps) {
  for (const { rel } of steps) {
    const to = path.join(target, rel);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(path.join(source, rel), to);
  }
}

function report({ copy, skip }, dryRun) {
  const verb = dryRun ? 'to copy' : 'copied';
  console.log(`${copy.length} file(s) ${verb}${copy.some((c) => c.overwrite) ? ` (${copy.filter((c) => c.overwrite).length} overwritten)` : ''}.`);
  if (skip.length) {
    console.log(`\n${skip.length} file(s) already exist and were kept (merge by hand, or use --force):`);
    for (const rel of skip) console.log(`  - ${rel}`);
  }
}

function main() {
  const args = parse(process.argv.slice(2));
  if (args.agent !== undefined || args.skills || args.check || args.json) return skillsMain(args);

  if (args.user) {
    const target = path.join(os.homedir(), '.claude', 'skills');
    const source = path.join(TEMPLATE, '.claude', 'skills');
    const only = args.only?.length ? args.only : USER_SKILLS;
    const steps = plan(source, target, { force: args.force, only });
    if (!args['dry-run']) apply(source, target, steps.copy);
    report(steps, args['dry-run']);
    console.log(`\nSkills for the user at ${target}. The speckit-* skills stay per project (they depend on .specify/).`);
    return;
  }

  const target = args._[0] ? path.resolve(args._[0]) : null;
  if (!target || !fs.existsSync(target) || !fs.statSync(target).isDirectory()) {
    console.error('Usage: node install.mjs <project-dir> [--dry-run] [--force] [--only <prefix,...>]\n       node install.mjs --user [--dry-run] [--force]');
    process.exit(2);
  }
  if (path.resolve(target) === KIT) {
    console.error('The target is the kit itself. Pass the project folder.');
    process.exit(2);
  }
  const steps = plan(TEMPLATE, target, { force: args.force, only: args.only });
  if (!args['dry-run']) apply(TEMPLATE, target, steps.copy);
  report(steps, args['dry-run']);
  console.log(`
Next steps (README › Configure):
  1. Fill in ${path.join(target, 'sdd.config.json')}
  2. /speckit-constitution to write the project principles
  3. Optional quality gates: npm i -D husky lint-staged @commitlint/cli @commitlint/config-conventional
     npm pkg set scripts.prepare=husky && npm run prepare   (keeps the kit .husky/ hooks)`);
}

// ---------------------------------------------------------------------------------------------------------------
// Skills mode: install skills as units for Claude and/or Kiro, with a manifest, atomic apply and --check.
// ---------------------------------------------------------------------------------------------------------------
const MANIFEST = '.sdd-flow-kit-manifest.json';
// Where each agent looks for skills (project folder / user folder). Codex reads the shared `.agents/skills`
// folder, so `codex` and `agents` are the same target; `both` is claude + kiro; `all` is every agent below.
const AGENT_DIRS = {
  claude: { project: ['.claude', 'skills'], user: () => path.join(os.homedir(), '.claude', 'skills') },
  kiro: { project: ['.kiro', 'skills'], user: () => path.join(process.env.KIRO_HOME || path.join(os.homedir(), '.kiro'), 'skills') },
  codex: { project: ['.agents', 'skills'], user: () => path.join(os.homedir(), '.agents', 'skills') },
  cursor: { project: ['.cursor', 'skills'], user: () => path.join(os.homedir(), '.cursor', 'skills') },
  copilot: { project: ['.github', 'skills'], user: () => path.join(os.homedir(), '.copilot', 'skills') },
  gemini: { project: ['.gemini', 'skills'], user: () => path.join(os.homedir(), '.gemini', 'skills') },
  agents: { project: ['.agents', 'skills'], user: () => path.join(os.homedir(), '.agents', 'skills') },
};
const AGENT_HELP = 'claude, kiro, codex, cursor, copilot, gemini, agents (the shared .agents/skills folder), both (claude + kiro) or all; several separated by commas';

class UsageError extends Error {}

function parseAgents(value) {
  const names = [];
  for (const raw of value.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)) {
    if (raw === 'both') names.push('claude', 'kiro');
    else if (raw === 'all') names.push('claude', 'kiro', 'codex', 'cursor', 'copilot', 'gemini');
    else if (AGENT_DIRS[raw]) names.push(raw);
    else throw new UsageError(`unknown agent "${raw}". Use: ${AGENT_HELP}`);
  }
  if (!names.length) throw new UsageError(`--agent needs a value. Use: ${AGENT_HELP}`);
  return [...new Set(names)];
}
const SKILL_NAME = /^[a-z0-9][a-z0-9-]*$/;

function sha256(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function gitHead() {
  const r = spawnSync('git', ['-C', KIT, 'rev-parse', 'HEAD'], { encoding: 'utf8' });
  if (r.status !== 0) return { sha: 'unknown', dirty: false, git: false };
  const status = spawnSync('git', ['-C', KIT, 'status', '--porcelain', '--', 'template'], { encoding: 'utf8' });
  return { sha: r.stdout.trim(), dirty: status.status === 0 && status.stdout.trim().length > 0, git: true };
}

function commitResolves(sha) {
  if (!/^[0-9a-f]{7,40}$/.test(sha)) return false;
  return spawnSync('git', ['-C', KIT, 'cat-file', '-e', `${sha}^{commit}`]).status === 0;
}

function targetRoots(args) {
  const base = args.user ? null : path.resolve(args._[0]);
  const byRoot = new Map();
  for (const agent of parseAgents(args.agent)) {
    const root = args.user ? AGENT_DIRS[agent].user() : path.join(base, ...AGENT_DIRS[agent].project);
    const entry = byRoot.get(root) ?? { agent, agents: [], root, manifestPath: path.join(root, MANIFEST) };
    entry.agents.push(agent);
    byRoot.set(root, entry);
  }
  return [...byRoot.values()];
}

function readFrontmatter(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  if (!m) return null;
  const field = (k) => new RegExp(`^${k}:\\s*(.+)$`, 'm').exec(m[1])?.[1].trim().replace(/^(['"])(.*)\1$/, '$2');
  return { name: field('name'), description: field('description') };
}

// Frontmatter, name = directory, and every relative markdown link resolves (code spans and fences are ignored).
function validateSkill(name, dir) {
  const problems = [];
  const entry = path.join(dir, 'SKILL.md');
  if (!fs.existsSync(entry)) return [`${name}: SKILL.md is missing`];
  const text = fs.readFileSync(entry, 'utf8');
  const meta = readFrontmatter(text);
  if (!meta) problems.push(`${name}: SKILL.md has no frontmatter`);
  else {
    if (meta.name !== name) problems.push(`${name}: frontmatter name "${meta.name}" does not match the directory`);
    if (!meta.description) problems.push(`${name}: frontmatter description is missing`);
  }
  for (const rel of filesOf(dir).filter((f) => f.endsWith('.md'))) {
    const body = fs.readFileSync(path.join(dir, rel), 'utf8').replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '');
    for (const m of body.matchAll(/\]\((?!https?:|mailto:|#)([^)\s]+)\)/g)) {
      const link = m[1].split('#')[0];
      if (link && !fs.existsSync(path.resolve(path.dirname(path.join(dir, rel)), link))) problems.push(`${name}: ${rel} links to a missing file (${m[1]})`);
    }
  }
  return problems;
}

function hashesOf(dir) {
  const out = {};
  for (const rel of filesOf(dir)) out[rel] = sha256(path.join(dir, rel));
  return out;
}

function readManifest(manifestPath) {
  if (!fs.existsSync(manifestPath)) return null;
  try {
    return JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  } catch {
    return null;
  }
}

const sameHashes = (a, b) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());

function planSkills(args, names, head) {
  const sourceRoot = path.join(TEMPLATE, '.claude', 'skills');
  const sources = {};
  for (const name of names) {
    const dir = path.join(sourceRoot, name);
    sources[name] = { dir, hashes: hashesOf(dir) };
  }
  const targets = targetRoots(args).map((t) => {
    const manifest = readManifest(t.manifestPath);
    const skills = names.map((name) => {
      const src = sources[name];
      const dest = path.join(t.root, name);
      const installed = fs.existsSync(dest) ? hashesOf(dest) : null;
      let action;
      if (!installed) action = 'create';
      else if (sameHashes(installed, src.hashes)) action = 'unchanged';
      else if (manifest?.skills?.[name] && sameHashes(installed, manifest.skills[name].files)) action = 'update';
      else action = 'conflict';
      return {
        name,
        action,
        files: Object.entries(src.hashes).map(([rel, digest]) => ({ source: path.join(src.dir, rel), target: path.join(dest, rel), sha256: digest })),
        _hashes: src.hashes,
        _dest: dest,
      };
    });
    return { ...t, manifest, skills };
  });
  return { agent: args.agent, sourceCommit: head.sha, sourceDirty: head.dirty, targets };
}

const publicPlan = (plan) => ({
  agent: plan.agent,
  sourceCommit: plan.sourceCommit,
  sourceDirty: plan.sourceDirty,
  targets: plan.targets.map((t) => ({
    agent: t.agent,
    agents: t.agents,
    root: t.root,
    manifestPath: t.manifestPath,
    skills: t.skills.map(({ name, action, files }) => ({ name, action, files })),
  })),
});

function writeManifest(target, plan) {
  const previous = target.manifest?.skills ?? {};
  const skills = { ...previous };
  for (const s of target.skills) skills[s.name] = { files: s._hashes };
  const body = { kit: 'sdd-flow-kit', agent: target.agent, agents: target.agents, sourceCommit: plan.sourceCommit, sourceDirty: plan.sourceDirty, skills };
  const tmpFile = `${target.manifestPath}.tmp`;
  fs.mkdirSync(path.dirname(target.manifestPath), { recursive: true });
  fs.writeFileSync(tmpFile, `${JSON.stringify(body, null, 2)}\n`);
  fs.renameSync(tmpFile, target.manifestPath);
}

// Applies one target: stage, verify hashes, back up what is there, swap, write the manifest. Returns an undo function.
function applyTarget(target, plan, force) {
  const stamp = `${process.pid}-${Date.now()}`;
  const stage = path.join(target.root, `.sdd-stage-${stamp}`);
  const backup = path.join(target.root, `.sdd-backup-${stamp}`);
  const swapped = [];
  const manifestBackup = fs.existsSync(target.manifestPath) ? fs.readFileSync(target.manifestPath) : null;
  const rootExisted = fs.existsSync(target.root);
  const undo = () => {
    for (const { dest, hadBefore } of swapped.reverse()) {
      fs.rmSync(dest, { recursive: true, force: true });
      if (hadBefore) fs.renameSync(path.join(backup, path.basename(dest)), dest);
    }
    if (manifestBackup) fs.writeFileSync(target.manifestPath, manifestBackup);
    else fs.rmSync(target.manifestPath, { force: true });
    fs.rmSync(stage, { recursive: true, force: true });
    fs.rmSync(backup, { recursive: true, force: true });
    if (!rootExisted && fs.existsSync(target.root) && fs.readdirSync(target.root).length === 0) fs.rmSync(target.root, { recursive: true });
  };
  try {
    fs.mkdirSync(stage, { recursive: true });
    const todo = target.skills.filter((s) => s.action === 'create' || s.action === 'update' || (force && s.action === 'conflict'));
    for (const s of todo) {
      for (const f of s.files) {
        const rel = path.relative(s._dest, f.target);
        const to = path.join(stage, s.name, rel);
        fs.mkdirSync(path.dirname(to), { recursive: true });
        fs.copyFileSync(f.source, to);
        if (sha256(to) !== f.sha256) throw new Error(`hash mismatch while staging ${s.name}/${rel}`);
      }
    }
    if (process.env.SDD_INSTALL_FAIL_ON === target.agent) throw new Error(`simulated failure on ${target.agent}`);
    fs.mkdirSync(backup, { recursive: true });
    for (const s of todo) {
      const hadBefore = fs.existsSync(s._dest);
      if (hadBefore) fs.renameSync(s._dest, path.join(backup, s.name));
      swapped.push({ dest: s._dest, hadBefore });
      fs.renameSync(path.join(stage, s.name), s._dest);
    }
    writeManifest(target, plan);
    for (const s of target.skills) {
      const installed = hashesOf(s._dest);
      if (!sameHashes(installed, s._hashes)) throw new Error(`post-condition failed for ${s.name}`);
    }
    fs.rmSync(stage, { recursive: true, force: true });
    fs.rmSync(backup, { recursive: true, force: true });
    return undo;
  } catch (error) {
    undo();
    throw error;
  }
}

function checkSkills(plan) {
  const problems = [];
  const manifests = [];
  for (const t of plan.targets) {
    if (!t.manifest) problems.push(`${t.agent}: manifest ${t.manifestPath} is missing or unreadable`);
    else {
      manifests.push(t);
      if (!t.manifest.sourceCommit) problems.push(`${t.agent}: manifest has no sourceCommit`);
      else if (t.manifest.sourceCommit !== 'unknown' && !commitResolves(t.manifest.sourceCommit)) problems.push(`${t.agent}: sourceCommit ${t.manifest.sourceCommit} does not resolve`);
    }
    for (const s of t.skills) {
      const dest = s._dest;
      if (!fs.existsSync(dest)) {
        problems.push(`${t.agent}/${s.name}: not installed`);
        continue;
      }
      const installed = hashesOf(dest);
      for (const rel of Object.keys(s._hashes)) {
        if (!(rel in installed)) problems.push(`${t.agent}/${s.name}: ${rel} is missing`);
        else if (installed[rel] !== s._hashes[rel]) problems.push(`${t.agent}/${s.name}: ${rel} differs from the source`);
      }
      for (const rel of Object.keys(installed)) if (!(rel in s._hashes)) problems.push(`${t.agent}/${s.name}: ${rel} is stale (not in the source)`);
      const recorded = t.manifest?.skills?.[s.name]?.files;
      if (t.manifest && !recorded) problems.push(`${t.agent}/${s.name}: not recorded in the manifest`);
      else if (recorded && !sameHashes(recorded, installed)) problems.push(`${t.agent}/${s.name}: manifest hashes do not match the installed files`);
    }
  }
  if (manifests.length > 1) {
    const [first, ...rest] = manifests;
    for (const other of rest) {
      if (first.manifest.sourceCommit !== other.manifest.sourceCommit) problems.push(`${first.agent} and ${other.agent} manifests record different sourceCommit values`);
      for (const name of Object.keys(first.manifest.skills ?? {})) {
        const peer = other.manifest.skills?.[name];
        if (peer && !sameHashes(first.manifest.skills[name].files, peer.files)) problems.push(`${name}: ${first.agent} and ${other.agent} manifests record different hashes`);
      }
    }
  }
  return problems;
}

function skillsMain(args) {
  try {
    args.agent ||= 'claude';
    parseAgents(args.agent);
    if (!args.user) {
      const dir = args._[0] ? path.resolve(args._[0]) : null;
      if (!dir || !fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) throw new UsageError('Usage: node install.mjs <project-dir> --agent <agent[,agent]> [--skills a,b] [--dry-run [--json]] [--force] [--check]');
      if (dir === KIT) throw new UsageError('The target is the kit itself. Pass the project folder.');
    }
    const names = args.skills?.length ? args.skills : USER_SKILLS;
    for (const name of names) {
      if (!SKILL_NAME.test(name)) throw new UsageError(`invalid skill name: ${name}`);
      const dir = path.join(TEMPLATE, '.claude', 'skills', name);
      if (!fs.existsSync(path.join(dir, 'SKILL.md'))) throw new UsageError(`skill not found in the kit: ${name}`);
    }
    const problems = names.flatMap((name) => validateSkill(name, path.join(TEMPLATE, '.claude', 'skills', name)));
    if (problems.length) throw new UsageError(`invalid skill source:\n  - ${problems.join('\n  - ')}`);

    const head = gitHead();
    const plan = planSkills(args, names, head);

    if (args.check) {
      const found = checkSkills(plan);
      if (args.json) console.log(JSON.stringify({ ok: found.length === 0, problems: found }, null, 2));
      else if (found.length) console.error(`DRIFT:\n  - ${found.join('\n  - ')}`);
      else console.log(`OK: ${names.join(', ')} match the kit (${plan.targets.map((t) => t.agent).join(', ')}).`);
      process.exit(found.length ? 1 : 0);
    }

    const conflicts = plan.targets.flatMap((t) => t.skills.filter((s) => s.action === 'conflict').map((s) => `${t.agent}/${s.name}`));
    if (args['dry-run']) {
      if (args.json) console.log(JSON.stringify(publicPlan(plan), null, 2));
      else for (const t of plan.targets) for (const s of t.skills) console.log(`${t.agent}: ${s.name} -> ${s.action} (${t.root})`);
      return;
    }
    if (conflicts.length && !args.force) {
      console.error(`Conflict: ${conflicts.join(', ')} differ from what the kit installed (local edits or no manifest). Nothing was written. Review, or use --force to replace.`);
      process.exit(1);
    }

    const undos = [];
    try {
      for (const t of plan.targets) undos.push(applyTarget(t, plan, args.force));
    } catch (error) {
      for (const undo of undos.reverse()) undo();
      console.error(`Install failed and was rolled back: ${error.message}`);
      process.exit(1);
    }
    for (const t of plan.targets) for (const s of t.skills) console.log(`${t.agent}: ${s.name} ${s.action === 'conflict' ? 'replaced (--force)' : s.action}`);
    console.log(`Manifest(s) written with sourceCommit ${plan.sourceCommit}${plan.sourceDirty ? ' (the template has uncommitted changes)' : ''}.`);
  } catch (error) {
    if (error instanceof UsageError) {
      console.error(error.message);
      process.exit(2);
    }
    throw error;
  }
}
main();
