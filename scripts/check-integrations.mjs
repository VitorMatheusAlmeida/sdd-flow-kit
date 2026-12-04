import assert from 'node:assert/strict';
import { readFile,readdir } from 'node:fs/promises';
import path from 'node:path';
import { manifestFor } from './generate-manifests.mjs';
const root=path.resolve(import.meta.dirname,'..');
const registry=JSON.parse(await readFile(path.join(root,'template/integrations/registry.json'),'utf8'));
const ids=new Set();const aliases=new Set();
for(const i of registry.integrations){assert(!ids.has(i.id),`duplicate id: ${i.id}`);ids.add(i.id);for(const a of i.aliases){assert(!aliases.has(a),`duplicate alias: ${a}`);aliases.add(a)};const dir=path.join(root,'template/integrations',i.id);const actual=await manifestFor(dir);const saved=JSON.parse(await readFile(path.join(dir,'.manifest.json'),'utf8'));assert.deepEqual(saved,actual,`manifest drift: ${i.id}`);}
for(const e of await readdir(path.join(root,'template/integrations'),{withFileTypes:true}))if(e.isDirectory())assert(ids.has(e.name),`unregistered integration: ${e.name}`);
console.log(`OK: ${ids.size} integrations and manifests verified`);
