import { placeEdgeLabels } from './edge-labels.js';
import type { Point } from '../iso/geometry.js';
import type { LayoutResult, PositionedNode, RoutedEdge, SwimlaneGridResult } from './types.js';
type Side='N'|'S'|'E'|'W';type Box={x:number;y:number;width:number;height:number};
const TRACK=14,EPS=.01,CLEARANCE=8,eq=(a:Point,b:Point)=>Math.abs(a.x-b.x)<EPS&&Math.abs(a.y-b.y)<EPS;
function sharedRay(a:Point,b:Point,c:Point,d:Point){const ux=b.x-a.x,uy=b.y-a.y,vx=d.x-c.x,vy=d.y-c.y;return eq(a,c)&&Math.abs(ux*vy-uy*vx)<EPS&&ux*vx+uy*vy>0}
const intersects=(a:Box,b:Box)=>a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y;
function hit(a:Point,b:Point,r:Box){if(Math.abs(a.x-b.x)<EPS)return a.x>r.x+EPS&&a.x<r.x+r.width-EPS&&Math.max(a.y,b.y)>r.y+EPS&&Math.min(a.y,b.y)<r.y+r.height-EPS;if(Math.abs(a.y-b.y)<EPS)return a.y>r.y+EPS&&a.y<r.y+r.height-EPS&&Math.max(a.x,b.x)>r.x+EPS&&Math.min(a.x,b.x)<r.x+r.width-EPS;return true}
function tooClose(a:Point,b:Point,r:Box){const x0=r.x-CLEARANCE,x1=r.x+r.width+CLEARANCE,y0=r.y-CLEARANCE,y1=r.y+r.height+CLEARANCE;if(Math.abs(a.y-b.y)<EPS)return a.y>y0+EPS&&a.y<y1-EPS&&Math.max(a.x,b.x)>x0+EPS&&Math.min(a.x,b.x)<x1-EPS;if(Math.abs(a.x-b.x)<EPS)return a.x>x0+EPS&&a.x<x1-EPS&&Math.max(a.y,b.y)>y0+EPS&&Math.min(a.y,b.y)<y1-EPS;return true}
function stub(p:Point,s:Side,d:number):Point{return{x:p.x+(s==='E'?d:s==='W'?-d:0),y:p.y+(s==='S'?d:s==='N'?-d:0)}}
function pathHits(path:Point[],nodes:PositionedNode[],source:string,target:string){for(let i=1;i<path.length;i++)for(const n of nodes){if(n.id===source&&i===1||n.id===target&&i===path.length-1)continue;if(hit(path[i-1]!,path[i]!,n)||tooClose(path[i-1]!,path[i]!,n))return true}return false}
function segmentConflict(a:Point,b:Point,c:Point,d:Point){const h1=Math.abs(a.y-b.y)<EPS,h2=Math.abs(c.y-d.y)<EPS;if(h1&&h2)return Math.abs(a.y-c.y)<EPS&&Math.min(Math.max(a.x,b.x),Math.max(c.x,d.x))-Math.max(Math.min(a.x,b.x),Math.min(c.x,d.x))>EPS;if(!h1&&!h2)return Math.abs(a.x-c.x)<EPS&&Math.min(Math.max(a.y,b.y),Math.max(c.y,d.y))-Math.max(Math.min(a.y,b.y),Math.min(c.y,d.y))>EPS;const h=h1?{a,b}:{a:c,b:d},v=h1?{a:c,b:d}:{a,b};return v.a.x>Math.min(h.a.x,h.b.x)+EPS&&v.a.x<Math.max(h.a.x,h.b.x)-EPS&&h.a.y>Math.min(v.a.y,v.b.y)+EPS&&h.a.y<Math.max(v.a.y,v.b.y)-EPS}
function conflicts(path:Point[],edges:RoutedEdge[],source:string,target:string){for(const e of edges)for(let i=1;i<path.length;i++)for(let j=1;j<e.points.length;j++){const a=path[i-1]!,b=path[i]!,c=e.points[j-1]!,d=e.points[j]!;if(source===e.source&&i<=2&&j<=2&&sharedRay(a,b,c,d)||target===e.target&&i>=path.length-2&&j>=e.points.length-2&&sharedRay(b,a,d,c))continue;if(eq(a,c)&&eq(b,d)||eq(a,d)&&eq(b,c))continue;if(segmentConflict(a,b,c,d))return true}return false}
function leavesSide(a:Point,b:Point,s:Side){return s==='N'?b.y<a.y-EPS:s==='S'?b.y>a.y+EPS:s==='E'?b.x>a.x+EPS:b.x<a.x-EPS;}
function simplifyRoute(points:Point[]):Point[]{
 const result:Point[]=[];
 for(const p of points){if(result.length&&eq(p,result.at(-1)!))continue;result.push(p);
  while(result.length>=3){const a=result.at(-3)!,b=result.at(-2)!,c=result.at(-1)!;
   if(!(Math.abs(a.x-b.x)<EPS&&Math.abs(b.x-c.x)<EPS||Math.abs(a.y-b.y)<EPS&&Math.abs(b.y-c.y)<EPS))break;
   result.splice(result.length-2,1);
  }
 }
 return result;
}
function candidates(start:Point,end:Point,sp:Point,tp:Point,b:Box):Point[][]{const xs:number[]=[],ys:number[]=[];for(let i=0;i<96;i++){const d=(i+1)*TRACK;xs.push(b.x-d,b.x+b.width+d);ys.push(b.y-d,b.y+b.height+d);if(i<48){xs.push(b.x+i*TRACK,b.x+b.width-i*TRACK);ys.push(b.y+i*TRACK,b.y+b.height-i*TRACK)}}const paths:Point[][]=[[start,sp,{x:sp.x,y:tp.y},tp,end],[start,sp,{x:tp.x,y:sp.y},tp,end]];for(const x of xs)paths.push([start,sp,{x,y:sp.y},{x,y:tp.y},tp,end]);for(const y of ys)paths.push([start,sp,{x:sp.x,y},{x:tp.x,y},tp,end]);return paths.map(p=>p.filter((q,i)=>i===0||!eq(q,p[i-1]!))).sort((a,b)=>length(a)-length(b))}
function length(p:Point[]){return p.slice(1).reduce((n,q,i)=>n+Math.abs(q.x-p[i]!.x)+Math.abs(q.y-p[i]!.y),0)}
function side(e:RoutedEdge,d:'RIGHT'|'DOWN',source:boolean,node:PositionedNode,other:PositionedNode):Side{const explicit=source?e.source_side:e.target_side;if(explicit)return explicit;if(source&&node.symbol==='decision'&&e.kind==='no'&&other.y<node.y)return'N';return source?(d==='RIGHT'?'E':'S'):(d==='RIGHT'?'W':'N')}
export function routeSwimlaneEdges(grid:SwimlaneGridResult):LayoutResult{
 const byId=new Map(grid.nodes.map(n=>[n.id,n])),edges:RoutedEdge[]=[],tracks=new Map<string,number>(),bounds:Box={x:0,y:0,width:grid.width,height:grid.height};
 const crossTrack=new Map<string,number>();const ordered=grid.spec.edges.map((e,i)=>({e,id:e.id??('edge-'+(i+1)),s:byId.get(e.source),t:byId.get(e.target)})).filter(v=>v.s&&v.t&&v.s.laneId!==v.t.laneId).sort((a,b)=>grid.direction==='RIGHT'?a.s!.y-b.s!.y||a.s!.x-b.s!.x:a.s!.x-b.s!.x||a.s!.y-b.s!.y);ordered.forEach((v,i)=>crossTrack.set(v.id,i));
 for(let i=0;i<grid.spec.edges.length;i++){const e=grid.spec.edges[i]!,id=e.id??`edge-${i+1}`,s=byId.get(e.source),t=byId.get(e.target);if(!s||!t){edges.push({...e,id,points:[]});continue}
  const ss=side(e as RoutedEdge,grid.direction,true,s,t),ts=side(e as RoutedEdge,grid.direction,false,t,s),start=s.ports[ss],end=t.ports[ts],track=crossTrack.get(id),sp=(track!==undefined&&grid.direction==='RIGHT'&&ss==='E')?{x:Math.max(start.x+14,start.x+42-track*14),y:start.y}:stub(start,ss,28),tp=stub(end,ts,28);
  let choices=candidates(start,end,sp,tp,bounds);if(s.laneId!==t.laneId){const key=[s.laneId,t.laneId].sort().join(':'),track=tracks.get(key)??0;tracks.set(key,track+1);const channel=grid.direction==='RIGHT'?(ss==='E'?sp.x:(s.x<t.x?Math.min(...grid.nodes.filter(n=>n.laneId===t.laneId).map(n=>n.x))-64:Math.max(...grid.nodes.filter(n=>n.laneId===t.laneId).map(n=>n.x+n.width))+64)+track*TRACK):(s.y<t.y?Math.min(...grid.nodes.filter(n=>n.laneId===t.laneId).map(n=>n.y))-64:Math.max(...grid.nodes.filter(n=>n.laneId===t.laneId).map(n=>n.y+n.height))+64)+track*TRACK;const preferred=grid.direction==='RIGHT'?[start,sp,{x:channel,y:sp.y},{x:channel,y:tp.y},tp,end]:[start,sp,{x:sp.x,y:channel},{x:tp.x,y:channel},tp,end];choices=[preferred,...choices]}if ((ss==='E'&&ts==='W'&&end.x>start.x&&Math.abs(start.y-end.y)<EPS)||(ss==='W'&&ts==='E'&&end.x<start.x&&Math.abs(start.y-end.y)<EPS)||(ss==='S'&&ts==='N'&&end.y>start.y&&Math.abs(start.x-end.x)<EPS)||(ss==='N'&&ts==='S'&&end.y<start.y&&Math.abs(start.x-end.x)<EPS)) choices.unshift([start,end]);const route=choices.map(simplifyRoute).find(p=>p.length>=2&&leavesSide(p[0]!,p[1]!,ss)&&leavesSide(p.at(-1)!,p.at(-2)!,ts)&&!pathHits(p,grid.nodes,s.id,t.id)&&!conflicts(p,edges,s.id,t.id));
  if(!route)throw new Error(`Unable to route edge "${id}" without crossing nodes or existing edges.`);
  edges.push({...e,id,points:route});
 }
 const labelObstacles=grid.direction==='DOWN'?grid.lanes.flatMap(l=>[{x:l.x-4,y:l.y,width:8,height:l.height},{x:l.x+l.width-4,y:l.y,width:8,height:l.height},{x:l.x,y:l.y,width:l.width,height:56}]):[];
 placeEdgeLabels(edges,grid.nodes,bounds,labelObstacles);
 const labelBoxes:Box[]=edges.flatMap(e=>e.labelBounds?[e.labelBounds]:[]);
 const minX=Math.min(0,...edges.flatMap(e=>e.points.map(p=>p.x)),...labelBoxes.map(b=>b.x)),minY=Math.min(0,...edges.flatMap(e=>e.points.map(p=>p.y)),...labelBoxes.map(b=>b.y)),maxX=Math.max(grid.width,...edges.flatMap(e=>e.points.map(p=>p.x)),...labelBoxes.map(b=>b.x+b.width)),maxY=Math.max(grid.height,...edges.flatMap(e=>e.points.map(p=>p.y)),...labelBoxes.map(b=>b.y+b.height)),dx=-minX+24,dy=-minY+24;
 if(dx!==24||dy!==24){for(const n of grid.nodes){n.x+=dx-24;n.y+=dy-24;n.ports={N:{x:n.ports.N.x+dx-24,y:n.ports.N.y+dy-24},S:{x:n.ports.S.x+dx-24,y:n.ports.S.y+dy-24},E:{x:n.ports.E.x+dx-24,y:n.ports.E.y+dy-24},W:{x:n.ports.W.x+dx-24,y:n.ports.W.y+dy-24}}}for(const l of grid.lanes){l.x+=dx-24;l.y+=dy-24}for(const e of edges){e.points=e.points.map(p=>({x:p.x+dx-24,y:p.y+dy-24}));if(e.labelBounds){e.labelBounds.x+=dx-24;e.labelBounds.y+=dy-24}}}
 return{width:maxX+dx+24,height:maxY+dy+24,nodes:grid.nodes,edges,lanes:grid.lanes,annotations:grid.annotations,direction:grid.direction};
}


