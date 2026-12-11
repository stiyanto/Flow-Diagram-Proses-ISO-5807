import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const manualAcceptance=JSON.parse(await readFile(path.join(root,'docs/reviews/manual-acceptance.json'),'utf8'));
const pkg=JSON.parse(await readFile(path.join(root,'package.json'),'utf8'));
if(!/^\d+\.\d+\.\d+$/.test(pkg.version))throw new Error('Invalid source package version.');
if(!process.env.npm_execpath||process.platform!=='win32')throw new Error('Use npm run verify:release on Windows.');
const name=`Flow-Diagram-Proses-ISO-5807-${pkg.version}`,archive=path.join(root,'release',`${name}.zip`);
const checksum=createHash('sha256').update(await readFile(archive)).digest('hex');
const sidecar=(await readFile(`${archive}.sha256`,'utf8')).trim().split(/\s+/);
if(sidecar[0]!==checksum||sidecar[1]!==`${name}.zip`)throw new Error('Release ZIP checksum/name mismatch.');
const temporary=await mkdtemp(path.join(tmpdir(),'iso-zip-acceptance-'));
function run(command,args,env={}){return new Promise((resolve,reject)=>{
 const child=spawn(command,args,{cwd:root,env:{...process.env,...env},windowsHide:true,stdio:'inherit'});
 child.on('error',reject);child.on('exit',code=>code===0?resolve():reject(new Error(`Source ZIP verification process failed (${code}).`)));
});}
try{
 // The fixed local release archive is checksum-checked before extraction. Reject
 // unexpected roots and traversal even though it was built by release:prepare.
 await run('powershell.exe',['-NoProfile','-NonInteractive','-Command',`$ErrorActionPreference='Stop'; Add-Type -AssemblyName System.IO.Compression.FileSystem; $zip=[IO.Compression.ZipFile]::OpenRead($env:ISO_VERIFY_ZIP); try { foreach($entry in $zip.Entries){if(-not $entry.FullName.StartsWith($env:ISO_VERIFY_PREFIX,[StringComparison]::Ordinal) -or $entry.FullName.Contains('\\') -or $entry.FullName.Split('/') -contains '..'){throw 'Unsafe source ZIP path'}} } finally {$zip.Dispose()}; [IO.Compression.ZipFile]::ExtractToDirectory($env:ISO_VERIFY_ZIP,$env:ISO_VERIFY_DEST)`],{ISO_VERIFY_ZIP:archive,ISO_VERIFY_PREFIX:`${name}/`,ISO_VERIFY_DEST:temporary});
 const extracted=path.join(temporary,name);
 const archivedPackage=JSON.parse(await readFile(path.join(extracted,'package.json'),'utf8'));
 const manifest=JSON.parse(await readFile(path.join(extracted,'RELEASE-MANIFEST.json'),'utf8'));
 if(archivedPackage.name!==pkg.name||archivedPackage.version!==pkg.version||manifest.version!==pkg.version)throw new Error('Source ZIP metadata/version mismatch.');
 await run(process.execPath,[process.env.npm_execpath,'run','verify:install'],{ISO_INSTALL_SOURCE_ROOT:extracted});
 // Attest to the exact bytes checked at start, refusing a changed archive.
 if(createHash('sha256').update(await readFile(archive)).digest('hex')!==checksum)throw new Error('Source ZIP changed during verification.');
 await writeFile(path.join(root,'release',`acceptance-${pkg.version}.json`),JSON.stringify({checked_at:new Date().toISOString(),version:pkg.version,archive:`${name}.zip`,sha256:checksum,checksum_matches:true,source_installation:'passed',suite_from_snapshot:'passed',hosted_ci:process.env.GITHUB_ACTIONS==='true'?'running_in_actions':'not_run_here',...(process.env.GITHUB_ACTIONS==='true'?{actions_run_url:`${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`} :{}),figma_import:manualAcceptance.figma?.status==='passed'?'passed_user_report':'pending_manual',manual_acceptance:'docs/reviews/manual-acceptance.json',client_ui:'pending_manual'},null,2)+'\n');
 process.stdout.write(`Exact source ZIP installation and snapshot tests: PASS (${pkg.version})\n`);
}finally{
 if(path.dirname(path.resolve(temporary))!==path.resolve(tmpdir())||!path.basename(temporary).startsWith('iso-zip-acceptance-'))throw new Error('Unsafe ZIP acceptance cleanup.');
 await rm(temporary,{recursive:true,force:true});
}
