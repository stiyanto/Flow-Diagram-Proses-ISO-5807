import { access, copyFile, lstat, mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const serverPath=path.join(root,'dist','index.js');
const home=os.homedir(),appdata=process.env.APPDATA??path.join(home,'AppData','Roaming');
const claudeConfigs=[path.join(home,'.claude.json'),...(process.env.CLAUDE_CONFIG_DIR?[path.join(process.env.CLAUDE_CONFIG_DIR,'.claude.json')]:[])];
const defaults=[
 path.join(home,'.gemini','settings.json'),
 ...new Set(claudeConfigs),
 path.join(appdata,'Claude','claude_desktop_config.json'),
 path.join(home,'.gemini','antigravity','mcp','mcp_config.json'),
];
const serverKey='office-diagram',legacyKey='iso-flowchart';
const pointsToCheckout=(entry,executable)=>typeof entry?.command==='string'&&path.resolve(entry.command)===path.resolve(process.execPath)&&Array.isArray(entry.args)&&entry.args.length===1&&typeof entry.args[0]==='string'&&path.resolve(entry.args[0])===path.resolve(executable);
export async function registerMcpConfigs(targets=defaults,executable=serverPath){
 const updated=[],skipped=[];
 for(const file of targets){
  let config={};
  try{if((await lstat(file)).isSymbolicLink()){skipped.push({path:file,reason:'Refusing to replace a symlink configuration.'});continue;}const raw=(await readFile(file,'utf8')).replace(/^\uFEFF/,'');if(raw.trim())config=JSON.parse(raw);}
  catch(error){if(error?.code!=='ENOENT'){skipped.push({path:file,reason:`Cannot read or parse: ${error.message}`});continue;}}
  if(!config||typeof config!=='object'||Array.isArray(config)){skipped.push({path:file,reason:'Root JSON value must be an object.'});continue;}
  if(config.mcpServers!==undefined&&(!config.mcpServers||typeof config.mcpServers!=='object'||Array.isArray(config.mcpServers))){skipped.push({path:file,reason:'mcpServers must be an object.'});continue;}
  const servers={...(config.mcpServers??{})};if(pointsToCheckout(servers[legacyKey],executable))delete servers[legacyKey];
  const next={...config,mcpServers:{...servers,[serverKey]:{command:process.execPath,args:[executable]}}};
  await mkdir(path.dirname(file),{recursive:true});
  try{await access(file);let backup=`${file}.bak`;for(let attempt=0;;attempt++){try{await copyFile(file,backup,constants.COPYFILE_EXCL);break;}catch(error){if(error?.code!=='EEXIST')throw error;backup=`${file}.bak.${Date.now()}.${attempt}`;}}}catch(error){if(error?.code!=='ENOENT')throw error;}
  const temporary=`${file}.tmp.${randomUUID()}`;
  try{await writeFile(temporary,`${JSON.stringify(next,null,2)}\n`,{encoding:'utf8',flag:'wx'});await rename(temporary,file);}finally{try{await unlink(temporary);}catch(error){if(error?.code!=='ENOENT')throw error;}}
  updated.push(file);
 }
 return{updated,skipped};
}
export async function inspectMcpConfigs(targets=defaults,executable=serverPath){
 const states=[];
 for(const file of targets){
  try{const config=JSON.parse((await readFile(file,'utf8')).replace(/^\uFEFF/,'')),entry=config?.mcpServers?.[serverKey];
   states.push({path:file,exists:true,registered:Boolean(entry),matchesCheckout:pointsToCheckout(entry,executable),legacyRegistered:Boolean(config?.mcpServers?.[legacyKey])});
  }catch(error){states.push({path:file,exists:error?.code!=='ENOENT',registered:false,matchesCheckout:false,legacyRegistered:false});}
 }
 return states;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 await access(serverPath);
 const result=process.argv.includes('--check')?await inspectMcpConfigs():await registerMcpConfigs();process.stdout.write(`${JSON.stringify(result,null,2)}\n`);
 if(!Array.isArray(result)&&result.skipped.length)process.exitCode=1;
}
