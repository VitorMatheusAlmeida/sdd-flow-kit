#!/usr/bin/env node
// Validates a DESIGN.md against the open format and the kit profile (reference/design-md-spec.md).
// Offline, no dependencies.
//
// Usage: node validate-design-md.mjs [DESIGN.md] [--json] [--clusters <file>]
// Exit: 0 no errors · 1 errors · 2 usage error
// Modification notice: this file contains portions adapted from files licensed under the Apache License 2.0, changed by the sdd-flow-kit (rewritten and consolidated). Source files, commits and hashes: provenance.json; license text: THIRD_PARTY_NOTICES.md of the kit.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { contrastRatio, isHex, parseColor } from './lib/color.mjs';
import { firstFamily, matchClusters, purposeLines } from './lib/clusters.mjs';
import { CANONICAL_SECTIONS, KIT_SECTIONS, isRef, leaves, parseDesignMd, resolveRef, section } from './lib/design-md.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_CLUSTERS = path.join(HERE, '../library/clusters.json');

const TOP_LEVEL = ['version', 'name', 'description', 'status', 'omitted', 'colors', 'typography', 'rounded', 'spacing', 'motion', 'components'];
const COMPONENT_PROPS = ['backgroundColor', 'textColor', 'borderColor', 'borderWidth', 'iconColor', 'outlineColor', 'rounded', 'padding', 'gap', 'height', 'width', 'size', 'typography', 'shadow', 'opacity', 'motion'];
const TYPE_PROPS = ['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'fontFeature', 'fontVariation'];
const MOTION_PROPS = ['duration', 'timingFunction', 'delay'];
const MODES = ['persuade', 'operate', 'read', 'experience'];
const DENSITIES = ['compact', 'regular', 'airy'];
const AXES = ['layout', 'density', 'personality', 'motion', 'interaction'];
const BUSINESS = ['software', 'game', 'hardware', 'physical-product', 'service', 'place', 'publication'];
const LICENSES = ['OFL-1.1', 'OFL-1.1-RFN', 'OFL-1.1-no-RFN', 'Apache-2.0', 'UFL-1.0', 'MIT', 'CC0-1.0'];
const SYSTEM_FAMILIES = ['system-ui', '-apple-system', 'blinkmacsystemfont', 'ui-sans-serif', 'ui-serif', 'ui-monospace', 'ui-rounded', 'sans-serif', 'serif', 'monospace', 'cursive', 'fantasy', 'segoe ui', 'helvetica neue', 'helvetica', 'arial', 'georgia', 'times new roman', 'menlo', 'consolas', 'courier new', 'sf pro text', 'sf pro display', 'system'];
const COLOR_PROPS = ['backgroundColor', 'textColor', 'borderColor', 'iconColor', 'outlineColor'];

const DIMENSION = /^-?\d+(?:\.\d+)?(?:px|rem|em|%)$|^0$/;
const DURATION = /^\d+(?:\.\d+)?(?:ms|s)$/;
const EASING = /^(?:linear|ease|ease-in|ease-out|ease-in-out|step-start|step-end|cubic-bezier\(\s*-?[\d.]+\s*,\s*-?[\d.]+\s*,\s*-?[\d.]+\s*,\s*-?[\d.]+\s*\)|steps\(\s*\d+\s*(?:,\s*[a-z-]+)?\s*\)|linear\([^)]*\))$/;

