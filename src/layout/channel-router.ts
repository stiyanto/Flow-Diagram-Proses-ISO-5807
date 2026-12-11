import type { Point } from '../iso/geometry.js';
import type { LayoutResult, RoutedEdge, SwimlaneGridResult } from './types.js';
const gap=14,same=(a:Point,b:Point)=>Math.abs(a.x-b.x)<.01&&Math.abs(a.y-b.y)<.01;
export function routeSwimlaneEdges(grid:SwimlaneGridResult):LayoutResult{
 const byId=new Map(grid.nodes.map(n=>[n.id,n])),counts=new Map<string,number>();
 const edges:RoutedEdge[]=grid.spec.edges.map((e,i)=>{
  const s=byId.get(e.source),t=byId.get(e.target),id=e.id??`edge-${i+1}`;if(!s||!t)return{...e,id,points:[]};
  const start=s.ports[e.source_side??(grid.direction==='RIGHT'?'E':'S')],end=t.ports[e.target_side??(grid.direction==='RIGHT'?'W':'N')],back=grid.direction==='RIGHT'?end.x<=start.x:end.y<=start.y;let p:Point[];
  if(back){const k=grid.direction==='RIGHT'?'backX':'backY',n=counts.get(k)??0;counts.set(k,n+1);p=grid.direction==='RIGHT'?[start,{x:start.x+28,y:start.y},{x:grid.width+48+n*gap,y:start.y},{x:grid.width+48+n*gap,y:end.y},{x:end.x-28,y:end.y},end]:[start,{x:start.x,y:start.y+28},{x:start.x,y:grid.height+48+n*gap},{x:end.x,y:grid.height+48+n*gap},{x:end.x,y:end.y-28},end]}
  else if(grid.direction==='RIGHT'){const k=`${start.x}:${end.x}`,n=counts.get(k)??0;counts.set(k,n+1);const x=(start.x+end.x)/2+n*gap;p=[start,{x:start.x+28,y:start.y},{x,y:start.y},{x,y:end.y},{x:end.x-28,y:end.y},end]}
  else{const k=`${start.y}:${end.y}`,n=counts.get(k)??0;counts.set(k,n+1);const y=(start.y+end.y)/2+n*gap;p=[start,{x:start.x,y:start.y+28},{x:start.x,y},{x:end.x,y},{x:end.x,y:end.y-28},end]}
  p=p.filter((v,j)=>j===0||!same(v,p[j-1]!));const mid=p[Math.floor(p.length/2)]!;
  return{...e,id,points:p,...(e.label?{labelBounds:{x:mid.x+4,y:mid.y-18,width:Math.max(36,e.label.length*7),height:18}}:{})};
 });return{width:grid.width,height:grid.height,nodes:grid.nodes,edges,lanes:grid.lanes,annotations:grid.annotations,direction:grid.direction};
}
