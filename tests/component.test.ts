import { readFile } from 'node:fs/promises';
import { expect, it } from 'vitest';
import { ArchitectureSpecSchema } from '../src/architecture/schema.js';
import { generateArchitecture } from '../src/architecture/generate.js';
import { resolveTheme } from '../src/themes/presets.js';
import { getFlowchartBrief } from '../src/workflow/brief.js';

const fixture=JSON.parse(await readFile(new URL('../examples/architecture-review/crm-component.json',import.meta.url),'utf8'));

it('accepts a single-container component model and rejects ambiguous scope',()=>{
 expect(ArchitectureSpecSchema.safeParse(fixture).success).toBe(true);
 for(const mutate of [
  (s:any)=>delete s.container_ref,
  (s:any)=>delete s.container_technology,
  (s:any)=>delete s.boundary,
  (s:any)=>s.boundary.node_ids.push('db'),
  (s:any)=>s.boundary.node_ids=s.boundary.node_ids.filter((id:string)=>id!=='policy'),
  (s:any)=>delete s.nodes[1].technology,
  (s:any)=>delete s.nodes[1].description,
  (s:any)=>delete s.relationships[1].technology,
  (s:any)=>s.nodes[1].external=true,
  (s:any)=>s.container_ref='proposal',
  (s:any)=>delete s.nodes[7].technology,
  (s:any)=>s.level='container',
 ]){const spec=structuredClone(fixture);mutate(spec);expect(ArchitectureSpecSchema.safeParse(spec).success).toBe(false);}
});

it('generates components inside one container boundary with supporting stores outside',async()=>{
 const spec=ArchitectureSpecSchema.parse(fixture),result=await generateArchitecture(spec,resolveTheme('corporate'));
 expect(result.geometry).toEqual({ok:true,warnings:[]});
 expect(result.groups).toHaveLength(1);
 expect(result.groups[0]!.kind).toBe('container boundary');
 expect(result.svg).toContain('Component view');
 expect(result.svg).toContain('[component]');
 expect(result.svg).toContain('architecture-key');
 const group=result.groups[0]!;
 for(const node of result.layout.nodes){
  const inside=node.x>=group.x&&node.y>=group.y+64&&node.x+node.width<=group.x+group.width&&node.y+node.height<=group.y+group.height;
  expect(inside).toBe(spec.boundary!.node_ids.includes(node.id));
 }
});

it('offers Component intake and asks which container is being decomposed',()=>{
 const brief=getFlowchartBrief({chart_mode:'architecture'});
 expect(brief.questions.find(q=>q.id==='architecture_level')!.options.map(o=>o.value)).toContain('component');
 const ready=getFlowchartBrief({chart_mode:'architecture',architecture_level:'component',page_size:'A3-portrait',color_profile:'A'});
 expect(ready.preferences_complete).toBe(true);
 expect(ready.architecture_settings?.level).toBe('component');
 expect(ready.process_questions.join(' ')).toContain('Container aplikasi mana');
});