const GUIDE = {
  'broken-ref': ['consumers resolve the reference to nothing and fall back to defaults', 'point the reference to an existing token'],
  'contrast-ratio': ['text is unreadable for low-vision users (WCAG 2.2 1.4.3, AA)', 'adjust the pair until it reaches 4.5:1'],
  'missing-primary': ['agents invent a primary color', 'declare colors.primary'],
  'missing-typography': ['agents invent the type system', 'declare at least one typography token'],
  'missing-sections': ['agents fill the gap with defaults', 'write the section or list it under omitted with a reason'],
  'section-order': ['consumers and reviewers read sections by position', 'reorder to the canonical order, kit sections last'],
  'duplicate-key': ['one value silently overrides the other', 'keep one definition'],
  'duplicate-section': ['readers take the first section and miss the second', 'merge the sections'],
  'orphaned-tokens': ['dead tokens drift and mislead', 'use the token in a component or remove it'],
  'token-like-ignored': ['the value lives in prose, so tools never read it', 'move it into the YAML'],
  'unknown-key': ['consumers ignore the key', 'rename it to a known key or move it to prose'],
  types: ['consumers cannot read the value', 'use the expected type'],
  'yaml-subset': ['the kit parser cannot read the file reliably', 'rewrite with plain maps, scalars and lists'],
  'remote-url': ['the project depends on the network at use time (FR-003)', 'vendor the asset and reference a local path'],
  'font-license': ['the font may not be redistributable or loads from a CDN (FR-012)', 'pick a self-hostable family and list license and local files'],
  'direction-block': ['the decision cannot be audited or reproduced, and convergence returns (FR-017)', 'fill every Direction field'],
  'cluster-without-reason': ['the choice falls into a known generated pattern without a reason (FR-017)', 'add a purpose line tied to the brief or change the direction'],
  'mode-boldness': ['boldness fights the surface mode', 'lower the level or add a purpose line for `mode-boldness`'],
};

function finding(list, rule, severity, line, evidence) {
  const [impact, fix] = GUIDE[rule];
  list.push({ rule, severity, line: line ?? 1, evidence, impact, minimumFix: fix });
}

function lineOf(text, needle) {
  const i = text.split(/\r?\n/).findIndex((l) => l.includes(needle));
  return i === -1 ? 1 : i + 1;
}

function editDistance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j += 1) d[0][j] = j;
  for (let i = 1; i <= a.length; i += 1)
    for (let j = 1; j <= b.length; j += 1) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

function suggest(key, known) {
  const best = known.map((k) => [k, editDistance(key.toLowerCase(), k.toLowerCase())]).sort((x, y) => x[1] - y[1])[0];
  return best && best[1] <= 2 ? ` (did you mean "${best[0]}"?)` : '';
}

function checkUnknown(out, text, obj, known, where) {
  for (const key of Object.keys(obj ?? {})) if (!known.includes(key)) finding(out, 'unknown-key', 'warning', lineOf(text, `${key}:`), `${where}${key}${suggest(key, known)}`);
}

