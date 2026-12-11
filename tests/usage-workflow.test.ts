import { it, expect } from 'vitest';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { verifyUsageWorkflow } from '../scripts/verify-workflow.mjs';

it('completes office intake and revision over stdio while rejecting an invalid edit without writes',async()=>{
 const dir=await mkdtemp(path.join(tmpdir(),'iso-usage-test-'));
 try{
  const report=await verifyUsageWorkflow(dir);
  expect(report.passed).toBe(true);
  expect((await verifyUsageWorkflow(dir)).passed).toBe(true);
  expect(report.steps.at(-1)).toMatchObject({preferences_preserved:true,initial_preserved:true,paper:'A3-portrait'});
 }finally{await rm(dir,{recursive:true,force:true});}
},30000);
