import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const serverPath=path.join(root,'dist','index.js');
const home=os.homedir(),appdata=process.env.APPDATA??path.join(home,'AppData','Roaming');
const defaults=[
 path.join(home,'.gemini','settings.json'),
 path.join(home,'.claude.json'),
 path.join(appdata,'Claude','claude_desktop_config.json'),
 path.join(home,'.gemini','antigravity','mcp','mcp_config.json'),
];
export async function registerMcpConfigs(targets=defaults,executable=serverPath){
 const updated=[],skipped=[];
 for(const file of targets){
  let config={};
  try{const raw=await readFile(file,'utf8');if(raw.trim())config=JSON.parse(raw);}
  catch(error){if(error?.code!=='ENOENT'){skipped.push({path:file,reason:`Cannot read or parse: ${error.message}`});continue;}}
  if(!config||typeof config!=='object'||Array.isArray(config)){skipped.push({path:file,reason:'Root JSON value must be an object.'});continue;}
  if(config.mcpServers!==undefined&&(!config.mcpServers||typeof config.mcpServers!=='object'||Array.isArray(config.mcpServers))){skipped.push({path:file,reason:'mcpServers must be an object.'});continue;}
  const next={...config,mcpServers:{...(config.mcpServers??{}), 'iso-flowchart':{command:process.execPath,args:[executable]}}};
  await mkdir(path.dirname(file),{recursive:true});
  try{await readFile(file);await copyFile(file,`${file}.bak`)}catch(error){if(error?.code!=='ENOENT')throw error;}
  await writeFile(file,`${JSON.stringify(next,null,2)}\n`,'utf8');updated.push(file);
 }
 return{updated,skipped};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const result=await registerMcpConfigs();process.stdout.write(`${JSON.stringify(result,null,2)}\n`);
}
