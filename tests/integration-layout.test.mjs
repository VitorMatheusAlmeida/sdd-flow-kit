import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import path from 'node:path';
import {root,run} from './helpers/install.mjs';
async function filesUnder(dir){const out=[];async function walk(d){for(const e of await readdir(d,{withFileTypes:true})){const p=path.join(d,e.name);if(e.isDirectory())await walk(p);else out.push(p)}}await walk(dir);return out}
test('registry and checked-in manifests satisfy schema and have no drift',()=>{const r=run(process.execPath,['scripts/check-integrations.mjs'],{cwd:root});assert.equal(r.status,0,r.stderr)});
test('registry records have unique aliases and advertised overlays',async()=>{const r=JSON.parse(await readFile(path.join(root,'template/integrations/registry.json'),'utf8'));const aliases=r.integrations.flatMap(x=>x.aliases);assert.equal(new Set(aliases).size,aliases.length);for(const i of r.integrations){assert.equal(i.full,true);assert.equal(i.skills,true);assert((await readdir(path.join(root,'template/integrations',i.id))).length>=2)}});
test('distributed text is valid UTF-8 and every JSON document parses',async()=>{const decoder=new TextDecoder('utf-8',{fatal:true});for(const file of await filesUnder(path.join(root,'template'))){const bytes=await readFile(file);let text;assert.doesNotThrow(()=>{text=decoder.decode(bytes)},file);if(file.endsWith('.json'))assert.doesNotThrow(()=>JSON.parse(text),file)}});
test('portable skills contain no operational vendor-specific skill paths',async()=>{const bad=[];for(const p of await filesUnder(path.join(root,'template/common/skills'))){const text=await readFile(p,'utf8');if(/\.(?:claude|kiro|cursor|agents|gemini)[\\/]skills/.test(text))bad.push(p)}assert.deepEqual(bad,[])});
