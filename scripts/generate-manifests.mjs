import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
const root=path.resolve(import.meta.dirname,'..');
async function files(dir,base=dir){const out=[];for(const e of await readdir(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())out.push(...await files(p,base));else if(e.name!=='.manifest.json')out.push(path.relative(base,p).replaceAll('\\','/'));}return out.sort();}
async function hashFile(file) {
  const content = await readFile(file);
  const normalized = content.includes(0)
    ? content
    : Buffer.from(content.toString('utf8').replaceAll('\r\n', '\n'), 'utf8');
  return createHash('sha256').update(normalized).digest('hex');
}
export async function manifestFor(dir){const result={version:1,files:{}};for(const rel of await files(dir)){result.files[rel]=await hashFile(path.join(dir,rel));}return result;}
export async function generate(){for(const e of await readdir(path.join(root,'template/integrations'),{withFileTypes:true})){if(!e.isDirectory())continue;const dir=path.join(root,'template/integrations',e.name);await writeFile(path.join(dir,'.manifest.json'),JSON.stringify(await manifestFor(dir),null,2)+'\n');}}
if(process.argv[1]&&path.resolve(process.argv[1])===path.resolve(import.meta.filename))await generate();
