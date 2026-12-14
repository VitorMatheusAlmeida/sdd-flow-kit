import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { files } from './helpers/skills.mjs';
import { contrastRatio, deltaE, hexToOklch, sampleInBand } from '../template/common/skills/visual-design/scripts/lib/color.mjs';
import { loadClusters, validateDesignMd } from '../template/common/skills/visual-design/scripts/validate-design-md.mjs';
import { loadCatalog, rollDirection } from '../template/common/skills/visual-design/scripts/roll-direction.mjs';
import { renderSpecimen } from '../template/common/skills/visual-design/scripts/render-specimen.mjs';
import { extractTokens } from '../template/common/skills/visual-design/scripts/extract-tokens.mjs';

const root = path.resolve(import.meta.dirname, '..');
const skill = path.join(root, 'template/common/skills/visual-design');
const fixtures = path.join(root, 'tests/fixtures/visual-design');
const validator = path.join(skill, 'scripts/validate-design-md.mjs');
const clusters = loadClusters();

async function mdFiles(dir) {
  return (await readdir(dir)).filter((f) => f.endsWith('.md') && f !== 'README.md').map((f) => path.join(dir, f));
}

test('valid DESIGN.md fixtures produce no finding at all', async () => {
  for (const file of await mdFiles(path.join(fixtures, 'design-md/valid'))) {
    const started = performance.now();
    const found = validateDesignMd(await readFile(file, 'utf8'), { clusters });
    assert.ok(performance.now() - started < 1000, `${path.basename(file)} took more than 1 s`);
    assert.deepEqual(found.map((f) => f.rule), [], `${path.basename(file)}: ${found.map((f) => f.evidence).join(' / ')}`);
  }
});

test('each invalid DESIGN.md fixture fails with exactly the rule in its file name', async () => {
  const seen = [];
  for (const file of await mdFiles(path.join(fixtures, 'design-md/invalid'))) {
    const rule = path.basename(file, '.md');
    const rules = [...new Set(validateDesignMd(await readFile(file, 'utf8'), { clusters }).map((f) => f.rule))];
    assert.deepEqual(rules, [rule], `${rule}.md`);
    seen.push(rule);
  }
  for (const rule of ['broken-ref', 'contrast-ratio', 'missing-primary', 'missing-typography', 'missing-sections', 'section-order', 'duplicate-key', 'duplicate-section', 'orphaned-tokens', 'token-like-ignored', 'unknown-key', 'types', 'yaml-subset', 'remote-url', 'font-license', 'direction-block', 'cluster-without-reason', 'mode-boldness'])
    assert.ok(seen.includes(rule), `no invalid fixture for ${rule}`);
});

test('validator CLI exit codes: 0 valid, 1 errors, 2 usage', () => {
  const run = (...args) => spawnSync(process.execPath, [validator, ...args], { encoding: 'utf8' }).status;
  assert.equal(run(path.join(fixtures, 'design-md/valid/minimal-normative.md')), 0);
  assert.equal(run(path.join(fixtures, 'design-md/invalid/contrast-ratio.md')), 1);
  assert.equal(run(path.join(fixtures, 'design-md/invalid/orphaned-tokens.md')), 0, 'warnings alone do not fail');
  assert.equal(run(path.join(fixtures, 'missing.md')), 2);
});

test('color math matches WCAG 2.2 and OKLab references', () => {
  assert.equal(contrastRatio('#777777', '#ffffff'), 4.48);
  assert.equal(contrastRatio('#000000', '#ffffff'), 21);
  const o = hexToOklch('#ffffff');
  assert.ok(Math.abs(o.l - 1) < 1e-3 && o.c < 1e-3);
  assert.ok(deltaE('#ff0000', '#ff0000') === 0);
  const a = sampleInBand([150, 170], 7);
  assert.deepEqual(sampleInBand([150, 170], 7), a);
  assert.ok(a.h >= 145 && a.h <= 175, `hue ${a.h}`);
});

