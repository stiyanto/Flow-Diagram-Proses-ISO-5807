import { readFile } from 'node:fs/promises';
import { expect, it } from 'vitest';
import { ErdSpecSchema } from '../src/erd/schema.js';
import { crowFoot, renderErd } from '../src/erd/render.js';
import { resolveTheme } from '../src/themes/presets.js';
import { COLOR_PROFILES } from '../src/workflow/brief.js';
import { getFlowchartBrief } from '../src/workflow/brief.js';
const fixture=JSON.parse(await readFile(new URL('../examples/erd-review/crm-commercial-erd.json',import.meta.url),'utf8'));
it('rejects inconsistent FK, nullability, cardinality and duplicate fields',()=>{
 expect(ErdSpecSchema.safeParse(fixture).success).toBe(true);
 for(const mutate of [
  (s:any)=>s.entities[1].columns[1].nullable=true,
  (s:any)=>s.relationships[0].parent.column='missing',
  (s:any)=>s.entities[1].columns[1].type='TEXT',
  (s:any)=>s.entities[1].columns.push(s.entities[1].columns[0]),
  (s:any)=>s.relationships[0].child_cardinality='one',
  (s:any)=>s.relationships.pop(),
 ]){const s=structuredClone(fixture);mutate(s);expect(ErdSpecSchema.safeParse(s).success).toBe(false);}
});
it('accepts optional and unique FKs without inferring mandatory children',()=>{
 const s=structuredClone(fixture);s.entities[1].columns[1].nullable=true;s.entities[1].columns[1].unique=true;
 s.relationships[0].parent_cardinality='zero_or_one';s.relationships[0].child_cardinality='zero_or_one';
 expect(ErdSpecSchema.safeParse(s).success).toBe(true);
});
it('renders field-row connections with Crow\'s Foot glyphs and no arrow markers',async()=>{
 const result=await renderErd(ErdSpecSchema.parse(fixture),resolveTheme('corporate'));
 expect(result.geometry.ok).toBe(true);
 expect(result.svg).toContain('erd-entities');expect(result.svg).toContain('erd-key');
 expect(result.svg).not.toMatch(/<marker|<foreignObject|<polygon/);
 expect(result.layout.edges).toHaveLength(4);
 expect(result.layout.edges[1]!.sourcePort!.y).not.toBe(result.layout.edges[2]!.sourcePort!.y);
 const many=crowFoot({x:0,y:0},{x:40,y:0},'zero_or_many','#000','#fff');expect(many).toContain('<circle');
 expect(crowFoot({x:0,y:0},{x:40,y:0},'one','#000','#fff')).not.toContain('<circle');
});

it('separates optional/mandatory roles from the same key and shows additional business constraints',async()=>{
 const spec=structuredClone(fixture);spec.entities[3].columns[1].nullable=true;spec.relationships[2].parent_cardinality='zero_or_one';
 spec.relationships[0].child_cardinality='one_or_many';spec.relationships[0].constraint_note='Demo rule: each customer must have a project.';
 const result=await renderErd(ErdSpecSchema.parse(spec),resolveTheme('corporate'));
 expect(result.geometry.ok).toBe(true);expect(result.svg).toContain('Demo rule:');
});
it('escapes table labels and routes ERD intake without ISO options',async()=>{
 const spec=structuredClone(fixture);spec.entities[0].name='<script>bad()</script>';
 expect((await renderErd(ErdSpecSchema.parse(spec),resolveTheme('iso-monochrome'))).svg).not.toContain('<script>');
 const brief=getFlowchartBrief({chart_mode:'erd',page_size:'A3-landscape',color_profile:'A'});
 expect(brief.generation_tool).toBe('generate_erd');expect(brief.generation_options.strict_iso).toBeUndefined();
});

it('keeps routes valid when entity and relationship input order changes',async()=>{
 for(const reverseEntities of [false,true])for(const reverseRelations of [false,true]){
  const spec=structuredClone(fixture);
  if(reverseEntities)spec.entities.reverse();
  if(reverseRelations)spec.relationships.reverse();
  const result=await renderErd(ErdSpecSchema.parse(spec),resolveTheme('corporate'));
  expect(result.geometry.ok).toBe(true);
 }
});

it('renders optional unique relations under every color profile',async()=>{
 const spec=structuredClone(fixture);spec.entities[1].columns[1].nullable=true;spec.entities[1].columns[1].unique=true;
 spec.relationships[0].parent_cardinality='zero_or_one';spec.relationships[0].child_cardinality='zero_or_one';
 for(const profile of Object.values(COLOR_PROFILES)){
  const result=await renderErd(ErdSpecSchema.parse(spec),resolveTheme(profile.options.theme!,profile.options.custom_theme));
  expect(result.geometry.ok).toBe(true);
 }
});
it('renders an isolated entity and explicit many-to-many junction without inventing links',async()=>{
 const left={id:'left',name:'Left',columns:[{name:'id',type:'INT',primary_key:true}]};
 const right={id:'right',name:'Right',columns:[{name:'id',type:'INT',primary_key:true}]};
 const junction={id:'membership',name:'Membership',columns:[{name:'id',type:'INT',primary_key:true},{name:'left_id',type:'INT',references:{entity:'left',column:'id'}},{name:'right_id',type:'INT',references:{entity:'right',column:'id'}}]};
 const relationships=['left','right'].map(parent=>({id:parent,parent:{entity:parent,column:'id'},child:{entity:'membership',column:parent+'_id'},parent_cardinality:'one',child_cardinality:'zero_or_many'}));
 for(const spec of [{title:'Isolated',scope:'One entity',entities:[left],relationships:[]},{title:'Junction',scope:'Explicit junction entity',entities:[left,right,junction],relationships}]){
  const result=await renderErd(ErdSpecSchema.parse(spec),resolveTheme('corporate'));
  expect(result.geometry.ok).toBe(true);expect(result.layout.edges.length).toBe(spec.relationships.length);
 }
});
