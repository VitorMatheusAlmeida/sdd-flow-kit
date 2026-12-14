import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { designFindings, formatDesignFinding } from '../template/common/skills/flow-walkthrough/scripts/lib/design-rules.mjs';

const root = path.resolve(import.meta.dirname, '..');
const snapshots = path.join(root, 'tests/fixtures/visual-design/snapshots');
const clusters = JSON.parse(await readFile(path.join(root, 'template/common/skills/flow-walkthrough/scripts/lib/design-clusters.json'), 'utf8'));
const designMd = await readFile(path.join(snapshots, 'DESIGN.md'), 'utf8');
const ACCESS_TRUTH_FUNCTION = new Set(['access', 'truth', 'function']);

async function facts(dir) {
  const files = (await readdir(path.join(snapshots, dir))).filter((f) => f.endsWith('.json'));
  return Promise.all(files.map(async (f) => ({ name: f.replace(/\.json$/, ''), facts: JSON.parse(await readFile(path.join(snapshots, dir, f), 'utf8')) })));
}
const expectedCode = (name) => name.replace(/^cluster-/, 'cluster:');

test('each negative snapshot yields exactly its expected alert', async () => {
  const negatives = await facts('negative');
  assert.ok(negatives.length >= 18, 'one snapshot per deterministic rule');
  for (const { name, facts: f } of negatives) {
    const found = designFindings(f, designMd, clusters).filter((x) => !x.waived);
    assert.deepEqual(found.map((x) => x.code), [expectedCode(name)], `${name}: ${found.map((x) => `${x.code} (${x.evidence})`).join(' / ')}`);
  }
});

test('positive snapshots yield no blocking finding, and waivers keep their reason', async () => {
  for (const { name, facts: f } of await facts('positive')) {
    const found = designFindings(f, designMd, clusters);
    assert.deepEqual(found.filter((x) => x.blocking).map((x) => x.code), [], `${name} has a blocking finding`);
    if (name === 'clean-institutional') assert.deepEqual(found, [], 'a clean screen yields nothing');
    if (name === 'focus-thin-advisory') assert.deepEqual(found.map((x) => [x.code, x.blocking]), [['focus-thin', false]]);
    if (name === 'cluster-with-waiver') {
      const hit = found.find((x) => x.code === 'cluster:newspaper-grid');
      assert.ok(hit?.waived && /printed tide notice/.test(hit.reason), 'cluster reported as waived with the DESIGN.md reason');
    }
    if (name === 'surface-variant-on-route') {
      const radius = found.find((x) => x.code === 'design-radius');
      assert.ok(radius?.waived && /staff console/.test(radius.reason), 'variant waives style findings on its routes');
    }
  }
});

test('a Surface Variant applies only on its declared routes', async () => {
  const [{ facts: f }] = (await facts('positive')).filter((x) => x.name === 'surface-variant-on-route');
  const elsewhere = designFindings({ ...f, route: '/berths' }, designMd, clusters).find((x) => x.code === 'design-radius');
  assert.ok(elsewhere && !elsewhere.waived, 'outside the variant routes the finding stands');
});

test('without DESIGN.md only access, truth and function rules run, plus no-design-contract (SC-005)', async () => {
  for (const { name, facts: f } of [...(await facts('negative')), ...(await facts('positive'))]) {
    const found = designFindings(f, null, clusters);
    assert.equal(found.filter((x) => x.code === 'no-design-contract').length, 1, name);
    assert.deepEqual(found.filter((x) => x.code !== 'no-design-contract' && !ACCESS_TRUTH_FUNCTION.has(x.class)).map((x) => x.code), [], name);
  }
});

test('design findings print in the spec 002 finding format', async () => {
  const [{ facts: f }] = (await facts('negative')).filter((x) => x.name === 'contrast');
  const [line] = designFindings(f, designMd, clusters).map((x) => formatDesignFinding(x, '/ · anonymous · 1440px'));
  assert.equal(line.split(' | ').length, 6, line);
  assert.match(line, /^\/ · anonymous · 1440px \| contrast \| p\.meta: 3\.2:1 at 15px \| access \(1\.4\.3 \/ 1\.4\.11 AA\), blocking \|/);
});
