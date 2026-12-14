import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = path.resolve(import.meta.dirname, '..');
const twins = ['visual-design', 'flow-walkthrough'].map((s) => path.join(root, 'template/common/skills', s, 'scripts/lib/design-md.mjs'));

test('the two DESIGN.md readers are byte-identical and parse every fixture the same way', async () => {
  const [a, b] = await Promise.all(twins.map((f) => readFile(f, 'utf8')));
  assert.equal(a, b, 'visual-design and flow-walkthrough copies of design-md.mjs diverged');
  const [ma, mb] = await Promise.all(twins.map((f) => import(pathToFileURL(f).href)));
  const plain = (doc) => JSON.parse(JSON.stringify({ ...doc, comments: [...doc.comments] }));
  for (const kind of ['valid', 'invalid']) {
    const dir = path.join(root, 'tests/fixtures/visual-design/design-md', kind);
    for (const name of (await readdir(dir)).filter((f) => f.endsWith('.md') && f !== 'README.md')) {
      const text = await readFile(path.join(dir, name), 'utf8');
      assert.deepEqual(plain(ma.parseDesignMd(text)), plain(mb.parseDesignMd(text)), `${kind}/${name}`);
    }
  }
});

const skills = path.join(root, 'template/common/skills');

test('the two color libraries are byte-identical', async () => {
  const [a, b] = await Promise.all([
    readFile(path.join(skills, 'visual-design/scripts/lib/color.mjs'), 'utf8'),
    readFile(path.join(skills, 'flow-walkthrough/scripts/lib/design-color.mjs'), 'utf8'),
  ]);
  assert.equal(a, b, 'visual-design color.mjs and flow-walkthrough design-color.mjs diverged');
});

test('the walkthrough cluster copy shares ids, minTraits and facts signals with the library (A2)', async () => {
  const [lib, walk] = await Promise.all([
    readFile(path.join(skills, 'visual-design/library/clusters.json'), 'utf8'),
    readFile(path.join(skills, 'flow-walkthrough/scripts/lib/design-clusters.json'), 'utf8'),
  ]).then((texts) => texts.map((t) => JSON.parse(t)));
  const shape = (c) => c.clusters.map((k) => ({ id: k.id, minTraits: k.minTraits, traits: k.traits.map((t) => ({ id: t.id, facts: t.facts })) }));
  assert.deepEqual(shape(walk), shape(lib));
  assert.equal(walk.reviewBy, lib.reviewBy, 'both copies carry the same review date');
});