test('nothing in the visual identity layer can reach the network', async () => {
  const code = [
    ...(await files(path.join(skill, 'scripts'))),
    ...(await files(path.join(root, 'template/common/skills/flow-walkthrough/scripts/lib'))).filter((f) => /design-/.test(path.basename(f))),
  ].filter((f) => /\.(mjs|js)$/.test(f));
  for (const file of code) {
    const text = await readFile(file, 'utf8');
    assert.doesNotMatch(text, /from\s+['"]node:(https?|net|dns|tls)['"]|require\(['"](https?|net)['"]\)|\bfetch\(/, path.relative(root, file));
  }
  for (const file of await files(skill)) {
    // License texts carry the copyright notice with its URLs verbatim, as the OFL requires; nothing loads them.
    if (/\.(woff2?|ttf|otf)$/.test(file) || ['provenance.json', 'OFL.txt'].includes(path.basename(file))) continue;
    assert.doesNotMatch(await readFile(file, 'utf8'), /https?:\/\//, `remote URL in ${path.relative(root, file)}`);
  }
});

const fixtureCatalog = path.join(fixtures, 'catalog/catalog.json');

async function briefs() {
  const dir = path.join(fixtures, 'briefs');
  return Promise.all((await readdir(dir)).filter((f) => f.endsWith('.json')).map(async (f) => JSON.parse(await readFile(path.join(dir, f), 'utf8'))));
}

export function committedOf(catalog, b) {
  return rollDirection(catalog, { mode: b.mode, boldness: b.boldness, density: b.density, business: b.business }, { seed: b.seed }).candidates[0];
}

export async function assertBriefsDiverge(catalog) {
  const picks = (await briefs()).map((b) => ({ name: b.name, c: committedOf(catalog, b) }));
  for (let i = 0; i < picks.length; i += 1)
    for (let j = i + 1; j < picks.length; j += 1) {
      const [a, b] = [picks[i], picks[j]];
      assert.notEqual(a.c.typePair.id, b.c.typePair.id, `${a.name} and ${b.name} share a type pair`);
      assert.ok(deltaE(a.c.palette.primaryCandidate.hex, b.c.palette.primaryCandidate.hex) >= 0.08, `${a.name} and ${b.name} primaries are too close`);
    }
}

test('the direction sampler is reproducible, fast and diverges inside a run', () => {
  const catalog = loadCatalog(fixtureCatalog);
  const brief = { mode: 'persuade', boldness: 4, density: 'regular', business: 'service' };
  const started = performance.now();
  const a = rollDirection(catalog, brief, { seed: 42 });
  assert.ok(performance.now() - started < 100, 'one roll takes less than 100 ms');
  assert.deepEqual(rollDirection(catalog, brief, { seed: 42 }), a);
  assert.notDeepEqual(rollDirection(catalog, brief, { seed: 43 }), a);
  assert.equal(a.candidates[0].rank, 'committed');
  assert.ok(a.theUsual.length > 20);
  const pairs = a.candidates.map((c) => c.typePair.id);
  assert.equal(new Set(pairs).size, pairs.length, 'candidates of one run never share a type pair');
  for (const c of a.candidates.slice(1)) assert.ok(['layout', 'density', 'personality', 'motion', 'interaction'].includes(c.divergenceAxis));
  for (let i = 0; i < a.candidates.length; i += 1)
    for (let j = i + 1; j < a.candidates.length; j += 1) assert.ok(deltaE(a.candidates[i].palette.primaryCandidate.hex, a.candidates[j].palette.primaryCandidate.hex) >= 0.08);
});

test('the sampler skips the archetype and type pair of the last approved direction', () => {
  const catalog = loadCatalog(fixtureCatalog);
  const brief = { mode: 'persuade', boldness: 4 };
  const first = rollDirection(catalog, brief, { seed: 7 }).candidates[0];
  const next = rollDirection(catalog, brief, { seed: 7, history: { status: 'approved', archetype: first.archetype, typePair: first.typePair.id } });
  for (const c of next.candidates) {
    assert.notEqual(c.archetype, first.archetype);
    assert.notEqual(c.typePair.id, first.typePair.id);
  }
});

test('three contrasting briefs commit to different type pairs and distant primaries (SC-003, kit catalog)', async () => {
  await assertBriefsDiverge(loadCatalog());
});

test('alternatives are presented on different axes and say which fonts the kit ships', async () => {
  const catalog = loadCatalog();
  const { candidates } = rollDirection(catalog, { mode: 'persuade', boldness: 3 }, { seed: 7 });
  const axes = candidates.map((c) => c.divergenceAxis).filter(Boolean);
  assert.equal(new Set(axes).size, axes.length, axes.join(', '));
  for (const { typePair } of candidates) assert.ok('display' in typePair.fontFiles && 'text' in typePair.fontFiles);
});

test('the specimen is offline and refuses missing local fonts', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'vd-specimen-'));
  try {
    const design = path.join(dir, 'DESIGN.md');
    await copyFile(path.join(fixtures, 'design-md/valid/minimal-normative.md'), design);
    assert.equal(renderSpecimen(design, path.join(dir, 'specimen.html')).ok, false, 'missing fonts must fail');
    for (const [folder, file] of [['source-serif-4', 'SourceSerif4-600.woff2'], ['source-sans-3', 'SourceSans3-400.woff2']]) {
      await mkdir(path.join(dir, 'public/fonts', folder), { recursive: true });
      await writeFile(path.join(dir, 'public/fonts', folder, file), 'fixture');
    }
    const result = renderSpecimen(design, path.join(dir, 'specimen.html'));
    assert.equal(result.ok, true);
    const html = await readFile(result.outFile, 'utf8');
    assert.doesNotMatch(html, /https?:\/\//);
    assert.match(html, /@font-face\{font-family:"Source Serif 4";src:url\("public\/fonts\/source-serif-4\/SourceSerif4-600\.woff2"\)/);
    assert.match(html, /prefers-reduced-motion/);
    for (const state of ['default', 'hover', 'focus', 'active', 'disabled', 'error', 'loading']) assert.match(html, new RegExp(`s-${state}`));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('legacy extraction writes a valid draft with only repeated tokens and never overwrites', async () => {
  const legacy = path.join(fixtures, 'legacy');
  for (const app of await readdir(legacy, { withFileTypes: true })) {
    if (!app.isDirectory()) continue;
    const draft = extractTokens([path.join(legacy, app.name)], { name: app.name });
    const errors = validateDesignMd(draft, { clusters }).filter((f) => f.severity === 'error');
    assert.deepEqual(errors.map((f) => `${f.rule}: ${f.evidence}`), [], app.name);
    assert.match(draft, /status: draft/);
    assert.match(draft, /## Known Gaps/);
  }
  const css = extractTokens([path.join(legacy, 'css-variables')]);
  assert.match(css, /primary: "#2b5f8a"/);
  assert.match(css, /Color #b3261e used 2 time\(s\)/, 'a color used twice goes to Known Gaps');
  assert.doesNotMatch(css.split('## Known Gaps')[0], /#b3261e/);
  assert.match(extractTokens([path.join(legacy, 'react-native')]), /sm: 10px/);

  const dir = await mkdtemp(path.join(os.tmpdir(), 'vd-extract-'));
  try {
    const out = path.join(dir, 'DESIGN.md');
    await writeFile(out, 'existing');
    const run = (...a) => spawnSync(process.execPath, [path.join(skill, 'scripts/extract-tokens.mjs'), '--src', path.join(legacy, 'css-variables'), '--out', out, ...a], { encoding: 'utf8' });
    assert.equal(run().status, 1);
    assert.equal(await readFile(out, 'utf8'), 'existing');
    assert.equal(run('--force').status, 0);
    assert.match(await readFile(out, 'utf8'), /status: draft/);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('a finished project links constitution, PRODUCT.md and DESIGN.md without repeating them (SC-002)', async () => {
  const project = path.join(fixtures, 'project');
  const constitution = await readFile(path.join(project, '.specify/memory/constitution.md'), 'utf8');
  const product = await readFile(path.join(project, 'PRODUCT.md'), 'utf8');
  const design = await readFile(path.join(project, 'DESIGN.md'), 'utf8');
  const visual = constitution.split('## Visual Identity')[1]?.split(/\n## /)[0];
  assert.ok(visual, 'constitution has a Visual Identity section');
  for (const target of ['DESIGN.md', 'PRODUCT.md']) {
    const link = visual.match(new RegExp(`\\]\\(([^)]*${target.replace('.', '\\.')})\\)`))?.[1];
    assert.ok(link, `Visual Identity links to ${target}`);
    await readFile(path.resolve(path.join(project, '.specify/memory'), link), 'utf8');
  }
  assert.deepEqual(validateDesignMd(design, { clusters }).filter((f) => f.severity === 'error'), []);
  assert.doesNotMatch(visual, /#[0-9a-f]{6}\b/i, 'no token value is copied into the constitution');
  assert.doesNotMatch(product, /^## (Audience|Primary task|Mode|Boldness|Density)/im, 'PRODUCT.md does not repeat constitution or Direction fields');
  assert.doesNotMatch(design, /^## (Tone|Positioning|Audience)/im, 'DESIGN.md does not repeat PRODUCT.md or constitution fields');
  const history = JSON.parse(await readFile(path.join(project, '.specify/memory/design-history.json'), 'utf8'));
  assert.ok(history.some((e) => e.status === 'approved') && history.some((e) => e.status === 'discarded'));
});

const library = path.join(skill, 'library');

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    out.push(...(entry.isDirectory() ? await walk(full) : [full]));
  }
  return out;
}

test('every archetype is a complete, valid and offline example (US2)', async () => {
  const catalog = JSON.parse(await readFile(path.join(library, 'catalog.json'), 'utf8'));
  for (const archetype of catalog.archetypes) {
    const dir = path.join(library, 'examples', archetype.id);
    for (const file of ['DESIGN.md', 'preview.html', 'README.md']) await stat(path.join(dir, file));
    const found = validateDesignMd(await readFile(path.join(dir, 'DESIGN.md'), 'utf8'), { clusters });
    assert.deepEqual(found.map((x) => x.rule), [], `${archetype.id}: ${found.map((x) => x.evidence).join(' / ')}`);
  }
  assert.deepEqual([...new Set(catalog.archetypes.map((a) => a.boldness))].sort(), [1, 2, 3, 4, 5], 'boldness 1–5 covered (SC-004)');
  assert.deepEqual([...new Set(catalog.archetypes.flatMap((a) => a.modes))].sort(), ['experience', 'operate', 'persuade', 'read'], 'four modes covered (SC-004)');
  const folders = (await readdir(path.join(library, 'examples'), { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name).sort();
  assert.deepEqual(folders, catalog.archetypes.map((a) => a.id).sort(), 'every example folder is in the catalog and vice versa');
});

test('the library never reaches another origin', async () => {
  for (const file of await walk(library)) {
    if (/\.(woff2|txt)$/.test(file)) continue;
    const text = await readFile(file, 'utf8');
    for (const pattern of [/https?:\/\//, /@import\s+url\(/, /<script[^>]+src=/, /<link[^>]+href=/]) {
      assert.doesNotMatch(text, pattern, `${path.relative(skill, file)} matches ${pattern}`);
    }
  }
});

test('every preview font is a local OFL file inside a fonts folder of at most 300 KB', async () => {
  for (const id of await readdir(path.join(library, 'examples'))) {
    const dir = path.join(library, 'examples', id);
    const html = await readFile(path.join(dir, 'preview.html'), 'utf8');
    const urls = [...html.matchAll(/@font-face\{[^}]*src:url\("([^"]+)"\)/g)].map((m) => m[1]);
    assert.ok(urls.length > 0, `${id} declares its fonts`);
    for (const url of urls) {
      assert.ok(url.startsWith('fonts/'), `${id}: ${url} is not under fonts/`);
      await stat(path.join(dir, url)).catch(() => assert.fail(`${id}: missing font file ${url}`));
      await stat(path.join(dir, path.dirname(url), 'OFL.txt')).catch(() => assert.fail(`${id}: missing OFL.txt beside ${url}`));
    }
    const sizes = await Promise.all((await walk(path.join(dir, 'fonts')).catch(() => [])).map((f) => stat(f).then((s) => s.size)));
    assert.ok(sizes.reduce((a, b) => a + b, 0) <= 300 * 1024, `${id}: fonts folder exceeds 300 KB`);
  }
});

test('library data keeps only self-hostable type pairs and palettes without third-party sightings', async () => {
  const licenses = JSON.parse(await readFile(path.join(library, 'font-licenses.json'), 'utf8'));
  const known = new Map(licenses.families.map((f) => [f.family.toLowerCase(), f]));
  const { pairs } = JSON.parse(await readFile(path.join(library, 'type-pairs.json'), 'utf8'));
  assert.ok(pairs.length >= 12, 'at least 12 pairs');
  for (const pair of pairs) {
    for (const family of [pair.display, pair.text, pair.mono].filter(Boolean)) {
      assert.equal(known.get(family.toLowerCase())?.selfHostable, true, `${pair.id}: ${family} has no self-hostable license`);
    }
  }
  const { palettes } = JSON.parse(await readFile(path.join(library, 'palettes.json'), 'utf8'));
  for (const palette of palettes) {
    assert.equal('seenIn' in palette, false, `${palette.id} keeps seenIn`);
    assert.ok(palette.contrast.inkOnBg >= 4.5, `${palette.id}: ink on background below AA`);
    for (const key of ['source', 'sourceCommit', 'license', 'transformation']) assert.ok(palette[key], `${palette.id}: missing ${key}`);
  }
});

test('every archetype preview passes the walkthrough design scan without a blocking finding', async (t) => {
  const walkthrough = path.join(root, 'template/common/skills/flow-walkthrough/scripts');
  const { findBrowser, openBrowser } = await import(pathToFileURL(path.join(walkthrough, 'lib/browser.mjs')).href);
  if (!findBrowser()) {
    t.skip('Chrome or Edge not found (set SDD_BROWSER to run this case)');
    return;
  }
  const { designFindings } = await import(pathToFileURL(path.join(walkthrough, 'lib/design-rules.mjs')).href);
  const designClusters = JSON.parse(await readFile(path.join(walkthrough, 'lib/design-clusters.json'), 'utf8'));
  const probe = await readFile(path.join(walkthrough, 'screen-probe.js'), 'utf8');
  const browser = await openBrowser();
  try {
    await browser.width(1440);
    for (const id of await readdir(path.join(library, 'examples'))) {
      const dir = path.join(library, 'examples', id);
      await browser.go(pathToFileURL(path.join(dir, 'preview.html')).href, 600);
      await browser.evaluate(probe);
      const facts = await browser.evaluate('window.__sddDesignFacts({ settleMs: 40 })');
      const found = designFindings({ ...facts, route: '/' }, await readFile(path.join(dir, 'DESIGN.md'), 'utf8'), designClusters);
      assert.deepEqual(found.map((f) => `${f.code}: ${f.evidence}`), [], id);
    }
  } finally {
    await browser.close();
  }
});

test('every file adapted from a source has a provenance record, and an Apache file without notice fails (SC-006)', async () => {
  const { checkProvenance } = await import(pathToFileURL(path.join(root, 'scripts/check-provenance.mjs')).href);
  const records = JSON.parse(await readFile(path.join(skill, 'provenance.json'), 'utf8'));
  const notices = await readFile(path.join(root, 'THIRD_PARTY_NOTICES.md'), 'utf8');
  const recorded = new Set(records.map((r) => r.file));
  const KIT_AUTHORED = new Set(['reference/provenance.md', 'reference/page-anatomy.md', 'library/catalog.json', 'library/catalog.md']);
  for (const dir of ['reference', 'library']) {
    for (const entry of await readdir(path.join(skill, dir), { withFileTypes: true })) {
      if (!entry.isFile()) continue;
      const rel = `${dir}/${entry.name}`;
      assert.ok(recorded.has(rel) || KIT_AUTHORED.has(rel), `${rel} has no provenance record and is not listed as kit-authored`);
    }
  }
  assert.deepEqual(checkProvenance({ records, notices, today: '2027-01-01' }).errors, []);

  const dir = await mkdtemp(path.join(os.tmpdir(), 'vd-provenance-'));
  try {
    await mkdir(path.join(dir, 'reference'), { recursive: true });
    await writeFile(path.join(dir, 'reference/derived.md'), '# Derived\n\nNo notice here.\n');
    const broken = [{ ...records.find((r) => r.license === 'Apache-2.0'), file: 'reference/derived.md' }];
    const { errors } = checkProvenance({ records: broken, skillDir: dir, notices });
    assert.ok(errors.some((e) => /no modification notice/.test(e)), errors.join('\n'));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('a spec with Design Scope makes plan, tasks and implement use the configured design skill; without it nothing changes', async () => {
  const common = path.join(root, 'template/common');
  const spec = await readFile(path.join(common, 'project/.specify/templates/spec-template.md'), 'utf8');
  const scope = spec.split('## Design Scope')[1]?.split(/\n## /)[0];
  assert.ok(scope, 'spec template has an optional Design Scope section');
  assert.match(scope, /new-screen \| screen-change \| identity-change/);
  assert.match(scope, /Page family/);
  assert.ok(spec.indexOf('## Design Scope') < spec.indexOf('## Success Criteria'));
  for (const command of ['speckit-specify', 'speckit-plan', 'speckit-tasks', 'speckit-implement']) {
    const text = await readFile(path.join(common, 'skills', command, 'SKILL.md'), 'utf8');
    assert.match(text, /`?Design Scope`? section/, `${command} reacts to the Design Scope section`);
    assert.match(text, /walkthrough\.designSkill/, `${command} names the design skill through sdd.config.json`);
    assert.doesNotMatch(text, /visual-design/, `${command} does not hard-code the design skill`);
  }
  for (const file of ['project/.specify/memory/constitution.md', 'project/.specify/templates/constitution-template.md']) {
    const visual = (await readFile(path.join(common, file), 'utf8')).split('## Visual Identity')[1]?.split(/\n## /)[0];
    assert.match(visual, /\*\*When it applies\*\*: .*Design Scope.*never loads/s, `${file} says when the design skill applies`);
  }
});
