import assert from 'node:assert/strict';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');

export async function verifyUsageWorkflow(outputDir){
 await mkdir(outputDir,{recursive:true});
 const client=new Client({name:'office-workflow-acceptance',version:'0.1.0'});
 const steps=[];
 const call=async(name,args)=>{
  const response=await client.callTool({name,arguments:args});
  const text=response.content.find(c=>c.type==='text')?.text;
  return {error:response.isError===true,data:JSON.parse(text??'{}')};
 };
 try{
  await client.connect(new StdioClientTransport({command:process.execPath,args:[path.join(root,'dist/index.js')],cwd:root,stderr:'pipe'}));
  const first=await call('get_flowchart_brief',{});
  assert.deepEqual(first.data.questions.map(q=>q.id),['chart_mode','page_size','color_profile']);
  steps.push({step:'empty-intake',missing:first.data.questions.map(q=>q.id)});
  const partial=await call('get_flowchart_brief',{chart_mode:'business'});
  assert.deepEqual(partial.data.questions.map(q=>q.id),['page_size','color_profile']);
  steps.push({step:'partial-answer',missing:partial.data.questions.map(q=>q.id)});
  const preferences={chart_mode:'business',page_size:'A3-portrait',color_profile:'A'};
  const complete=await call('get_flowchart_brief',preferences);
  assert.equal(complete.data.preferences_complete,true);assert.deepEqual(complete.data.questions,[]);
  steps.push({step:'complete-intake',preferences,process_questions:complete.data.process_questions});
  const initial=JSON.parse(await readFile(path.join(root,'examples/business-review/crm-proposal-swimlane.json'),'utf8'));
  initial.title='DEMO | Persetujuan proposal kantor';
  initial.iso9001={doc_id:'DEMO-USAGE-001',revision:'0.1',process_owner:'Tim Komersial (dummy)',approved_by:'Skenario uji, bukan persetujuan nyata'};
  const validation=await call('validate_flowchart',{spec:initial,strict_iso:true});
  assert.equal(validation.data.valid,true);
  const options={...complete.data.generation_options,output_dir:outputDir};
  const generated=await call('generate_flowchart',{spec:initial,options:{...options,filename:'office-initial'}});
  assert.equal(generated.error,false);assert.equal(generated.data.geometry_ok,true);
  await writeFile(path.join(outputDir,'office-initial.json'),JSON.stringify(initial,null,2)+'\n');
  steps.push({step:'initial-generation',geometry_ok:true,outputs:generated.data.outputs.map(f=>path.basename(f))});
  const invalid=structuredClone(initial);invalid.edges[0].target='unknown-step';
  const before=(await readdir(outputDir)).sort();
  const originals=await Promise.all(before.map(file=>readFile(path.join(outputDir,file))));
  const initialFiles=[...generated.data.outputs,path.join(outputDir,'office-initial.json')];
  const initialBytes=await Promise.all(initialFiles.map(file=>readFile(file)));
  const rejected=await call('generate_flowchart',{spec:invalid,options:{...options,filename:'invalid-revision'}});
  assert.equal(rejected.error,true);assert.deepEqual((await readdir(outputDir)).sort(),before);
  assert.deepEqual(await Promise.all(before.map(file=>readFile(path.join(outputDir,file)))),originals);
  steps.push({step:'invalid-revision-rejected',output_unchanged:true,error_codes:rejected.data.errors.map(e=>e.code)});
  const reused=await call('get_flowchart_brief',preferences);
  assert.deepEqual(reused.data.questions,[]);assert.deepEqual(reused.data.generation_options,complete.data.generation_options);
  const revised=structuredClone(initial);revised.iso9001.revision='0.2';
  revised.nodes.find(n=>n.id==='send').label='Kirim dan catat waktu pengiriman';
  const result=await call('generate_flowchart',{spec:revised,options:{...reused.data.generation_options,output_dir:outputDir,filename:'office-revised'}});
  assert.equal(result.error,false);assert.equal(result.data.geometry_ok,true);
  const svg=await readFile(path.join(outputDir,'office-revised.svg'),'utf8');
  const html=await readFile(path.join(outputDir,'office-revised.html'),'utf8');
  assert.ok(svg.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').includes('catat waktu'));assert.ok(html.includes('Content-Security-Policy'));
  assert.notEqual(svg,await readFile(path.join(outputDir,'office-initial.svg'),'utf8'));
  assert.deepEqual(await Promise.all(initialFiles.map(file=>readFile(file))),initialBytes);
  await writeFile(path.join(outputDir,'office-revised.json'),JSON.stringify(revised,null,2)+'\n');
  steps.push({step:'corrected-revision',geometry_ok:true,preferences_preserved:true,initial_preserved:true,outputs:result.data.outputs.map(f=>path.basename(f)),paper:result.data.page_size.page_size});
  return {checked_at:new Date().toISOString(),scenario:'Scripted dummy office proposal approval; answers explicitly supplied by test fixture',transport:'actual MCP stdio',steps,passed:true,external_ui_tested:false,figma_import_tested:false};
 }finally{await client.close();}
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const report=await verifyUsageWorkflow(path.join(root,'examples/usage-review'));
 await mkdir(path.join(root,'docs/reviews'),{recursive:true});
 await writeFile(path.join(root,'docs/reviews/usage-verification.json'),JSON.stringify(report,null,2)+'\n');
 process.stdout.write('Office workflow: intake, preferences, initial, invalid revision, corrected revision: PASS\n');
}
