import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {tempProject,cleanup,run,root} from './helpers/install.mjs';
const ps=process.platform==='win32'?'powershell':'pwsh';
const bashAvailable=process.platform!=='win32'&&run('bash',['--version']).status===0;
const runPs=(d,args)=>run(ps,['-NoProfile','-ExecutionPolicy','Bypass','-File',path.join(root,'install.ps1'),'-Project',d,...args],{cwd:root});
const runSh=(d,args)=>run('bash',[path.join(root,'install.sh'),'--project',d,...args],{cwd:root});
function normalizedManifest(text){const value=JSON.parse(text);delete value.sourceCommit;delete value.sourceDirty;return value}
test('native installers use one manifest contract with normalized slash paths and deterministic ordering',async()=>{const [p,s]=await Promise.all([readFile(path.join(root,'install.ps1'),'utf8'),readFile(path.join(root,'install.sh'),'utf8')]);for(const source of [p,s]){assert.match(source,/\.sdd-flow-kit-manifest\.json/);assert.match(source,/sha256/i)}assert.match(p,/Replace\('\\', '\/'\)/);assert.match(s,/LC_ALL=C sort/)});
test('PowerShell and Bash consume each other manifests',{skip:!bashAvailable},async()=>{const d=await tempProject();try{const psArgs=['-Agent','codex,agents','-Skills','clean-code'];let r=runPs(d,psArgs);assert.equal(r.status,0,r.stderr);const manifestPath=path.join(d,'.agents/skills/.sdd-flow-kit-manifest.json');const fromPs=normalizedManifest(await readFile(manifestPath,'utf8'));assert.deepEqual(fromPs.agents,['codex','agents']);r=runSh(d,['--agent','codex,agents','--skills','clean-code','--check']);assert.equal(r.status,0,r.stderr);r=runSh(d,['--agent','codex,agents','--skills','clean-code','--force']);assert.equal(r.status,0,r.stderr);const fromSh=normalizedManifest(await readFile(manifestPath,'utf8'));assert.deepEqual(fromSh,fromPs);r=runPs(d,[...psArgs,'-Check']);assert.equal(r.status,0,r.stderr)}finally{await cleanup(d)}});
