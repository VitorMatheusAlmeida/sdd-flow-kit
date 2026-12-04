import test from 'node:test';import assert from 'node:assert/strict';import path from 'node:path';import {tempProject,cleanup,run,root} from './helpers/install.mjs';
const ps=process.platform==='win32'?'powershell':'pwsh';const script=path.join(root,'install.ps1');
const invoke=a=>run(ps,['-NoProfile','-ExecutionPolicy','Bypass','-File',script,...a],{cwd:root});
test('unsupported and missing full integration fail before writes',async()=>{const d=await tempProject();try{assert.equal(invoke(['-Template','-Project',d]).status,2);assert.equal(invoke(['-Template','-Project',d,'-Agent','unknown']).status,2)}finally{await cleanup(d)}});
test('integration listing exposes capabilities',()=>{const r=invoke(['-ListIntegrations']);assert.equal(r.status,0);assert.match(r.stdout,/claude: full=True skills=True/i)});
