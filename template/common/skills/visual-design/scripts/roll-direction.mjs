#!/usr/bin/env node
// Seeded direction sampler. Same seed + same brief → same output. Offline, no dependencies.
//
// Usage: node roll-direction.mjs --mode <persuade|operate|read|experience> --boldness <1-5>
//          [--density <compact|regular|airy>] [--business <type>] [--seed <n>] [--count 3]
//          [--history .specify/memory/design-history.json] [--catalog <skill>/library/catalog.json]
// Output: JSON on stdout. Never writes the history; the skill appends the entry after the person decides.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { deltaE, prng, sampleInBand } from './lib/color.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_CATALOG = path.join(HERE, '../library/catalog.json');
const MODES = ['persuade', 'operate', 'read', 'experience'];
const AXES = ['layout', 'density', 'personality', 'motion', 'interaction'];
const MIN_PRIMARY_DISTANCE = 0.08;

/** FNV-1a 32-bit hash of a string. */
function hash(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

export function loadCatalog(file = DEFAULT_CATALOG) {
  const catalog = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!catalog.typePairs && catalog.typePairsFile) {
    const pairs = JSON.parse(fs.readFileSync(path.resolve(path.dirname(file), catalog.typePairsFile), 'utf8'));
    catalog.typePairs = pairs.pairs ?? pairs;
  }
  catalog.dir = path.dirname(file);
  return catalog;
}

export function lastApproved(historyFile) {
  if (!historyFile || !fs.existsSync(historyFile)) return null;
  const entries = JSON.parse(fs.readFileSync(historyFile, 'utf8'));
  return [...entries].reverse().find((e) => e.status === 'approved') ?? null;
}

function shuffle(list, rand) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function pool(catalog, brief, excluded, count) {
  const byMode = (a) => a.modes.includes(brief.mode);
  const byBusiness = (a) => !brief.business || !a.businessTypes?.length || a.businessTypes.includes(brief.business);
  const near = (a, d) => Math.abs(a.boldness - brief.boldness) <= d;
  const steps = [
    (a) => byMode(a) && near(a, 1) && byBusiness(a),
    (a) => byMode(a) && near(a, 1),
    (a) => byMode(a) && near(a, 2),
    (a) => near(a, 1),
    () => true,
  ];
  // Each archetype gets the first (strictest) step it satisfies; steps keep relaxing until
  // there are enough distinct archetypes for every candidate, so candidates can diverge.
  const ranked = new Map();
  let relaxed = false;
  for (const [i, test] of steps.entries()) {
    for (const a of catalog.archetypes) if (a.id !== excluded && !ranked.has(a.id) && test(a)) ranked.set(a.id, { archetype: a, step: i });
    if (ranked.size >= count) break;
    if (ranked.size > 0) relaxed = true;
  }
  if (ranked.size === 0) for (const a of catalog.archetypes) ranked.set(a.id, { archetype: a, step: steps.length });
  const entries = [...ranked.values()];
  return { entries, relaxed: relaxed || entries.some((e) => e.step > 0) };
}

// Prefers an axis no earlier candidate was presented on, so the alternatives read as different answers.
function divergence(a, b, named) {
  const differs = AXES.filter((axis) => (a.tags?.[axis] ?? null) !== (b.tags?.[axis] ?? null));
  const axis = differs.find((x) => !named.has(x)) ?? differs[0] ?? null;
  if (axis) named.add(axis);
  return axis;
}

/** Archetype folders that ship the files of a family, relative to the catalog; empty when the kit has none. */
function bundledFonts(catalogDir, family) {
  const examples = path.join(catalogDir, 'examples');
  const slug = String(family ?? '').toLowerCase().replace(/\s+/g, '-');
  if (!slug || !fs.existsSync(examples)) return null;
  const found = fs.readdirSync(examples).find((id) => fs.existsSync(path.join(examples, id, 'fonts', slug)));
  return found ? `examples/${found}/fonts/${slug}/` : null;
}

// Classification match weighs double: a 'serif' archetype must get a serif pair before a
// sans pair that merely shares a mood.
function fitScore(pair, wanted) {
  if (wanted.length === 0) return 1;
  const byClass = pair.classification && wanted.includes(pair.classification) ? 2 : 0;
  return byClass + (pair.tags ?? []).filter((t) => t !== pair.classification && wanted.includes(t)).length;
}

