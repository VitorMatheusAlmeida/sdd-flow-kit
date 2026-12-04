import { mkdtemp,rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
export async function tempProject(){return mkdtemp(path.join(tmpdir(),'sdd installer [] ü '));}
export async function cleanup(dir){await rm(dir,{recursive:true,force:true});}
export function run(command,args,options={}){return spawnSync(command,args,{encoding:'utf8',...options});}
export const root=path.resolve(import.meta.dirname,'../..');
