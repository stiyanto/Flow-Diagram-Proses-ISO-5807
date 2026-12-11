import { readFile } from 'node:fs/promises';
import { expect, it } from 'vitest';
import { ArchitectureSpecSchema } from '../src/architecture/schema.js';
import { generateArchitecture } from '../src/architecture/generate.js';
import { resolveTheme } from '../src/themes/presets.js';
import { getFlowchartBrief } from '../src/workflow/brief.js';
import { routeIntersectsBox } from '../src/layout/edge-labels.js';

const fixture=JSON.parse(await readFile(new URL('../examples/architecture-review/crm-deployment.json',import.meta.url),'utf8'));
const copy=()=>structuredClone(fixture);

it('requires an environment, valid placement and logical instance references',()=>{
 expect(ArchitectureSpecSchema.safeParse(fixture).success).toBe(true);
 for(const mutate of [
  (s:any)=>delete s.environment,
  (s:any)=>s.nodes[1].deployed_on='missing',
  (s:any)=>delete s.nodes[1].instance_of,
  (s:any)=>delete s.nodes[1].technology,
  (s:any)=>delete s.nodes[1].description,
  (s:any)=>delete s.relationships[0].technology,
  (s:any)=>s.nodes[1].external=true,
  (s:any)=>s.boundary={name:'Mixed scope',node_ids:['web']},
 ]){const spec=copy();mutate(spec);expect(ArchitectureSpecSchema.safeParse(spec).success).toBe(false);}
});

it('rejects parent cycles, unknown parents and colliding IDs',()=>{
 for(const mutate of [
  (s:any)=>s.deployment_nodes[1].parent='hosting',
  (s:any)=>s.deployment_nodes[1].parent='missing',
  (s:any)=>s.deployment_nodes.push({...s.deployment_nodes[1]}),
  (s:any)=>s.deployment_nodes[1].id='web',
 ]){const spec=copy();mutate(spec);expect(ArchitectureSpecSchema.safeParse(spec).success).toBe(false);}
});

it('places runtime instances within hosting and keeps external services outside production',async()=>{
 const spec=ArchitectureSpecSchema.parse(fixture),result=await generateArchitecture(spec,resolveTheme('corporate'));
 expect(result.geometry).toEqual({ok:true,warnings:[]});
 const env=result.groups.find(g=>g.kind==='environment')!,hosting=result.groups.find(g=>g.inputId==='hosting')!;
 expect(hosting.x).toBeGreaterThan(env.x);
 expect(hosting.y).toBeGreaterThanOrEqual(env.y+76);
 for(const n of result.layout.nodes){
  const raw=spec.nodes.find(raw=>raw.id===n.id)!;
  if(raw.deployed_on){const group=result.groups.find(g=>g.inputId===raw.deployed_on)!;
   expect(n.x).toBeGreaterThanOrEqual(group.x);
   expect(n.y).toBeGreaterThanOrEqual(group.y+76);
   expect(n.x+n.width).toBeLessThanOrEqual(group.x+group.width);
   expect(n.y+n.height).toBeLessThanOrEqual(group.y+group.height);
  }
  if(n.id==='smtp')expect(n.y).toBeGreaterThan(env.y+env.height);
 }
 for(const edge of result.layout.edges)if(edge.labelBounds)for(const route of result.layout.edges)expect(routeIntersectsBox(route.points,edge.labelBounds,5)).toBe(false);
 expect(result.svg).toContain('Deployment view');
 expect(result.svg).toContain('architecture-key');
 expect(result.svg).toContain('Instance of: web');
 expect(result.svg).not.toContain('\uFFFD');
});

it('supports nested deployment nodes without confusing parent and runtime IDs',async()=>{
 const spec=ArchitectureSpecSchema.parse({title:'Nested deployment',level:'deployment',environment:'Test',nodes:[{id:'app',name:'Application',kind:'instance',technology:'PHP',description:'Serve web requests',instance_of:'web',deployed_on:'account'}],relationships:[],deployment_nodes:[{id:'platform',name:'Hosting platform',technology:'Execution environment'},{id:'account',parent:'platform',name:'Application account',technology:'PHP runtime'}]});
 const result=await generateArchitecture(spec,resolveTheme('corporate'));
 expect(result.geometry.ok).toBe(true);
 const parent=result.groups.find(g=>g.inputId==='platform')!,child=result.groups.find(g=>g.inputId==='account')!;
 expect(child.x).toBeGreaterThan(parent.x);
 expect(child.y).toBeGreaterThanOrEqual(parent.y+76);
 expect(result.groups).toHaveLength(3);
});

it('includes Deployment in intake and asks for environment and placement',()=>{
 const pending=getFlowchartBrief({chart_mode:'architecture'});
 expect(pending.questions.find(q=>q.id==='architecture_level')!.options.map(o=>o.value)).toContain('deployment');
 const ready=getFlowchartBrief({chart_mode:'architecture',architecture_level:'deployment',page_size:'A3-portrait',color_profile:'A'});
 expect(ready.preferences_complete).toBe(true);
 expect(ready.architecture_settings?.level).toBe('deployment');
 expect(ready.process_questions.join(' ')).toContain('production');
 expect(ready.process_questions.join(' ')).toContain('deployment node');
});
