import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const reportPath=path.join(root,'docs/reviews/artifact-verification.json');
async function walk(folder){
 const result=[];
 for(const entry of await readdir(folder,{withFileTypes:true})){
  const file=path.join(folder,entry.name);
  if(entry.isDirectory())result.push(...await walk(file));
  else if(entry.isFile())result.push(file);
 }
 return result;
}
const files=['README.md','README.id.md','CHANGELOG.md','package.json','package-lock.json'].map(f=>path.join(root,f));
for(const folder of ['src','scripts','tests','examples','docs','.github'])files.push(...await walk(path.join(root,folder)));
const textFiles=files.filter(f=>/\.(?:md|json|ts|mjs|svg|html|yml|yaml)$/.test(f));
const secretPattern=/(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,}|sk-(?:proj-)?[A-Za-z0-9_-]{32,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----)/;
const personalPath=/C:[\\/]Users[\\/]/i;
let links=0,jsonFiles=0;const failures=[];
for(const file of textFiles){
 const source=await readFile(file,'utf8'),relative=path.relative(root,file).replaceAll(path.sep,'/');
 if(secretPattern.test(source))failures.push({file:relative,check:'secret-pattern'});
 if(personalPath.test(source))failures.push({file:relative,check:'personal-path'});
 if(file.endsWith('.json')){try{JSON.parse(source);jsonFiles++;}catch{failures.push({file:relative,check:'json-parse'});}}
 // Check user-facing Markdown; plans/specs may contain illustrative references.
 if(file.endsWith('.md')&&!relative.startsWith('docs/superpowers/')){
  for(const match of source.matchAll(/!?\[[^\]]*\]\(([^)]+)\)/g)){
   const target=match[1].replace(/^<|>$/g,'').split('#')[0];
   if(!target||/^[a-z]+:/i.test(target))continue;
   const resolved=path.resolve(path.dirname(file),decodeURIComponent(target));links++;
   if(resolved===reportPath)continue;
   try{await readFile(resolved);}catch{failures.push({file:relative,check:'local-link',target});}
  }
 }
}
const report={checked_at:new Date().toISOString(),text_files_scanned:textFiles.length,json_files_parsed:jsonFiles,local_markdown_links_checked:links,secret_patterns:'GitHub/OpenAI token shapes and private-key headers',personal_paths:'Windows user home paths',failures,passed:failures.length===0};
await mkdir(path.dirname(reportPath),{recursive:true});await writeFile(reportPath,JSON.stringify(report,null,2)+'\n');
if(failures.length){process.stderr.write(JSON.stringify(failures,null,2)+'\n');process.exitCode=1;}
else process.stdout.write(`Artifacts: PASS (${links} local links, ${jsonFiles} JSON files, ${textFiles.length} text files scanned)\n`);
