import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, lstat, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const pkg=JSON.parse(await readFile(path.join(root,'package.json'),'utf8'));
if(!/^\d+\.\d+\.\d+$/.test(pkg.version))throw new Error('Expected a stable numeric release version.');
const lock=JSON.parse(await readFile(path.join(root,'package-lock.json'),'utf8'));
if(lock.version!==pkg.version||lock.packages[''].version!==pkg.version||pkg.license!=='Apache-2.0')throw new Error('Release version/license metadata mismatch.');
if(process.platform!=='win32')throw new Error('Source ZIP preparation currently uses Windows PowerShell.');
const name=`office-diagram-${pkg.version}`,out=path.join(root,'release');
const temporary=await mkdtemp(path.join(tmpdir(),'iso-release-'));
const stage=path.join(temporary,name),zip=path.join(out,`${name}.zip`);
const forbidden=/(?:^|\/)(?:AGENTS\.md|CLAUDE\.md|\.env(?:\..*)?|node_modules|dist|\.git)(?:\/|$)|\.(?:pdf|skill|log|bak)$/i;
const files=[];
async function collect(relative){
 const absolute=path.join(root,relative),stat=await lstat(absolute);
 if(stat.isSymbolicLink())throw new Error(`Symlink not allowed in release: ${relative}`);
 if(stat.isDirectory()){for(const entry of await readdir(absolute))await collect(`${relative}/${entry}`);return;}
 if(forbidden.test(relative))throw new Error(`Private/reference artifact in source release: ${relative}`);
 if(!['LICENSE','NOTICE','.gitignore'].includes(relative)&&! /\.(?:ts|mjs|md|json|html|svg|png|jpe?g|yml|yaml)$/.test(relative))throw new Error(`Unexpected source release file type: ${relative}`);
 if(!stat.isFile())throw new Error(`Non-file release entry: ${relative}`);
 files.push(relative);
}
function powershell(script,env){return new Promise((resolve,reject)=>{
 const child=spawn('powershell.exe',['-NoProfile','-NonInteractive','-Command',script],{env:{...process.env,...env},windowsHide:true,stdio:['ignore','pipe','pipe']});let log='';
 child.stdout.on('data',d=>log+=d);child.stderr.on('data',d=>log+=d);child.on('error',reject);child.on('exit',code=>code===0?resolve(log):reject(new Error(log)));
});}
try{
 for(const file of ['README.md','README.id.md','LICENSE','NOTICE','CONTRIBUTING.md','SECURITY.md','CHANGELOG.md','package.json','package-lock.json','tsconfig.json','.gitignore'])await collect(file);
 for(const folder of ['src','scripts','tests','examples','docs','.github'])await collect(folder);
 files.sort();await mkdir(stage,{recursive:true});const entries=[];
 for(const file of files){
  const bytes=await readFile(path.join(root,file));
  await mkdir(path.dirname(path.join(stage,file)),{recursive:true});await cp(path.join(root,file),path.join(stage,file));
  entries.push({path:file,size:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});
 }
 await writeFile(path.join(stage,'RELEASE-MANIFEST.json'),JSON.stringify({name:pkg.name,version:pkg.version,license:pkg.license,distribution:'source; npm ci and build required',files:entries},null,2)+'\n');
 await mkdir(out,{recursive:true});
 await powershell(`$ErrorActionPreference='Stop'; Compress-Archive -LiteralPath $env:ISO_RELEASE_STAGE -DestinationPath $env:ISO_RELEASE_ZIP -Force`,{ISO_RELEASE_STAGE:stage,ISO_RELEASE_ZIP:zip});
 // Verify archive membership and every payload hash against its internal manifest.
 await powershell(`$ErrorActionPreference='Stop'; Add-Type -AssemblyName System.IO.Compression.FileSystem; $archive=[IO.Compression.ZipFile]::OpenRead($env:ISO_RELEASE_ZIP); try { $prefix=$env:ISO_RELEASE_NAME+'/'; $reader=[IO.StreamReader]::new($archive.GetEntry($prefix+'RELEASE-MANIFEST.json').Open()); try { $manifest=$reader.ReadToEnd() | ConvertFrom-Json } finally { $reader.Dispose() }; $payload=@($archive.Entries | Where-Object { -not $_.FullName.EndsWith('/') }); if($payload.Count -ne $manifest.files.Count+1){throw 'Unexpected archive membership'}; foreach($file in $manifest.files){$entry=$archive.GetEntry($prefix+$file.path); if(-not $entry){throw 'Missing source file'}; $stream=$entry.Open(); $hash=[Security.Cryptography.SHA256]::Create(); try {$actual=([BitConverter]::ToString($hash.ComputeHash($stream))).Replace('-','').ToLowerInvariant(); if($actual -ne $file.sha256){throw 'Archive payload hash mismatch'}} finally {$stream.Dispose();$hash.Dispose()}} } finally {$archive.Dispose()}`,{ISO_RELEASE_ZIP:zip,ISO_RELEASE_NAME:name});
 const checksum=createHash('sha256').update(await readFile(zip)).digest('hex');
 await writeFile(`${zip}.sha256`,`${checksum}  ${path.basename(zip)}\n`);
 process.stdout.write(`Source archive and internal manifest verified: release/${name}.zip (${entries.length} files)\nSHA256: ${checksum}\n`);
}finally{
 if(path.dirname(path.resolve(temporary))!==path.resolve(tmpdir())||!path.basename(temporary).startsWith('iso-release-'))throw new Error('Unsafe release cleanup path.');
 await rm(temporary,{recursive:true,force:true});
}