function checkTypes(out, text, data) {
  if (data.status !== undefined && !['draft', 'normative'].includes(data.status)) finding(out, 'types', 'error', lineOf(text, 'status:'), `status must be draft or normative, got "${data.status}"`);
  for (const [name, value] of Object.entries(data.colors ?? {})) {
    const v = resolveRef(data, value);
    if (isRef(value) && v === undefined) continue;
    if (!isHex(v)) finding(out, 'types', 'error', lineOf(text, `${name}:`), `colors.${name} must be a hex color, got "${value}"`);
  }
  for (const group of ['rounded', 'spacing']) {
    for (const [name, value] of Object.entries(data[group] ?? {})) {
      const v = resolveRef(data, value);
      if (v !== undefined && !(v === 0 || DIMENSION.test(String(v)) || (group === 'rounded' && v === 'full'))) finding(out, 'types', 'error', lineOf(text, `${name}:`), `${group}.${name} must be a dimension, got "${value}"`);
    }
  }
  for (const [name, t] of Object.entries(data.typography ?? {})) {
    if (!t || typeof t !== 'object') {
      finding(out, 'types', 'error', lineOf(text, `${name}:`), `typography.${name} must be a map`);
      continue;
    }
    checkUnknown(out, text, t, TYPE_PROPS, `typography.${name}.`);
    if (typeof resolveRef(data, t.fontFamily) !== 'string') finding(out, 'types', 'error', lineOf(text, `${name}:`), `typography.${name}.fontFamily is required`);
    if (t.fontSize !== undefined && !DIMENSION.test(String(resolveRef(data, t.fontSize)))) finding(out, 'types', 'error', lineOf(text, `${name}:`), `typography.${name}.fontSize must be a dimension`);
    if (t.fontWeight !== undefined && !(Number(t.fontWeight) >= 1 && Number(t.fontWeight) <= 1000)) finding(out, 'types', 'error', lineOf(text, `${name}:`), `typography.${name}.fontWeight must be 1–1000`);
    if (t.lineHeight !== undefined && typeof t.lineHeight !== 'number' && !DIMENSION.test(String(t.lineHeight))) finding(out, 'types', 'error', lineOf(text, `${name}:`), `typography.${name}.lineHeight must be a number or a dimension`);
    if (t.letterSpacing !== undefined && !DIMENSION.test(String(t.letterSpacing))) finding(out, 'types', 'error', lineOf(text, `${name}:`), `typography.${name}.letterSpacing must be a dimension`);
  }
  for (const [name, m] of Object.entries(data.motion ?? {})) {
    if (!m || typeof m !== 'object') continue;
    checkUnknown(out, text, m, MOTION_PROPS, `motion.${name}.`);
    if (m.duration !== undefined && !DURATION.test(String(m.duration))) finding(out, 'types', 'error', lineOf(text, `${name}:`), `motion.${name}.duration must be ms or s`);
    if (m.timingFunction !== undefined && !EASING.test(String(m.timingFunction).trim())) finding(out, 'types', 'error', lineOf(text, `${name}:`), `motion.${name}.timingFunction is not a CSS easing`);
  }
  for (const [name, c] of Object.entries(data.components ?? {})) {
    if (!c || typeof c !== 'object') continue;
    checkUnknown(out, text, c, COMPONENT_PROPS, `components.${name}.`);
    for (const prop of COLOR_PROPS) {
      if (c[prop] === undefined) continue;
      const v = resolveRef(data, c[prop]);
      if (v !== undefined && !parseColor(v)) finding(out, 'types', 'error', lineOf(text, `${name}:`), `components.${name}.${prop} must resolve to a color, got "${c[prop]}"`);
    }
  }
  if (data.omitted !== undefined && data.omitted !== null) {
    const list = Array.isArray(data.omitted) ? data.omitted : [];
    if (!Array.isArray(data.omitted) || list.some((o) => !o || typeof o.section !== 'string' || typeof o.reason !== 'string' || o.reason.length < 10))
      finding(out, 'types', 'error', lineOf(text, 'omitted:'), 'omitted must list { section, reason } with a real reason');
  }
}

function checkSections(out, doc, data) {
  const omitted = new Set((Array.isArray(data.omitted) ? data.omitted : []).map((o) => o?.section));
  const titles = doc.sections.map((s) => s.title);
  for (const title of CANONICAL_SECTIONS) if (!titles.includes(title) && !omitted.has(title)) finding(out, 'missing-sections', 'warning', 1, `section "${title}" is missing`);
  const order = [...CANONICAL_SECTIONS, ...KIT_SECTIONS];
  let last = -1;
  for (const s of doc.sections) {
    const i = order.indexOf(s.title);
    if (i === -1) continue;
    if (i < last) finding(out, 'section-order', 'error', s.line, `"${s.title}" comes after "${order[last]}"`);
    last = Math.max(last, i);
  }
}

