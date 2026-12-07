import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { files, frontmatter, markdownLinks } from './helpers/skills.mjs';

const root = path.resolve(import.meta.dirname, '..');
const skillsRoot = path.join(root, 'template/common/skills');
const packages = ['clean-code', 'backend-modules', 'frontend-modules', 'mobile-modules'];
const modules = packages.slice(1);

test('four skill packages have valid unique frontmatter and local links', async () => {
  const names = new Set();
  for (const pkg of packages) {
    const dir = path.join(skillsRoot, pkg);
    const entry = path.join(dir, 'SKILL.md');
    const text = await readFile(entry, 'utf8');
    const fm = frontmatter(text);
    assert.equal(fm?.name, pkg);
    assert.ok(fm?.description?.length > 30);
    assert.ok(!names.has(fm.name)); names.add(fm.name);
    for (const file of (await files(dir)).filter(f => f.endsWith('.md'))) {
      const body = await readFile(file, 'utf8');
      for (const link of markdownLinks(body)) {
        const target = path.resolve(path.dirname(file), decodeURIComponent(link.split('#')[0]));
        await access(target).catch(() => assert.fail(`broken local link in ${path.relative(root,file)}: ${link}`));
      }
    }
  }
});

test('dependency graph is one-way and canonical packages have no sibling dependency', async () => {
  const clean = (await readFile(path.join(skillsRoot, 'clean-code/SKILL.md'), 'utf8')).toLowerCase();
  for (const module of modules) assert.equal(clean.includes(module), false);
  for (const pkg of modules) {
    const text = (await readFile(path.join(skillsRoot, pkg, 'SKILL.md'), 'utf8')).toLowerCase();
    assert.match(text, /clean-code/);
    for (const sibling of modules.filter(x => x !== pkg)) assert.equal(text.includes(sibling), false, `${pkg} references ${sibling}`);
  }
  const dirs = (await readdir(skillsRoot, {withFileTypes:true})).filter(e=>e.isDirectory()).map(e=>e.name);
  assert.equal(dirs.includes('modulos-backend'), false);
});

test('UI and UX guidance covers journey learning, accessibility and operational use', async () => {
  const guide = await readFile(path.join(root, 'UI-UX-GUIDE.md'), 'utf8');
  for (const term of [
    'cognitive walkthrough',
    'tree testing',
    'representative people',
    'VoiceOver',
    'TalkBack',
    'Staff and high-pressure operations',
    'Definition of done',
  ]) assert.match(guide, new RegExp(term, 'i'));

  const frontend = await readFile(path.join(skillsRoot, 'frontend-modules/reference/review-checklist.md'), 'utf8');
  const mobile = await readFile(path.join(skillsRoot, 'mobile-modules/reference/review-checklist.md'), 'utf8');
  assert.match(frontend, /FM-011.*cognitive walkthrough/);
  assert.match(mobile, /MM-06\.9.*cognitive walkthrough/);
});

test('feature packages use English construction and stable review indexes', async () => {
  const forbidden = /\b(não|deve|dados|usuário|segurança|privacidade|exemplo|módulo)\b/i;
  for (const pkg of packages) {
    for (const file of (await files(path.join(skillsRoot,pkg))).filter(f=>f.endsWith('.md'))) {
      const text=await readFile(file,'utf8');
      assert.equal(forbidden.test(text),false,`Portuguese prose in ${path.relative(root,file)}`);
    }
  }
  for (const [pkg,prefix] of [['clean-code','CC-'],['backend-modules','BM-'],['frontend-modules','FM-'],['mobile-modules','MM-']]) {
    const checklist=await readFile(path.join(skillsRoot,pkg,'reference/review-checklist.md'),'utf8');
    assert.match(checklist,new RegExp(prefix+'0'));
  }
});
