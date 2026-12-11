import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const client = new Client({ name: 'office-diagram-test-client', version: '1.0.0' });
let transport: StdioClientTransport;
let outputDir = '';

describe('MCP stdio server', () => {
  beforeAll(async () => {
    transport = new StdioClientTransport({
      command: process.execPath,
      args: [path.join(root, 'dist', 'index.js')],
      cwd: root,
      stderr: 'pipe',
    });
    await client.connect(transport);
    outputDir = await mkdtemp(path.join(tmpdir(), 'office-diagram-mcp-'));
  });

  afterAll(async () => {
    await client.close();
    if (outputDir) await rm(outputDir, { recursive: true, force: true });
  });

  it('exposes all tools and validates/templates/generates files over stdio', async () => {
    const { tools } = await client.listTools();
    expect(tools.map((tool) => tool.name).sort()).toEqual([
      'generate_erd', 'generate_flowchart', 'generate_sequence_diagram', 'generate_system_architecture', 'get_flowchart_brief', 'get_flowchart_template', 'list_iso_symbols', 'validate_flowchart',
    ]);

    expect(client.getInstructions()).toContain('get_flowchart_brief');
    const brief=await client.callTool({name:'get_flowchart_brief',arguments:{chart_mode:'business',page_size:'A3-portrait',color_profile:'C'}});
    expect(brief.isError).not.toBe(true);
    const intake=JSON.parse(brief.content[0]!.type==='text'?brief.content[0]!.text:'{}');
    expect(intake.questions).toEqual([]);
    expect(intake.generation_options.custom_theme.stroke).toBe('#52745A');

    const template = await client.callTool({ name: 'get_flowchart_template', arguments: { name: 'iso9001_sop_swimlane' } });
    expect(template.isError).not.toBe(true);
    const templateSpec = JSON.parse(template.content[0]!.type === 'text' ? template.content[0]!.text : '{}');

    const symbols = await client.callTool({ name: 'list_iso_symbols', arguments: { chart_type: 'business_process' } });
    expect(symbols.isError).not.toBe(true);
    expect(JSON.parse(symbols.content[0]!.type === 'text' ? symbols.content[0]!.text : '[]').length).toBeGreaterThan(0);

    const validation = await client.callTool({ name: 'validate_flowchart', arguments: { spec: templateSpec } });
    expect(JSON.parse(validation.content[0]!.type === 'text' ? validation.content[0]!.text : '{}').valid).toBe(true);

    const generated = await client.callTool({
      name: 'generate_flowchart',
      arguments: { spec: templateSpec, options: { ...intake.generation_options, output_dir: outputDir, filename: 'SOP-TEST' } },
    });
    expect(generated.isError).not.toBe(true);
    const result = JSON.parse(generated.content[0]!.type === 'text' ? generated.content[0]!.text : '{}');
    expect(result.outputs).toHaveLength(2);
    const svg = await readFile(path.join(outputDir, 'SOP-TEST.svg'), 'utf8');
    const html = await readFile(path.join(outputDir, 'SOP-TEST.html'), 'utf8');
    expect(svg).toContain('#52745A');
    expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(html).toContain('Download SVG');
  });

  it('generates architecture through stdio with safe filenames and a separate notation',async()=>{
    const brief=await client.callTool({name:'get_flowchart_brief',arguments:{chart_mode:'architecture',architecture_level:'container',page_size:'A3-portrait',color_profile:'A'}});
    expect(brief.isError).not.toBe(true);
    const intake=JSON.parse(brief.content[0]!.type==='text'?brief.content[0]!.text:'{}');
    expect(intake.generation_tool).toBe('generate_system_architecture');
    const spec=JSON.parse(await readFile(path.join(root,'examples/architecture-review/crm-container.json'),'utf8'));
    spec.title='CRM <script>bad()</script>';
    const generated=await client.callTool({name:intake.generation_tool,arguments:{spec,options:{...intake.generation_options,output_dir:outputDir,filename:'../ARCH:TEST'}}});
    expect(generated.isError).not.toBe(true);
    const result=JSON.parse(generated.content[0]!.type==='text'?generated.content[0]!.text:'{}');
    expect(result.notation).toBe('C4-inspired');
    expect(result.geometry_ok).toBe(true);
    expect(result.outputs).toHaveLength(2);
    for(const file of result.outputs)expect(path.dirname(file)).toBe(outputDir);
    const svg=await readFile(result.outputs[0],'utf8');
    expect(svg).toContain('architecture-system-boundary');
    expect(svg).not.toContain('<script>');
    expect(svg).not.toMatch(/<foreignObject|<marker|<filter/);
  });

  it('generates Deployment with nested placement and an on-image key over stdio',async()=>{
    const brief=await client.callTool({name:'get_flowchart_brief',arguments:{chart_mode:'architecture',architecture_level:'deployment',page_size:'A3-portrait',color_profile:'A'}});
    const intake=JSON.parse(brief.content[0]!.type==='text'?brief.content[0]!.text:'{}');
    expect(intake.architecture_settings.level).toBe('deployment');
    const spec=JSON.parse(await readFile(path.join(root,'examples/architecture-review/crm-deployment.json'),'utf8'));
    const response=await client.callTool({name:intake.generation_tool,arguments:{spec,options:{...intake.generation_options,output_dir:outputDir,filename:'DEPLOYMENT-TEST'}}});
    expect(response.isError).not.toBe(true);
    const result=JSON.parse(response.content[0]!.type==='text'?response.content[0]!.text:'{}');
    expect(result.level).toBe('deployment');
    expect(result.geometry_ok).toBe(true);
    const svg=await readFile(result.outputs[0],'utf8');
    expect(svg).toContain('architecture-key');
    expect(svg).toContain('[environment]');
    expect(svg).toContain('[deployment node]');
    expect(svg).toContain('Instance of: worker');
  });

  it('generates a single-container Component view through stdio',async()=>{
    const brief=await client.callTool({name:'get_flowchart_brief',arguments:{chart_mode:'architecture',architecture_level:'component',page_size:'A3-portrait',color_profile:'A'}});
    const intake=JSON.parse(brief.content[0]!.type==='text'?brief.content[0]!.text:'{}');
    expect(intake.architecture_settings.level).toBe('component');
    const spec=JSON.parse(await readFile(path.join(root,'examples/architecture-review/crm-component.json'),'utf8'));
    const response=await client.callTool({name:intake.generation_tool,arguments:{spec,options:{...intake.generation_options,output_dir:outputDir,filename:'COMPONENT-TEST'}}});
    expect(response.isError).not.toBe(true);
    const result=JSON.parse(response.content[0]!.type==='text'?response.content[0]!.text:'{}');
    expect(result.level).toBe('component');
    expect(result.geometry_ok).toBe(true);
    const svg=await readFile(result.outputs[0],'utf8');
    expect(svg).toContain('architecture-container-boundary');
    expect(svg).toContain('[component]');
    expect(svg).toContain('bukan urutan eksekusi');
  });

  it('generates Sequence with explicit replies over stdio and keeps paths contained',async()=>{
    const brief=await client.callTool({name:'get_flowchart_brief',arguments:{chart_mode:'sequence',page_size:'A3-landscape',color_profile:'A'}});
    const intake=JSON.parse(brief.content[0]!.type==='text'?brief.content[0]!.text:'{}');
    expect(intake.generation_tool).toBe('generate_sequence_diagram');
    const spec=JSON.parse(await readFile(path.join(root,'examples/sequence-review/crm-proposal-sequence.json'),'utf8'));
    const response=await client.callTool({name:intake.generation_tool,arguments:{spec,options:{...intake.generation_options,output_dir:outputDir,filename:'../TRACE:TEST'}}});
    expect(response.isError).not.toBe(true);
    const result=JSON.parse(response.content[0]!.type==='text'?response.content[0]!.text:'{}');
    expect(result.geometry_ok).toBe(true);
    expect(result.notation).toContain('UML-inspired Sequence');
    for(const file of result.outputs)expect(path.dirname(file)).toBe(outputDir);
    const svg=await readFile(result.outputs[0],'utf8');
    expect(svg).toContain('sequence-lifelines');
    expect(svg).toContain('data-kind="return"');
    expect(await readFile(result.outputs[1],'utf8')).toContain('Download SVG');
  });
  it('generates ERD over stdio and rejects a mismatched foreign key',async()=>{
    const spec=JSON.parse(await readFile(path.join(root,'examples/erd-review/crm-commercial-erd.json'),'utf8'));
    const response=await client.callTool({name:'generate_erd',arguments:{spec,options:{output_dir:outputDir,filename:'ERD-TEST'}}});
    expect(response.isError).not.toBe(true);
    const result=JSON.parse(response.content[0]!.type==='text'?response.content[0]!.text:'{}');
    expect(result.geometry_ok).toBe(true);expect(result.notation).toBe("Crow's Foot ERD");
    expect(await readFile(result.outputs[0],'utf8')).toContain('erd-entities');
    spec.relationships[0].parent.column='missing';
    const invalid=await client.callTool({name:'generate_erd',arguments:{spec}});
    expect(invalid.isError).toBe(true);
  });

  it('preserves valid Unicode text in both inline and saved SVG',async()=>{
    const spec={chart_type:'system_flowchart',title:'Unicode boundary',nodes:[{id:'node',symbol:'process',label:'a'.repeat(19)+'😀'}],edges:[]};
    const response=await client.callTool({name:'generate_flowchart',arguments:{spec,options:{output_dir:outputDir,filename:'unicode',return_inline:true}}});
    expect(response.isError).not.toBe(true);
    const result=JSON.parse(response.content[0]!.type==='text'?response.content[0]!.text:'{}');
    expect(result.svg).toContain('😀');
    expect(Buffer.from(result.svg).toString('utf8')).toBe(result.svg);
    expect(await readFile(path.join(outputDir,'unicode.svg'),'utf8')).toBe(result.svg);
  });
  it('keeps the approved SVG when a paired export fails through stdio',async()=>{
    await writeFile(path.join(outputDir,'pair.svg'),'OLD APPROVED SVG');await mkdir(path.join(outputDir,'pair.html'));
    const spec={chart_type:'system_flowchart',title:'Pair',nodes:[{id:'node',symbol:'process',label:'Proses'}],edges:[]};
    const response=await client.callTool({name:'generate_flowchart',arguments:{spec,options:{output_dir:outputDir,filename:'pair'}}});
    expect(response.isError).toBe(true);expect(await readFile(path.join(outputDir,'pair.svg'),'utf8')).toBe('OLD APPROVED SVG');
  });

});