function typePairsFor(catalog, archetype, rand, excluded, taken) {
  const wanted = archetype.typeTags ?? [];
  const usable = (catalog.typePairs ?? []).filter((p) => p.selfHostable !== false && p.id !== excluded && !taken.has(p.id));
  const scored = shuffle(usable, rand).map((p) => ({ p, score: fitScore(p, wanted) }));
  return scored.sort((a, b) => b.score - a.score).map(({ p }) => p);
}

function primaryFor(archetype, rand, others) {
  const bands = archetype.palette?.hueBands ?? [[0, 360]];
  let pick = null;
  for (let attempt = 0; attempt < 24; attempt += 1) {
    const band = bands[Math.floor(rand() * bands.length)];
    const color = sampleInBand(band, Math.floor(rand() * 2 ** 31), archetype.palette?.lightChroma ?? undefined);
    pick = { band, color };
    if (others.every((o) => deltaE(o, color.hex) >= MIN_PRIMARY_DISTANCE)) break;
  }
  return pick;
}

/** Rolls candidates for a brief. brief = { mode, boldness, density?, business? }. */
export function rollDirection(catalog, brief, { seed, count = 3, history = null } = {}) {
  if (!MODES.includes(brief.mode)) throw new Error(`--mode must be one of ${MODES.join(', ')}`);
  if (!(brief.boldness >= 1 && brief.boldness <= 5)) throw new Error('--boldness must be 1–5');
  const last = history;
  const rand = prng(hash(`${seed}|${brief.mode}|${brief.boldness}|${brief.density ?? ''}|${brief.business ?? ''}`));
  const { entries, relaxed } = pool(catalog, brief, last?.archetype, count);
  const ordered = shuffle(entries, rand)
    .sort((a, b) => a.step - b.step || Math.abs(a.archetype.boldness - brief.boldness) - Math.abs(b.archetype.boldness - brief.boldness))
    .map((e) => e.archetype);
  const candidates = [];
  const namedAxes = new Set();
  const takenPairs = new Set();
  const primaries = [];
  for (let i = 0; i < count; i += 1) {
    const archetype = ordered[i % ordered.length];
    const pairs = typePairsFor(catalog, archetype, rand, last?.typePair, takenPairs);
    const typePair = pairs[0] ?? null;
    if (typePair) takenPairs.add(typePair.id);
    const { band, color } = primaryFor(archetype, rand, primaries);
    primaries.push(color.hex);
    const reused = i >= ordered.length;
    candidates.push({
      rank: i === 0 ? 'committed' : i === 1 ? 'strongest-alternative' : 'alternative',
      archetype: archetype.id,
      divergenceAxis: i === 0 ? null : reused ? 'personality' : divergence(ordered[0], archetype, namedAxes) ?? 'personality',
      boldness: archetype.boldness,
      density: brief.density ?? archetype.density,
      palette: { strategy: archetype.palette?.strategy ?? 'restrained', hueBand: band, primaryCandidate: { hex: color.hex, oklch: color.oklch } },
      typePair: typePair && { id: typePair.id, display: typePair.display, text: typePair.text, fontFiles: { display: bundledFonts(catalog.dir, typePair.display), text: bundledFonts(catalog.dir, typePair.text) } },
      typePairAlternates: pairs.slice(1, 4).map((p) => p.id),
    });
  }
  return {
    seed,
    brief,
    relaxed,
    excluded: last ? { archetype: last.archetype ?? null, typePair: last.typePair ?? null } : null,
    candidates,
    theUsual: catalog.theUsual?.[brief.mode] ?? null,
  };
}

function arg(args, name, fallback) {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? fallback : args[i + 1];
}

function main(argv) {
  const args = argv.slice(2);
  if (!args.includes('--mode') || !args.includes('--boldness')) {
    console.error('Usage: node roll-direction.mjs --mode <mode> --boldness <1-5> [--density <d>] [--business <type>] [--seed <n>] [--count 3] [--history <file>] [--catalog <file>]');
    return 2;
  }
  const seedArg = arg(args, 'seed', null);
  const seed = seedArg === null ? Math.floor(Math.random() * 1e9) : Number(seedArg);
  const brief = { mode: arg(args, 'mode'), boldness: Number(arg(args, 'boldness')), density: arg(args, 'density', undefined), business: arg(args, 'business', undefined) };
  try {
    const catalog = loadCatalog(arg(args, 'catalog', DEFAULT_CATALOG));
    const history = lastApproved(arg(args, 'history', '.specify/memory/design-history.json'));
    console.log(JSON.stringify(rollDirection(catalog, brief, { seed, count: Number(arg(args, 'count', 3)), history }), null, 2));
    return 0;
  } catch (e) {
    console.error(e.message);
    return 2;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv);
