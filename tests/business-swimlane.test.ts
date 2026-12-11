import { readFile } from 'node:fs/promises';
import { expect, it } from 'vitest';
import { FlowchartSpecSchema } from '../src/schema/flowchart.js';
import { layoutFlowchart } from '../src/layout/index.js';
import { routeIntersectsBox } from '../src/layout/edge-labels.js';

async function example(){
 const raw=JSON.parse(await readFile(new URL('../examples/business-review/crm-proposal-swimlane.json',import.meta.url),'utf8'));
 return layoutFlowchart(FlowchartSpecSchema.parse(raw));
}

it('keeps the business example below role headers and centers activities in their columns',async()=>{
 const layout=await example();
 expect(layout.geometry_ok).toBe(true);
 for(const node of layout.nodes){const lane=layout.lanes.find(l=>l.id===node.laneId)!;
  expect(node.y).toBeGreaterThanOrEqual(lane.y+64);
  expect(node.x+node.width/2).toBeCloseTo(lane.x+lane.width/2,6);
 }
 expect(layout.lanes[0]!.y).toBeGreaterThan(58);
});

it('removes retraced stubs and keeps business labels clear of column dividers',async()=>{
 const layout=await example();
 for(const edge of layout.edges){
  for(let i=2;i<edge.points.length;i++){
   const a=edge.points[i-2]!,b=edge.points[i-1]!,c=edge.points[i]!;
   expect(Math.abs(a.x-b.x)<.01&&Math.abs(b.x-c.x)<.01||Math.abs(a.y-b.y)<.01&&Math.abs(b.y-c.y)<.01).toBe(false);
  }
  if(edge.labelBounds)for(const lane of layout.lanes)for(const x of [lane.x,lane.x+lane.width]){
   expect(routeIntersectsBox([{x,y:lane.y},{x,y:lane.y+lane.height}],edge.labelBounds,4)).toBe(false);
  }
 }
});

it('keeps the revision label next to its decision branch in the GM column',async()=>{
 const layout=await example(),edge=layout.edges.find(e=>e.label==='Perlu revisi')!,box=edge.labelBounds!;
 const gm=layout.lanes.find(l=>l.id==='gm')!,decision=layout.nodes.find(n=>n.id===edge.source)!;
 expect(box.x).toBeGreaterThan(gm.x);
 expect(box.x+box.width).toBeLessThan(gm.x+gm.width);
 expect(box.height).toBeGreaterThan(22);
 expect(Math.hypot(box.x+box.width/2-edge.points[0]!.x,box.y+box.height/2-edge.points[0]!.y)).toBeLessThan(100);
 expect(box.y).toBeLessThan(decision.y+decision.height+40);
 for(const route of layout.edges)expect(routeIntersectsBox(route.points,box,5)).toBe(false);
});
