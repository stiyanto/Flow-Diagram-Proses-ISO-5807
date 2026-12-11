import { expect, it } from 'vitest';
import { ArchitectureSpecSchema } from '../src/architecture/schema.js';
import { generateArchitecture } from '../src/architecture/generate.js';
import { resolveTheme } from '../src/themes/presets.js';
import { readFile } from 'node:fs/promises';
import { getFlowchartBrief } from '../src/workflow/brief.js';

const context={title:'CRM',level:'context',nodes:[{id:'staff',kind:'person',name:'Staff'},{id:'crm',kind:'system',name:'CRM'}],relationships:[{id:'use',source:'staff',target:'crm',label:'Uses'}]};
it('generates context with escaped text and explicit element types',async()=>{
 const spec=ArchitectureSpecSchema.parse({...context,title:'CRM <test>',nodes:[context.nodes[0],{...context.nodes[1],name:'CRM <script>alert(1)</script>'}]});
 const result=await generateArchitecture(spec,resolveTheme('corporate'));
 expect(result.geometry.ok).toBe(true);
 expect(result.svg).toContain('CRM &lt;test&gt;');
 expect(result.svg).not.toContain('<script>');
 expect(result.svg).toContain('[system]');
 expect(result.svg).toContain('System context');
 expect(result.svg).not.toContain('architecture-system-boundary');
});

it('resolves compound edge coordinates and contains CRM internal nodes',async()=>{
 const spec=ArchitectureSpecSchema.parse(JSON.parse(await readFile(new URL('../examples/architecture-review/crm-container.json',import.meta.url),'utf8')));
 const result=await generateArchitecture(spec,resolveTheme('corporate'));
 expect(result.geometry).toEqual({ok:true,warnings:[]});
 expect(result.svg).toContain('architecture-system-boundary');
 expect(result.svg).not.toContain('\uFFFD');
 const boundary=result.boundary!;
 for(const node of result.layout.nodes){
  const inside=node.x>=boundary.x&&node.y>=boundary.y+64&&node.x+node.width<=boundary.x+boundary.width&&node.y+node.height<=boundary.y+boundary.height;
  expect(inside).toBe(spec.boundary!.node_ids.includes(node.id));
 }
 expect(result.layout.edges).toHaveLength(spec.relationships.length);
 expect(result.layout.edges.find(e=>e.id==='r5')!.points).toHaveLength(2);
});

it('asks architecture level once and selects the separate architecture tool',()=>{
 expect(getFlowchartBrief().questions[0]!.options.map(o=>o.value)).toContain('architecture');
 const pending=getFlowchartBrief({chart_mode:'architecture',page_size:'A3-portrait',color_profile:'A'});
 expect(pending.questions.map(q=>q.id)).toEqual(['architecture_level']);
 const ready=getFlowchartBrief({chart_mode:'architecture',architecture_level:'container',page_size:'A3-portrait',color_profile:'A'});
 expect(ready.preferences_complete).toBe(true);
 expect(ready.generation_tool).toBe('generate_system_architecture');
 expect(ready.architecture_settings?.level).toBe('container');
 expect(ready.generation_options.strict_iso).toBeUndefined();
});
it('validates context and rejects unresolved or duplicate IDs',()=>{
 expect(ArchitectureSpecSchema.safeParse(context).success).toBe(true);
 expect(ArchitectureSpecSchema.safeParse({...context,nodes:[...context.nodes,context.nodes[0]]}).success).toBe(false);
 expect(ArchitectureSpecSchema.safeParse({...context,relationships:[{id:'bad',source:'staff',target:'missing',label:'Uses'}]}).success).toBe(false);
});
it('separates context notation from container boundaries and rejects external members',()=>{
 expect(ArchitectureSpecSchema.safeParse({...context,nodes:[{id:'db',kind:'datastore',name:'DB'}]}).success).toBe(false);
 expect(ArchitectureSpecSchema.safeParse({...context,level:'container'}).success).toBe(false);
 expect(ArchitectureSpecSchema.safeParse({...context,level:'container',boundary:{name:'CRM',node_ids:['staff']}}).success).toBe(false);
 expect(ArchitectureSpecSchema.safeParse({...context,level:'container',boundary:{name:'CRM',node_ids:['crm']}}).success).toBe(true);
});
