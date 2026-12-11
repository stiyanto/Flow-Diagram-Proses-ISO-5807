import { wrapLabelLines, type Point } from '../iso/geometry.js';
import type { PositionedNode, RoutedEdge } from './types.js';

type Box = { x:number; y:number; width:number; height:number };
const overlaps=(a:Box,b:Box)=>a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y;

export function routeIntersectsBox(points:Point[],box:Box,padding=0):boolean {
 const r={x:box.x-padding,y:box.y-padding,width:box.width+2*padding,height:box.height+2*padding};
 return points.slice(1).some((b,i)=>{const a=points[i]!;
  if(Math.abs(a.x-b.x)<.01)return a.x>=r.x&&a.x<=r.x+r.width&&Math.max(a.y,b.y)>=r.y&&Math.min(a.y,b.y)<=r.y+r.height;
  return a.y>=r.y&&a.y<=r.y+r.height&&Math.max(a.x,b.x)>=r.x&&Math.min(a.x,b.x)<=r.x+r.width;
 });
}

export function placeEdgeLabels(edges:RoutedEdge[],nodes:PositionedNode[],bounds:Box,obstacles:Box[]=[],maxWidth=Infinity):void {
 const placed:Box[]=[];
 // Reserve space for the wider decision exits before placing short Yes/No labels.
 const priority=(edge:RoutedEdge)=>nodes.find(n=>n.id===edge.source)?.symbol==='decision'?(edge.label?.length??0):0;
 const labelingOrder=[...edges].sort((a,b)=>priority(b)-priority(a));
 for(const edge of labelingOrder){
  delete edge.labelBounds;
  if(!edge.label)continue;
  const decision=nodes.find(n=>n.id===edge.source)?.symbol==='decision';
  const wrapped=wrapLabelLines(edge.label,72,11);
  const compactWidth=Math.max(38,...wrapped.map(line=>line.length*6.05+8));
  const width=Math.min(maxWidth,decision?compactWidth:Math.max(38,edge.label.length*7+16));
  const height=Math.max(22,wrapLabelLines(edge.label,width,11).length*13.75+8);
  const clear=(b:Box)=>b.x>=bounds.x&&b.y>=bounds.y&&b.x+b.width<=bounds.x+bounds.width&&b.y+b.height<=bounds.y+bounds.height&&!nodes.some(n=>overlaps(b,{x:n.x-6,y:n.y-6,width:n.width+12,height:n.height+12}))&&!obstacles.some(o=>overlaps(b,o))&&!placed.some(p=>overlaps(b,p))&&!edges.some(e=>routeIntersectsBox(e.points,b,5));
  const candidates:Box[]=[];
  for(let i=1;i<edge.points.length;i++){
   const a=edge.points[i-1]!,b=edge.points[i]!,horizontal=Math.abs(a.y-b.y)<.01;
   for(const f of [.25,.5,.75])for(const gap of [8,16,24,40])for(const sign of [-1,1]){
    const x=a.x+(b.x-a.x)*f,y=a.y+(b.y-a.y)*f;
    candidates.push(horizontal?{x:x-width/2,y:sign<0?y-gap-height:y+gap,width,height}:{x:sign<0?x-gap-width:x+gap,y:y-height/2,width,height});
   }
  }
  const source=edge.points[0];
  const proximity=(b:Box)=>source?Math.hypot(b.x+b.width/2-source.x,b.y+b.height/2-source.y):0;
  const ordered=decision?candidates.sort((a,b)=>proximity(a)-proximity(b)):candidates;
  const box=ordered.find(clear);
  if(!box)throw new Error(`Unable to place label near route "${edge.id}" without overlap.`);
  edge.labelBounds=box;placed.push(box);
 }
}
