import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import path from 'node:path';
import {root,run} from './helpers/install.mjs';
async function filesUnder(dir){const out=[];async function walk(d){for(const e of await readdir(d,{withFileTypes:true})){const p=path.join(d,e.name);if(e.isDirectory())await walk(p);else out.push(p)}}await walk(dir);return out}
test('registry and checked-in manifests satisfy schema and have no drift',()=>{const r=run(process.execPath,['scripts/check-integrations.mjs'],{cwd:root});assert.equal(r.status,0,r.stderr)});
test('registry records have unique aliases and advertised overlays',async()=>{const r=JSON.parse(await readFile(path.join(root,'template/integrations/registry.json'),'utf8'));const aliases=r.integrations.flatMap(x=>x.aliases);assert.equal(new Set(aliases).size,aliases.length);for(const i of r.integrations){assert.equal(i.full,true);assert.equal(i.skills,true);assert((await readdir(path.join(root,'template/integrations',i.id))).length>=2)}});
test('integration overlays contain real newlines and no escaped newline placeholder',async()=>{const registry=JSON.parse(await readFile(path.join(root,'template/integrations/registry.json'),'utf8'));for(const integration of registry.integrations.filter(x=>x.id!=='claude')){const dir=path.join(root,'template/integrations',integration.id);const markdown=(await readdir(dir)).filter(x=>x.endsWith('.md'));assert.equal(markdown.length,1);const text=await readFile(path.join(dir,markdown[0]),'utf8');assert.match(text,/^# SDD Flow Kit\r?\nUse /);assert.doesNotMatch(text,/`n/)}});
test('active distributed docs use the canonical backend-modules name',async()=>{const active=[path.join(root,'template/common/project'),path.join(root,'template/integrations'),path.join(root,'template/optional')];const stale=[];for(const dir of active)for(const file of await filesUnder(dir)){if(!/\.(?:md|mjs)$/.test(file))continue;const text=await readFile(file,'utf8');if(text.includes('modulos-backend'))stale.push(path.relative(root,file))}assert.deepEqual(stale,[])});
test('distributed text is valid UTF-8 and every JSON document parses',async()=>{const decoder=new TextDecoder('utf-8',{fatal:true});for(const file of await filesUnder(path.join(root,'template'))){const bytes=await readFile(file);let text;assert.doesNotThrow(()=>{text=decoder.decode(bytes)},file);if(file.endsWith('.json'))assert.doesNotThrow(()=>JSON.parse(text),file)}});
test('portable skills contain no operational vendor-specific skill paths',async()=>{const bad=[];for(const p of await filesUnder(path.join(root,'template/common/skills'))){const text=await readFile(p,'utf8');if(/\.(?:claude|kiro|cursor|agents|gemini)[\\/]skills/.test(text))bad.push(p)}assert.deepEqual(bad,[])});

test('optional project modules are isolated and the CI baseline stays stack-neutral',async()=>{
  const optional=path.join(root,'template/optional');
  assert.deepEqual((await readdir(optional)).sort(),['adr','boundaries','ci','commit-message','github-issues','github-pr','pre-commit','pre-push']);
  const expected={
    adr:['docs/adr/0000-template.md','docs/adr/README.md'],
    boundaries:['eslint.boundaries.mjs'],
    'commit-message':['.husky/commit-msg','commitlint.config.mjs'],
    'github-issues':['.github/ISSUE_TEMPLATE/bug.md','.github/ISSUE_TEMPLATE/config.yml','.github/ISSUE_TEMPLATE/feature.md'],
    'github-pr':['.github/pull_request_template.md'],
    'pre-commit':['.husky/pre-commit','.prettierignore','lint-staged.config.mjs','prettier.config.mjs'],
    'pre-push':['.husky/pre-push'],
  };
  for(const [module,paths] of Object.entries(expected)){
    const actual=(await filesUnder(path.join(optional,module))).map(file=>path.relative(path.join(optional,module),file).replaceAll('\\','/')).sort();
    assert.deepEqual(actual,paths);
  }
  const workflow=await readFile(path.join(optional,'ci/.github/workflows/ci.yml'),'utf8');
  assert.match(workflow,/name: Pull request diff hygiene/);
  assert.match(workflow,/name: PR \/ Diff hygiene/);
  assert.doesNotMatch(workflow,/PR \/ Project validation/);
  assert.match(workflow,/pull_request:/);
  assert.match(workflow,/permissions:\s*\n\s*contents: read/);
  assert.match(workflow,/cancel-in-progress: true/);
  assert.match(workflow,/timeout-minutes:/);
  assert.match(workflow,/git diff --check/);
  assert.doesNotMatch(workflow,/^\s+-\s+run:\s+(?:npm|pnpm|yarn|pip|poetry|gradle|mvn)\b/m);
  const prePush=await readFile(path.join(optional,'pre-push/.husky/pre-push'),'utf8');
  assert.match(prePush,/scripts\?\.prepush/);
  assert.match(prePush,/npm run prepush/);
  assert.doesNotMatch(prePush,/--if-present/);
  const lintStaged=await readFile(path.join(optional,'pre-commit/lint-staged.config.mjs'),'utf8');
  assert.match(lintStaged,/prettier --write/);
  assert.doesNotMatch(lintStaged,/jest|prisma|eslint/);
});