function checkRefsAndUrls(out, text, data) {
  for (const [p, v] of leaves(data)) {
    if (isRef(v) && resolveRef(data, v) === undefined) finding(out, 'broken-ref', 'error', lineOf(text, v), `${p} → ${v}`);
    if (typeof v === 'string' && (/https?:\/\//i.test(v) || /^\/\//.test(v.trim()) || /url\(\s*["']?(https?:)?\/\//i.test(v))) finding(out, 'remote-url', 'error', lineOf(text, v), `${p} = ${v}`);
  }
}

function checkOrphans(out, text, data, body) {
  const used = new Set();
  for (const [, v] of leaves(data)) if (isRef(v)) used.add(v.slice(1, -1));
  for (const m of body.matchAll(/\{([a-z][\w-]*\.[\w.-]+)\}/gi)) used.add(m[1]);
  for (const group of ['colors', 'rounded', 'spacing', 'typography', 'motion']) {
    for (const name of Object.keys(data[group] ?? {})) {
      const id = `${group}.${name}`;
      if (![...used].some((u) => u === id || u.startsWith(`${id}.`))) finding(out, 'orphaned-tokens', 'warning', lineOf(text, `${name}:`), `${id} is never referenced`);
    }
  }
}

function checkTokenLikeProse(out, doc) {
  for (const s of doc.sections) {
    let fence = false;
    for (const { raw, line } of s.lines) {
      if (/^\s*(```|~~~)/.test(raw)) fence = !fence;
      else if (!fence && /^\s*[-*]?\s*`?[a-z][\w-]*`?\s*:\s*`?(#[0-9a-f]{3,8}|-?\d+(\.\d+)?(px|rem|ms))`?\s*$/i.test(raw)) finding(out, 'token-like-ignored', 'warning', line, raw.trim());
    }
  }
}

function checkContrast(out, text, data) {
  for (const [name, c] of Object.entries(data.components ?? {})) {
    const fg = resolveRef(data, c?.textColor);
    const bg = resolveRef(data, c?.backgroundColor);
    if (!parseColor(fg) || !parseColor(bg)) continue;
    const ratio = contrastRatio(fg, bg);
    if (ratio < 4.5) finding(out, 'contrast-ratio', 'error', lineOf(text, `${name}:`), `components.${name}: ${fg} on ${bg} = ${ratio}:1`);
  }
  const colors = data.colors ?? {};
  for (const name of Object.keys(colors)) {
    if (!name.startsWith('on-')) continue;
    const base = name.slice(3);
    const fg = resolveRef(data, colors[name]);
    const bg = resolveRef(data, colors[base]);
    if (!parseColor(fg) || !parseColor(bg)) continue;
    const ratio = contrastRatio(fg, bg);
    if (ratio < 4.5) finding(out, 'contrast-ratio', 'error', lineOf(text, `${name}:`), `colors.${name} on colors.${base}: ${fg} on ${bg} = ${ratio}:1`);
  }
}

function checkFonts(out, text, doc, data) {
  const severity = data.status === 'normative' ? 'error' : 'warning';
  const families = new Set();
  for (const t of Object.values(data.typography ?? {})) {
    const fam = firstFamily(resolveRef(data, t?.fontFamily));
    if (fam && !SYSTEM_FAMILIES.includes(fam.toLowerCase())) families.add(fam);
  }
  const typo = section(doc, 'Typography');
  const lines = typo ? typo.lines.map((l) => l.raw) : [];
  for (const fam of families) {
    const row = lines.find((l) => l.toLowerCase().includes(fam.toLowerCase()) && /license:/i.test(l));
    const license = row?.match(/license:\s*`?([A-Za-z0-9.-]+)`?/i)?.[1];
    const files = row?.match(/files:\s*`?([^\s`]+)`?/i)?.[1];
    if (!row || !license || !files) finding(out, 'font-license', severity, typo?.line ?? lineOf(text, fam), `"${fam}" has no "license: <SPDX> — files: <local path>" line in Typography`);
    else if (!LICENSES.includes(license)) finding(out, 'font-license', severity, typo.line, `"${fam}" license ${license} is not self-hostable (${LICENSES.join(', ')})`);
    else if (/^(https?:)?\/\//i.test(files)) finding(out, 'font-license', 'error', typo.line, `"${fam}" files point to the network: ${files}`);
  }
}

function checkDirection(out, doc, data, purposes) {
  const dir = doc.direction;
  const sec = section(doc, 'Direction');
  const line = sec?.line ?? 1;
  if (data.status === 'normative') {
    const missing = [];
    if (!dir) missing.push('Direction section with a ```yaml block');
    else {
      if (!MODES.includes(dir.mode)) missing.push(`mode (${MODES.join(' | ')})`);
      if (!(Number.isInteger(dir.boldness) && dir.boldness >= 1 && dir.boldness <= 5)) missing.push('boldness (1–5)');
      if (!DENSITIES.includes(dir.density)) missing.push(`density (${DENSITIES.join(' | ')})`);
      if (dir.businessType !== undefined && dir.businessType !== null && !BUSINESS.includes(dir.businessType)) missing.push(`businessType (${BUSINESS.join(' | ')})`);
      if (typeof dir.reference !== 'string' || dir.reference.trim().length < 3 || /https?:\/\//.test(dir.reference)) missing.push('reference (a concrete thing from the product world, not a site)');
      if (dir.seed === undefined || dir.seed === null || dir.seed === '') missing.push('seed');
      if (!AXES.includes(dir.divergenceAxis)) missing.push(`divergenceAxis (${AXES.join(' | ')})`);
      if (!Array.isArray(dir.rejectedDefaults) || dir.rejectedDefaults.length === 0) missing.push('rejectedDefaults (at least one)');
      const alts = dir.alternativesConsidered;
      if (!Array.isArray(alts) || alts.length === 0 || alts.some((a) => !a?.id || !AXES.includes(a.axis) || typeof a.reason !== 'string' || a.reason.length < 10))
        missing.push('alternativesConsidered (at least one { id, axis, reason })');
    }
    if (missing.length) finding(out, 'direction-block', 'error', line, `missing or invalid: ${missing.join('; ')}`);
  }
  if (dir && ['operate', 'read'].includes(dir.mode) && Number(dir.boldness) > 3 && !purposes.has('mode-boldness'))
    finding(out, 'mode-boldness', 'warning', line, `mode ${dir.mode} with boldness ${dir.boldness}`);
}

/** Validates DESIGN.md text. Returns findings [{ rule, severity, line, evidence, impact, minimumFix }]. */
export function validateDesignMd(text, { clusters = null } = {}) {
  const out = [];
  const doc = parseDesignMd(text);
  for (const e of doc.errors) finding(out, e.rule, 'error', e.line, e.message);
  const data = doc.data;
  if (!doc.hasFrontmatter) finding(out, 'types', 'error', 1, 'the file has no YAML frontmatter');
  checkUnknown(out, text, data, TOP_LEVEL, '');
  if (!data.colors?.primary) finding(out, 'missing-primary', 'error', lineOf(text, 'colors:'), 'colors.primary is not defined');
  if (!data.typography || Object.keys(data.typography).length === 0) finding(out, 'missing-typography', 'error', lineOf(text, 'typography:'), 'no typography token');
  checkTypes(out, text, data);
  checkSections(out, doc, data);
  checkRefsAndUrls(out, text, data);
  checkOrphans(out, text, data, doc.sections.map((s) => s.body).join('\n'));
  checkTokenLikeProse(out, doc);
  checkContrast(out, text, data);
  checkFonts(out, text, doc, data);
  const purposes = purposeLines(doc);
  checkDirection(out, doc, data, purposes);
  if (clusters) {
    for (const hit of matchClusters(data, clusters)) {
      if (purposes.has(`cluster:${hit.cluster}`)) continue;
      finding(out, 'cluster-without-reason', data.status === 'normative' ? 'error' : 'warning', lineOf(text, 'colors:'), `cluster:${hit.cluster} (${hit.matched.join(', ')}; ${hit.matched.length}/${hit.minTraits} traits)`);
    }
  }
  return out;
}

export function loadClusters(file = DEFAULT_CLUSTERS) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

export function formatFinding(f, file) {
  return `${file}:${f.line} | ${f.rule} | ${f.severity}: ${f.evidence} | ${f.impact} | ${f.minimumFix} | node validate-design-md.mjs ${file}`;
}

function main(argv) {
  const args = argv.slice(2);
  const json = args.includes('--json');
  const ci = args.indexOf('--clusters');
  const clustersValue = ci === -1 || args[ci + 1]?.startsWith('--') ? undefined : args[ci + 1];
  const clustersFile = clustersValue ?? DEFAULT_CLUSTERS;
  const file = args.filter((a, i) => !a.startsWith('--') && (clustersValue === undefined || i !== ci + 1))[0] ?? 'DESIGN.md';
  if (!fs.existsSync(file)) {
    console.error(`DESIGN.md not found: ${file}\nUsage: node validate-design-md.mjs [DESIGN.md] [--json] [--clusters <file>]`);
    return 2;
  }
  const findings = validateDesignMd(fs.readFileSync(file, 'utf8'), { clusters: fs.existsSync(clustersFile) ? loadClusters(clustersFile) : null });
  if (json) console.log(JSON.stringify(findings, null, 2));
  else if (findings.length === 0) console.log(`${file}: valid`);
  else for (const f of findings) console.log(formatFinding(f, file));
  return findings.some((f) => f.severity === 'error') ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv);
