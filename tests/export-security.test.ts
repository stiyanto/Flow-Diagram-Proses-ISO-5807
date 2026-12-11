vi.mock('node:fs/promises',async()=>{const actual=await vi.importActual<typeof import('node:fs/promises')>('node:fs/promises');return {...actual,rename:vi.fn(actual.rename)};});
import { mkdtemp, mkdir, readFile, readdir, rename, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { expect, it, vi } from 'vitest';
import { safeArtifactName, writeDiagramOutputs } from '../src/renderer/export.js';

it('normalizes traversal, Windows devices and trailing dots after truncation',()=>{
 expect(safeArtifactName('../CON:secret')).not.toMatch(/[/:\\]/);
 expect(safeArtifactName('CON')).toBe('_CON');
 expect(safeArtifactName('.')).toBe('diagram');
 expect(safeArtifactName('x'.repeat(119)+'.z')).not.toMatch(/[. ]$/);
});
it('writes only selected artifacts inside the chosen directory and refuses symlink targets',async()=>{
 const dir=await mkdtemp(path.join(tmpdir(),'iso-export-'));
 try{
  const files=await writeDiagramOutputs({output_dir:dir,filename:'../test',output_format:'svg'},'Title','<svg/>','HTML');
  expect(files).toHaveLength(1);expect(path.dirname(files[0]!)).toBe(dir);
  expect(await readFile(files[0]!,'utf8')).toBe('<svg/>');
  const target=path.join(dir,'target');await mkdir(target);
  await symlink(target,path.join(dir,'link.svg'),'junction');
  await expect(writeDiagramOutputs({output_dir:dir,filename:'link',output_format:'svg'},'Title','<svg/>','')).rejects.toThrow(/symbolic link/);
 }finally{await rm(dir,{recursive:true,force:true});}
});

it('preserves the existing SVG when the paired HTML destination is rejected',async()=>{
 const dir=await mkdtemp(path.join(tmpdir(),'iso-export-pair-'));
 try{
  await writeFile(path.join(dir,'pair.svg'),'OLD APPROVED SVG');
  await mkdir(path.join(dir,'pair.html'));
  await expect(writeDiagramOutputs({output_dir:dir,filename:'pair',output_format:'both'},'Pair','NEW SVG','NEW HTML')).rejects.toThrow(/non-file/);
  expect(await readFile(path.join(dir,'pair.svg'),'utf8')).toBe('OLD APPROVED SVG');
  expect((await readdir(dir)).sort()).toEqual(['pair.html','pair.svg']);
 }finally{await rm(dir,{recursive:true,force:true});}
});
it('replaces a complete pair without leaving staging or backup files',async()=>{
 const dir=await mkdtemp(path.join(tmpdir(),'iso-export-pair-'));
 try{
  await writeFile(path.join(dir,'pair.svg'),'OLD SVG');await writeFile(path.join(dir,'pair.html'),'OLD HTML');
  await writeDiagramOutputs({output_dir:dir,filename:'pair',output_format:'both'},'Pair','NEW SVG','NEW HTML');
  expect(await readFile(path.join(dir,'pair.svg'),'utf8')).toBe('NEW SVG');
  expect(await readFile(path.join(dir,'pair.html'),'utf8')).toBe('NEW HTML');
  expect((await readdir(dir)).sort()).toEqual(['pair.html','pair.svg']);
 }finally{await rm(dir,{recursive:true,force:true});}
});

it('rolls back a committed SVG when committing the paired HTML fails',async()=>{
 const actual=await vi.importActual<typeof import('node:fs/promises')>('node:fs/promises');
 for(const existingSvg of [false,true]){
  const dir=await mkdtemp(path.join(tmpdir(),'iso-export-rollback-'));
  try{
   if(existingSvg)await writeFile(path.join(dir,'pair.svg'),'OLD SVG');
   await writeFile(path.join(dir,'pair.html'),'OLD HTML');
   vi.mocked(rename).mockImplementation(async(source,destination)=>{
    if(String(source).endsWith('.html.tmp'))throw Object.assign(new Error('Simulated HTML commit failure'),{code:'EIO'});
    return actual.rename(source,destination);
   });
   await expect(writeDiagramOutputs({output_dir:dir,filename:'pair',output_format:'both'},'Pair','NEW SVG','NEW HTML')).rejects.toThrow('Simulated HTML commit failure');
   expect(await readFile(path.join(dir,'pair.html'),'utf8')).toBe('OLD HTML');
   if(existingSvg)expect(await readFile(path.join(dir,'pair.svg'),'utf8')).toBe('OLD SVG');
   expect((await readdir(dir)).sort()).toEqual(existingSvg?['pair.html','pair.svg']:['pair.html']);
  }finally{vi.mocked(rename).mockImplementation(actual.rename);await rm(dir,{recursive:true,force:true});}
 }
});
