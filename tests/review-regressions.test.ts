import { expect, it } from 'vitest';
import { FlowchartSpecSchema } from '../src/schema/flowchart.js';
import { validateAndNormalizeSpec } from '../src/validator/validate.js';
import { layoutFlowchart } from '../src/layout/index.js';

it('keeps colon-prefixed node IDs distinct when binding free-layout ports',async()=>{
 const spec=FlowchartSpecSchema.parse({chart_type:'system_flowchart',title:'Exact IDs',nodes:['a:b','a','c'].map(id=>({id,symbol:'process',label:id})),edges:[{id:'e',source:'a:b',target:'c'}]});
 const result=await layoutFlowchart(spec);
 expect(result.geometry_ok,result.geometry_warnings.join('; ')).toBe(true);
 const source=result.nodes.find(n=>n.id==='a:b')!;
 expect(result.edges[0]!.points[0]).toEqual({x:source.x+source.width,y:source.y+source.height/2});
});
it('reserves enough space for multiline lane title and role',async()=>{
 const spec=FlowchartSpecSchema.parse({chart_type:'business_process',title:'Long lane',direction:'DOWN',swimlane_orientation:'vertical',swimlanes:[{id:'owner',title:'Penanggung Jawab Komersial dan Administrasi Penawaran serta Kontrak Pelanggan',role:'Siapkan dan kirim'}],nodes:[{id:'work',symbol:'process',label:'Proses',swimlane:'owner'}],edges:[]});
 const result=await layoutFlowchart(spec),lane=result.lanes[0]!;
 expect(lane.headerHeight).toBeGreaterThan(64);
 expect(result.nodes[0]!.y).toBeGreaterThanOrEqual(lane.y+lane.headerHeight!);
 expect(result.geometry_ok).toBe(true);
});
it('rejects unsupported repetitive/copy representation instead of silently dropping labels',()=>{
 for(const feature of [{repetitive:true},{overlay_labels:['Original','Customer copy']}]){
  const spec=FlowchartSpecSchema.parse({chart_type:'system_flowchart',title:'Copies',nodes:[{id:'doc',symbol:'document',label:'Dokumen',...feature}],edges:[]});
  const validation=validateAndNormalizeSpec(spec);
  expect(validation.valid).toBe(false);
  expect(validation.errors.map(e=>e.code)).toContain('UNSUPPORTED_REPETITIVE_REPRESENTATION');
 }
});
