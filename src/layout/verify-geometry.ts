import { routeIntersectsBox } from './edge-labels.js';
import { getSymbolPort, getSymbolPorts } from '../iso/geometry.js';
import type { Point } from '../iso/geometry.js';
import type { LayoutResult, RoutedEdge } from './types.js';
type Box={x:number;y:number;width:number;height:number};const EPS=.5,CLEARANCE=8;
const overlap=(a:Box,b:Box)=>a.x<b.x+b.width-.01&&a.x+a.width>b.x+.01&&a.y<b.y+b.height-.01&&a.y+a.height>b.y+.01;
const near=(a:Point,b:Point)=>Math.abs(a.x-b.x)<=EPS&&Math.abs(a.y-b.y)<=EPS;
function sharedRay(a:Point,b:Point,c:Point,d:Point){const ux=b.x-a.x,uy=b.y-a.y,vx=d.x-c.x,vy=d.y-c.y;return near(a,c)&&Math.abs(ux*vy-uy*vx)<EPS&&ux*vx+uy*vy>0}
function hit(a:Point,b:Point,r:Box){if(Math.abs(a.x-b.x)<=EPS)return a.x>r.x+EPS&&a.x<r.x+r.width-EPS&&Math.max(a.y,b.y)>r.y+EPS&&Math.min(a.y,b.y)<r.y+r.height-EPS;if(Math.abs(a.y-b.y)<=EPS)return a.y>r.y+EPS&&a.y<r.y+r.height-EPS&&Math.max(a.x,b.x)>r.x+EPS&&Math.min(a.x,b.x)<r.x+r.width-EPS;return true}
function tooClose(a:Point,b:Point,r:Box){const x0=r.x-CLEARANCE,x1=r.x+r.width+CLEARANCE,y0=r.y-CLEARANCE,y1=r.y+r.height+CLEARANCE;if(Math.abs(a.y-b.y)<=EPS)return a.y>y0+EPS&&a.y<y1-EPS&&Math.max(a.x,b.x)>x0+EPS&&Math.min(a.x,b.x)<x1-EPS;if(Math.abs(a.x-b.x)<=EPS)return a.x>x0+EPS&&a.x<x1-EPS&&Math.max(a.y,b.y)>y0+EPS&&Math.min(a.y,b.y)<y1-EPS;return true}
function side(e:RoutedEdge,d:'RIGHT'|'DOWN',source:boolean,node:NonNullable<ReturnType<Map<string,import('./types.js').PositionedNode>['get']>>,other:NonNullable<ReturnType<Map<string,import('./types.js').PositionedNode>['get']>>){const explicit=source?e.source_side:e.target_side;if(explicit)return explicit;if(source&&node.symbol==='decision'&&e.kind==='no'&&other.y<node.y)return'N';return source?(d==='RIGHT'?'E':'S'):(d==='RIGHT'?'W':'N')}
function outward(port:Point,other:Point,s:'N'|'S'|'E'|'W'){const dx=other.x-port.x,dy=other.y-port.y;return s==='N'?dy<-.01:s==='S'?dy>.01:s==='E'?dx>.01:dx<-.01}
function segConflict(a:Point,b:Point,c:Point,d:Point){const h1=Math.abs(a.y-b.y)<EPS,h2=Math.abs(c.y-d.y)<EPS;if(h1&&h2)return Math.abs(a.y-c.y)<EPS&&Math.min(Math.max(a.x,b.x),Math.max(c.x,d.x))-Math.max(Math.min(a.x,b.x),Math.min(c.x,d.x))>EPS;if(!h1&&!h2)return Math.abs(a.x-c.x)<EPS&&Math.min(Math.max(a.y,b.y),Math.max(c.y,d.y))-Math.max(Math.min(a.y,b.y),Math.min(c.y,d.y))>EPS;const h=h1?{a,b}:{a:c,b:d},v=h1?{a:c,b:d}:{a,b};return v.a.x>Math.min(h.a.x,h.b.x)+EPS&&v.a.x<Math.max(h.a.x,h.b.x)-EPS&&h.a.y>Math.min(v.a.y,v.b.y)+EPS&&h.a.y<Math.max(v.a.y,v.b.y)-EPS}
export function verifyLayoutGeometry(layout:LayoutResult):{ok:boolean;warnings:string[]}{
 const w:string[]=[],nodes=new Map(layout.nodes.map(n=>[n.id,n]));
 for(let i=0;i<layout.nodes.length;i++){const a=layout.nodes[i]!;if(a.width<=0||a.height<=0||!Number.isFinite(a.x+a.y+a.width+a.height))w.push(`Invalid bounds: ${a.id}`);
  if(layout.lanes.length){const lane=layout.lanes.find(l=>l.id===a.laneId);if(!lane)w.push(`Unknown assigned lane: ${a.id} -> ${a.laneId}`);else if(!(lane.x<=a.x&&lane.y<=a.y&&lane.x+lane.width>=a.x+a.width&&lane.y+lane.height>=a.y+a.height))w.push(`Node outside assigned lane: ${a.id}`);if(lane?.headerHeight&&a.y<lane.y+lane.headerHeight-.01)w.push(`Node overlaps lane header: ${a.id}`)}
  for(let j=i+1;j<layout.nodes.length;j++)if(overlap(a,layout.nodes[j]!))w.push(`Node overlap: ${a.id}, ${layout.nodes[j]!.id}`);
 }
 for(let i=0;i<layout.lanes.length;i++)for(let j=i+1;j<layout.lanes.length;j++)if(overlap(layout.lanes[i]!,layout.lanes[j]!))w.push(`Lane overlap: ${layout.lanes[i]!.id}, ${layout.lanes[j]!.id}`);
 for(const e of layout.edges){if(e.points.length<2){w.push(`Missing route: ${e.id}`);continue}const s=nodes.get(e.source),t=nodes.get(e.target),first=e.points[0]!,last=e.points.at(-1)!;
  if(s){const p=e.sourcePort??getSymbolPorts(s.symbol,s.x,s.y,s.width,s.height,layout.direction)[side(e,layout.direction,true,s!,t!)];if(!near(p,first))w.push(`Source requested port mismatch: ${e.id}`);if(!outward(first,e.points[1]!,side(e,layout.direction,true,s!,t!)))w.push(`Source stub violates requested port: ${e.id}`)}
  if(t){const p=e.targetPort??getSymbolPorts(t.symbol,t.x,t.y,t.width,t.height,layout.direction)[side(e,layout.direction,false,t!,s!)],prev=e.points.at(-2)!;if(!near(p,last))w.push(`Target requested port mismatch: ${e.id}`);if(!outward(last,prev,side(e,layout.direction,false,t!,s!)))w.push(`Target stub violates requested port: ${e.id}`)}
  for(const [node,point,isSource] of [[s,first,true],[t,last,false]] as const){
   if(!node)continue;
   const portSide=side(e,layout.direction,isSource,node,(isSource?t:s)!),vertical=portSide==='N'||portSide==='S';
   const fraction=vertical?(point.x-node.x)/node.width:(point.y-node.y)/node.height;
   const boundary=getSymbolPort(node.symbol,node.x,node.y,node.width,node.height,portSide,fraction,layout.direction);
   if(!near(boundary,point))w.push(`Endpoint detached from symbol: ${e.id}, ${node.id}`);
  }
  for(let i=1;i<e.points.length;i++){const a=e.points[i-1]!,b=e.points[i]!;if(Math.abs(a.x-b.x)>EPS&&Math.abs(a.y-b.y)>EPS)w.push(`Non-orthogonal segment: ${e.id}`);for(const n of layout.nodes){if(n.id===e.source&&i===1||n.id===e.target&&i===e.points.length-1)continue;if(hit(a,b,n))w.push(`Edge ${e.id} crosses node ${n.id}`);else if(tooClose(a,b,n))w.push(`Edge ${e.id} runs too close to node ${n.id}`)}if(a.x<0||a.y<0||b.x<0||b.y<0||a.x>layout.width||b.x>layout.width||a.y>layout.height||b.y>layout.height)w.push(`Edge outside layout bounds: ${e.id}`)}
  if(e.labelBounds){for(const route of layout.edges)if(routeIntersectsBox(route.points,e.labelBounds,4))w.push(`Label intersects route: ${e.id}, ${route.id}`);if(layout.nodes.some(n=>overlap(n,e.labelBounds!)))w.push(`Label overlaps node: ${e.id}`);for(const other of layout.edges)if(other!==e&&other.labelBounds&&overlap(other.labelBounds,e.labelBounds))w.push(`Label overlaps label: ${e.id}, ${other.id}`)}
 }
 for(let i=0;i<layout.edges.length;i++)for(let j=i+1;j<layout.edges.length;j++){const a=layout.edges[i]!,b=layout.edges[j]!;for(let x=1;x<a.points.length;x++)for(let y=1;y<b.points.length;y++){const a0=a.points[x-1]!,a1=a.points[x]!,b0=b.points[y-1]!,b1=b.points[y]!;const sharedLead=a.source===b.source&&x<=2&&y<=2&&sharedRay(a0,a1,b0,b1),sharedTail=a.target===b.target&&x>=a.points.length-2&&y>=b.points.length-2&&sharedRay(a1,a0,b1,b0);if(!sharedLead&&!sharedTail&&segConflict(a0,a1,b0,b1))w.push(`Edge segment collision: ${a.id}, ${b.id}`)}}
 for(const a of layout.annotations)if(layout.nodes.some(n=>overlap(n,a)))w.push(`Annotation overlap: ${a.id}`);
 return{ok:w.length===0,warnings:[...new Set(w)]};
}
