import { expect, it } from 'vitest';
import { getSymbolPort, getSymbolPorts, renderSymbolShape } from '../src/iso/geometry.js';
import { layoutFreeFlowchart } from '../src/layout/elk-free.js';
import { verifyLayoutGeometry } from '../src/layout/verify-geometry.js';
import { FlowchartSpecSchema } from '../src/schema/flowchart.js';
import { renderSvg } from '../src/renderer/svg.js';
import { resolveTheme } from '../src/themes/presets.js';

it('attaches to the visible curved outline at all four center ports',()=>{
 expect(getSymbolPorts('display',0,0,168,72).E).toEqual({x:168,y:36});
 expect(getSymbolPorts('stored_data',0,0,168,72).E).toEqual({x:154,y:36});
 expect(getSymbolPorts('sequential_storage',0,0,100,80).S).toEqual({x:50,y:74});
 expect(getSymbolPorts('document',0,0,168,76).S).toEqual({x:84,y:72});
});

it('projects distributed anchors onto sloped edges instead of the bounding box',()=>{
 expect(getSymbolPort('manual_input',0,0,168,72,'N',.25)).toEqual({x:42,y:12});
 expect(getSymbolPort('manual_input',0,0,168,72,'N',.75)).toEqual({x:126,y:4});
 expect(getSymbolPort('decision',0,0,144,88,'S',.25)).toEqual({x:36,y:66});
 expect(getSymbolPort('manual_operation',0,0,168,72,'W',.25)).toEqual({x:3.5,y:18});
});

it('keeps distributed ports on a circular outline',()=>{
 for(const f of [.1,.25,.5,.75,.9])for(const side of ['N','S','E','W'] as const){
  const p=getSymbolPort('sequential_storage',0,0,100,80,side,f);
  expect(Math.hypot(p.x-50,p.y-40)).toBeCloseTo(34,6);
 }
});

it('draws the ISO stored-data concavity and square process corners',()=>{
 const style={fill:'#fff',stroke:'#000',text:'#000'};
 expect(renderSymbolShape('stored_data',0,0,168,72,style)).toContain('Q 140,36 168,72');
 expect(renderSymbolShape('process',0,0,168,72,style)).toContain('rx="0"');
});

it('checks attachment independently of the endpoint reported by ELK',async()=>{
 const spec=FlowchartSpecSchema.parse({chart_type:'system_flowchart',title:'Attachment',direction:'RIGHT',nodes:[{id:'a',symbol:'process',label:'A'},{id:'b',symbol:'display',label:'B'}],edges:[{id:'e',source:'a',target:'b'}]});
 const layout=await layoutFreeFlowchart(spec),edge=layout.edges[0]!;
 expect(verifyLayoutGeometry(layout).ok).toBe(true);
 const detached={x:edge.points.at(-1)!.x-4,y:edge.points.at(-1)!.y};
 edge.points[edge.points.length-1]=detached;edge.targetPort=detached;
 expect(verifyLayoutGeometry(layout).warnings).toContain('Endpoint detached from symbol: e, b');
});

it('preserves fractional arrow coordinates in editable SVG',()=>{
 const spec=FlowchartSpecSchema.parse({chart_type:'system_flowchart',title:'Precision',nodes:[],edges:[]});
 const svg=renderSvg(spec,{width:100,height:100,nodes:[],lanes:[],annotations:[],direction:'RIGHT',edges:[{id:'e',source:'a',target:'b',points:[{x:10.125,y:50.25},{x:80.375,y:50.25}]}]},resolveTheme('corporate'));
 expect(svg).toContain('80.375,50.25');
 expect(svg).toContain('M 10.125 50.25');
});

it('restores two ELK input ports to the sloping manual-input outline',async()=>{
 const spec=FlowchartSpecSchema.parse({chart_type:'system_flowchart',title:'Multiple inputs',direction:'DOWN',nodes:[{id:'a',symbol:'process',label:'A'},{id:'b',symbol:'process',label:'B'},{id:'input',symbol:'manual_input',label:'Input'}],edges:[{source:'a',target:'input'},{source:'b',target:'input'}]});
 const layout=await layoutFreeFlowchart(spec),node=layout.nodes.find(n=>n.id==='input')!;
 expect(verifyLayoutGeometry(layout)).toEqual({ok:true,warnings:[]});
 for(const edge of layout.edges){const p=edge.points.at(-1)!,localX=p.x-node.x;
  expect(p.y-node.y).toBeCloseTo(16*(1-localX/node.width),6);
 }
 expect(layout.edges[0]!.points.at(-1)!.y).not.toBe(layout.edges[1]!.points.at(-1)!.y);
});
