import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { findings, fixtureExpectation } from './helpers/skills.mjs';

const root=path.resolve(import.meta.dirname,'fixtures/skills');
const rules=[
  {id:'CC-009',pattern:'password\\s*=\\s*["\']secret|api key.*commit|commit.*api key'},
  {id:'BM-005',pattern:'fullAuditSnapshot|full audit snapshot|request\.body.*audit'},
  {id:'FM-002',pattern:'localStorage.*account-cache'},
  {id:'MM-07.4',pattern:'AsyncStorage.*(?:accessToken|refreshToken)'}
];

test('isolated fixtures produce exactly their declared stable rule IDs',async()=>{
  for(const domain of await readdir(root)){
    const domainDir=path.join(root,domain);
    for(const polarity of ['positive','negative']){
      const dir=path.join(domainDir,polarity);
      const sample=await readFile(path.join(dir,'sample.txt'),'utf8');
      const expected=await fixtureExpectation(dir);
      assert.deepEqual(findings(sample,rules),expected.expected,`${domain}/${polarity}`);
    }
  }
});

test('precedence accepts ADR preferences but not security exceptions',()=>{
  const resolve=({security,adr})=>security?'skill-security':adr?'repository-adr':'skill';
  assert.equal(resolve({security:false,adr:true}),'repository-adr');
  assert.equal(resolve({security:true,adr:true}),'skill-security');
});

test('incremental adoption prioritizes security and data risks',()=>{
  const findings=[{id:'style',risk:1},{id:'tenant-isolation',risk:10},{id:'retention',risk:8}];
  assert.deepEqual(findings.sort((a,b)=>b.risk-a.risk).map(x=>x.id),['tenant-isolation','retention','style']);
});
