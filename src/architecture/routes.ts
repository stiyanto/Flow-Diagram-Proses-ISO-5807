import type { LayoutResult, RoutedEdge } from '../layout/types.js';
import { verifyLayoutGeometry } from '../layout/verify-geometry.js';

/** Architecture ports are automatic. Slide them on rectangular faces when a
 * direct route is safe; keep the original route around obstacles/crossings. */
export function straightenArchitectureRoutes(layout:LayoutResult):void {
 const nodes=new Map(layout.nodes.map(n=>[n.id,n]));
 for(let i=0;i<layout.edges.length;i++){
  const edge=layout.edges[i]!,source=nodes.get(edge.source),target=nodes.get(edge.target);
  if(!source||!target||edge.points.length<=2)continue;
  const vertical=edge.source_side==='S'&&edge.target_side==='N'&&source.y+source.height<target.y||edge.source_side==='N'&&edge.target_side==='S'&&target.y+target.height<source.y;
  const horizontal=edge.source_side==='E'&&edge.target_side==='W'&&source.x+source.width<target.x||edge.source_side==='W'&&edge.target_side==='E'&&target.x+target.width<source.x;
  if(!vertical&&!horizontal)continue;
  const low=vertical?Math.max(source.x,target.x)+12:Math.max(source.y,target.y)+12;
  const high=vertical?Math.min(source.x+source.width,target.x+target.width)-12:Math.min(source.y+source.height,target.y+target.height)-12;
  const first=edge.points[0]!,last=edge.points.at(-1)!;
  const originalStart=vertical?first.x:first.y,originalEnd=vertical?last.x:last.y;
  const clamp=(v:number)=>Math.max(low,Math.min(high,v));
  const positions=[(originalStart+originalEnd)/2,originalStart,originalEnd,(low+high)/2,low,high].map(clamp);
  for(const coordinate of low<=high?[...new Set(positions)]:[]){
   const start=vertical?{x:coordinate,y:first.y}:{x:first.x,y:coordinate};
   const end=vertical?{x:coordinate,y:last.y}:{x:last.x,y:coordinate};
   const candidate:RoutedEdge={...edge,points:[start,end],sourcePort:start,targetPort:end};
   layout.edges[i]=candidate;
   if(verifyLayoutGeometry(layout).ok)break;
   layout.edges[i]=edge;
  }
  // If a straight line is impossible, try one shared corridor with two bends
  // before retaining a longer detour. Keep both original attachment points.
  if(layout.edges[i]!==edge||edge.points.length<=4)continue;
  const startAxis=vertical?first.y:first.x,endAxis=vertical?last.y:last.x;
  const lower=Math.min(startAxis,endAxis)+12,upper=Math.max(startAxis,endAxis)-12;
  const corridors=[...edge.points.slice(1,-1).map(p=>vertical?p.y:p.x),(startAxis+endAxis)/2,startAxis+(endAxis-startAxis)/4,endAxis-(endAxis-startAxis)/4];
  for(const corridor of [...new Set(corridors)].filter(v=>v>=lower&&v<=upper)){
   const points=vertical?[first,{x:first.x,y:corridor},{x:last.x,y:corridor},last]:[first,{x:corridor,y:first.y},{x:corridor,y:last.y},last];
   if(points.some((p,k)=>k>0&&Math.hypot(p.x-points[k-1]!.x,p.y-points[k-1]!.y)<.01))continue;
   layout.edges[i]={...edge,points,sourcePort:first,targetPort:last};
   if(verifyLayoutGeometry(layout).ok)break;
   layout.edges[i]=edge;
  }
 }
}
