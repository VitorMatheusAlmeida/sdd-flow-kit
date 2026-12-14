#!/usr/bin/env node
// Maintainer check of the content adapted from third parties (kit repository only; not installed).
//
//   node scripts/check-provenance.mjs            offline: records complete, Apache notices present, every
//                                                source and shipped font in THIRD_PARTY_NOTICES.md, clusters
//                                                and records past reviewBy reported
//   node scripts/check-provenance.mjs --online   also fetches each source file at the head of its repository
//                                                (through the `gh` CLI) and lists the kit files to review
//
// Exit: 0 clean (warnings allowed), 1 errors, 2 usage.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const skill = path.join(root, 'template/common/skills/visual-design');
const FIELDS = ['file', 'source', 'sourceCommit', 'sourceHash', 'license', 'transformation', 'verifiedAt', 'reviewBy'];
const TRANSFORMATIONS = ['keep', 'correct', 'consolidate'];

const repoOf = (record) => record.source.split(':')[0];
const pathOf = (record) => record.source.slice(record.source.indexOf(':') + 1);

/** Offline checks. Inputs are injectable so tests can feed broken records. */
export function checkProvenance({ records, skillDir = skill, notices, today = new Date().toISOString().slice(0, 10) }) {
  const errors = [];
  const warnings = [];
  for (const [i, r] of records.entries()) {
    const where = `record ${i} (${r.file ?? '?'})`;
    for (const field of FIELDS) if (!r[field]) errors.push(`${where}: missing ${field}`);
    if (r.sourceCommit && !/^[0-9a-f]{40}$/.test(r.sourceCommit)) errors.push(`${where}: sourceCommit is not a full commit hash`);
    if (r.sourceHash && !/^[0-9a-f]{64}$/.test(r.sourceHash)) errors.push(`${where}: sourceHash is not a SHA-256`);
    if (r.transformation && !TRANSFORMATIONS.includes(r.transformation)) errors.push(`${where}: transformation must be ${TRANSFORMATIONS.join(' | ')}`);
    const file = r.file && path.join(skillDir, r.file);
    if (file && !fs.existsSync(file)) {
      errors.push(`${where}: file not found`);
      continue;
    }
    if (r.license === 'Apache-2.0') {
      if (r.modificationNotice !== true) errors.push(`${where}: Apache-2.0 source requires modificationNotice`);
      const text = file ? fs.readFileSync(file, 'utf8') : '';
      if (!/Modification notice/i.test(text) || !/provenance\.json/.test(text)) errors.push(`${where}: no modification notice pointing to provenance.json in the file`);
    }
    if (r.reviewBy && r.reviewBy < today) warnings.push(`${where}: past reviewBy ${r.reviewBy}`);
  }
  for (const repo of new Set(records.map(repoOf))) if (!notices.includes(repo)) errors.push(`THIRD_PARTY_NOTICES.md does not list ${repo}`);

  const examples = path.join(skillDir, 'library/examples');
  if (fs.existsSync(examples)) {
    for (const id of fs.readdirSync(examples)) {
      const fonts = path.join(examples, id, 'fonts');
      if (!fs.existsSync(fonts)) continue;
      for (const family of fs.readdirSync(fonts)) {
        if (!fs.existsSync(path.join(fonts, family, 'OFL.txt'))) errors.push(`${id}/fonts/${family}: missing OFL.txt`);
      }
    }
  }
  const clustersFile = path.join(skillDir, 'library/clusters.json');
  if (fs.existsSync(clustersFile)) {
    const { reviewBy } = JSON.parse(fs.readFileSync(clustersFile, 'utf8'));
    if (reviewBy && reviewBy < today) warnings.push(`library/clusters.json: cluster data past reviewBy ${reviewBy}; observe again and update both copies`);
  }
  return { errors, warnings };
}

function onlineDiff(records) {
  const heads = new Map();
  const review = new Set();
  for (const r of records) {
    const repo = repoOf(r);
    if (!heads.has(repo)) heads.set(repo, execFileSync('gh', ['api', `repos/${repo}/commits/HEAD`, '--jq', '.sha'], { encoding: 'utf8' }).trim());
    const head = heads.get(repo);
    if (head === r.sourceCommit) continue;
    let body;
    try {
      body = execFileSync('gh', ['api', '-H', 'Accept: application/vnd.github.raw', `repos/${repo}/contents/${pathOf(r)}?ref=${head}`], { maxBuffer: 64 * 1024 * 1024 });
    } catch {
      review.add(`${r.file} ← ${r.source} (source file moved or removed at ${head.slice(0, 7)})`);
      continue;
    }
    if (createHash('sha256').update(body).digest('hex') !== r.sourceHash) review.add(`${r.file} ← ${r.source} (changed at ${head.slice(0, 7)})`);
  }
  return [...review];
}

function main(argv) {
  const args = argv.slice(2);
  if (args.some((a) => !['--online'].includes(a))) {
    console.error('Usage: node scripts/check-provenance.mjs [--online]');
    return 2;
  }
  const records = JSON.parse(fs.readFileSync(path.join(skill, 'provenance.json'), 'utf8'));
  const notices = fs.readFileSync(path.join(root, 'THIRD_PARTY_NOTICES.md'), 'utf8');
  const { errors, warnings } = checkProvenance({ records, notices });
  for (const w of warnings) console.log(`warning: ${w}`);
  for (const e of errors) console.log(`error: ${e}`);
  if (args.includes('--online')) {
    const review = onlineDiff(records);
    console.log(review.length ? `Files to review:\n${review.map((x) => `- ${x}`).join('\n')}` : 'Every source is unchanged at its head.');
  }
  console.log(`${records.length} records · ${errors.length} errors · ${warnings.length} warnings`);
  return errors.length ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) process.exitCode = main(process.argv);
