import { spawn } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const sourceRoot=process.env.ISO_INSTALL_SOURCE_ROOT?path.resolve(process.env.ISO_INSTALL_SOURCE_ROOT):root;
const npmCli=process.env.npm_execpath;
if(!npmCli)throw new Error('Run with npm run verify:install.');
const clean=await mkdtemp(path.join(tmpdir(),'office-diagram-install-'));
const commands=[];
async function npm(args){
 process.stdout.write(`Isolated check: npm ${args.join(' ')}\n`);
 const log=await new Promise((resolve,reject)=>{
  // npm 12 exports its script allowance into npm-run children, but forbids
  // carrying that project allowance into a different project. Install scripts
  // remain disabled explicitly by ci --ignore-scripts.
  const env=Object.fromEntries(Object.entries(process.env).filter(([key])=>key.toLowerCase()!=='npm_config_allow_scripts'));
  const child=spawn(process.execPath,[npmCli,...args],{cwd:clean,env,windowsHide:true,stdio:['ignore','pipe','pipe']});let output='';
  child.stdout.on('data',d=>output+=d);child.stderr.on('data',d=>output+=d);child.on('error',reject);
  child.on('exit',code=>code===0?resolve(output):reject(new Error(`npm ${args.join(' ')} failed (${code}): ${output}`)));
 });
 commands.push(args.join(' '));return log;
}
let client;
try{
 for(const file of ['package.json','package-lock.json','tsconfig.json','README.md','README.id.md','CHANGELOG.md','LICENSE','.gitignore'])await cp(path.join(sourceRoot,file),path.join(clean,file));
 for(const folder of ['src','scripts','tests','examples','docs','.github'])await cp(path.join(sourceRoot,folder),path.join(clean,folder),{recursive:true});
 await npm(['ci','--ignore-scripts']);await npm(['run','build']);await npm(['test']);
 const audit=JSON.parse(await npm(['audit','--json']));
 client=new Client({name:'clean-install-verifier',version:'1'});
 const transport=new StdioClientTransport({command:process.execPath,args:[path.join(clean,'dist/index.js')],cwd:clean,stderr:'pipe'});
 await client.connect(transport);
 const expectedPackage=JSON.parse(await readFile(path.join(clean,'package.json'),'utf8'));
 const serverVersion=client.getServerVersion();
 if(serverVersion?.version!==expectedPackage.version)throw new Error('MCP runtime and package version mismatch.');
 const {tools}=await client.listTools();
 if(tools.length!==8||!tools.some(t=>t.name==='generate_erd'))throw new Error('Clean installation tool catalog is incomplete.');
 const spec=JSON.parse(await readFile(path.join(clean,'examples/erd-review/crm-commercial-erd.json'),'utf8'));
 const response=await client.callTool({name:'generate_erd',arguments:{spec,options:{output_dir:path.join(clean,'output'),filename:'INSTALL-TEST'}}});
 const result=JSON.parse(response.content[0].text);
 if(response.isError||!result.geometry_ok||result.outputs.length!==2)throw new Error('Clean installation generation failed.');
 await client.close();client=undefined;
 const {registerMcpConfigs,inspectMcpConfigs}=await import(pathToFileURL(path.join(clean,'scripts/register-global-mcp.mjs')).href);
 const config=path.join(clean,'config','existing.json');await mkdir(path.dirname(config));
 const original=JSON.stringify({setting:'preserve',mcpServers:{other:{command:'other',args:['keep']}}});await writeFile(config,original,'utf8');
 const registered=await registerMcpConfigs([config],path.join(clean,'dist/index.js'));
 const updated=JSON.parse(await readFile(config,'utf8'));
 if(registered.skipped.length||updated.setting!=='preserve'||updated.mcpServers.other.command!=='other'||await readFile(`${config}.bak`,'utf8')!==original)throw new Error('Registration preservation/backup failed.');
 const state=await inspectMcpConfigs([config],path.join(clean,'dist/index.js'));if(!state[0].matchesCheckout)throw new Error('Registered path mismatch.');
 const report={checked_at:new Date().toISOString(),node:process.version,source:sourceRoot===root?'working-tree':'release-archive',commands,server_version:serverVersion.version,tool_count:tools.length,tools:tools.map(t=>t.name).sort(),generation:{notation:result.notation,geometry_ok:result.geometry_ok,output_formats:['svg','html']},registration:{preserves_other_entries:true,backup_matches_original:true,registered_path_matches:true},audit:audit.metadata.vulnerabilities};
 await mkdir(path.join(root,'docs/reviews'),{recursive:true});await writeFile(path.join(root,'docs/reviews/install-verification.json'),JSON.stringify(report,null,2)+'\n');
 process.stdout.write('Fresh installation, build, audit, stdio generation and isolated registration: PASS\n');
}finally{
 if(client)await client.close();
 if(path.dirname(path.resolve(clean))!==path.resolve(tmpdir())||!path.basename(clean).startsWith('office-diagram-install-'))throw new Error('Refusing cleanup outside the owned verification directory.');
 await rm(clean,{recursive:true,force:true});
}
