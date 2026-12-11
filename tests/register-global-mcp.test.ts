import { describe, expect, it } from 'vitest';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { registerMcpConfigs, inspectMcpConfigs } from '../scripts/register-global-mcp.mjs';

describe('global MCP config registration', () => {
  it('preserves entries, backs up existing JSON, and creates missing config files', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'iso-flowchart-config-test-'));
    const existing = path.join(root, 'existing.json');
    const missing = path.join(root, 'nested', 'missing.json');
    const original = JSON.stringify({ mcpServers: { other: { command: 'node', args: ['other.js'] } }, setting: true }, null, 2);
    try {
      await writeFile(existing, original, 'utf8');
      const result = await registerMcpConfigs([existing, missing], 'C:/test/dist/index.js');
      const updated = JSON.parse(await readFile(existing, 'utf8'));
      expect(result.updated).toEqual([existing, missing]);
      expect(result.skipped).toEqual([]);
      expect(await readFile(`${existing}.bak`, 'utf8')).toBe(original);
      expect(updated.setting).toBe(true);
      expect(updated.mcpServers.other.command).toBe('node');
      expect(updated.mcpServers['iso-flowchart'].args).toEqual(['C:/test/dist/index.js']);
      expect(JSON.parse(await readFile(missing, 'utf8')).mcpServers['iso-flowchart'].args).toEqual(['C:/test/dist/index.js']);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it('skips malformed configuration instead of overwriting it', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'iso-flowchart-config-test-'));
    const malformed = path.join(root, 'broken.json');
    try {
      await writeFile(malformed, '{broken', 'utf8');
      const result = await registerMcpConfigs([malformed], 'C:/test/dist/index.js');
      expect(result.updated).toEqual([]);
      expect(result.skipped).toHaveLength(1);
      expect(await readFile(malformed, 'utf8')).toBe('{broken');
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it('accepts UTF-8 BOM and preserves the original backup on repeated registration',async()=>{
    const dir=await mkdtemp(path.join(tmpdir(),'iso-flowchart-config-'));
    try{
      const file=path.join(dir,'bom.json'),original='\uFEFF'+JSON.stringify({flag:'keep',mcpServers:{other:{command:'other'}}});
      await writeFile(file,original,'utf8');await registerMcpConfigs([file],'C:/test/index.js');await registerMcpConfigs([file],'C:/test/index.js');
      expect(await readFile(`${file}.bak`,'utf8')).toBe(original);
      expect(JSON.parse(await readFile(file,'utf8')).flag).toBe('keep');
      expect((await inspectMcpConfigs([file],'C:/test/index.js'))[0].matchesCheckout).toBe(true);
    }finally{await rm(dir,{recursive:true,force:true});}
  });
  it('does not report a matching checkout when the executable is different',async()=>{
    const dir=await mkdtemp(path.join(tmpdir(),'iso-flowchart-config-'));
    try{
      const file=path.join(dir,'wrong-command.json');
      await writeFile(file,JSON.stringify({mcpServers:{'iso-flowchart':{command:'unrelated-program',args:['C:/test/index.js']}}}));
      expect((await inspectMcpConfigs([file],'C:/test/index.js'))[0].matchesCheckout).toBe(false);
    }finally{await rm(dir,{recursive:true,force:true});}
  });

});
