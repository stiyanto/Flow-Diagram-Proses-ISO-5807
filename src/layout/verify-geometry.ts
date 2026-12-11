import { getSymbolPorts } from '../iso/geometry.js';
import type { Point } from '../iso/geometry.js';
import type { LayoutResult } from './types.js';
const overlaps=(a:{x:number;y:number;width:number;height:number},b:{x:number;y:number;width:number;height:number})=>a.x<b.x+b.width-.01&&a.x+a.width>b.x+.01&&a.y<b.y+b.height-.01&&a.y+a.height>b.y+.01,near=(a:Point,b:Point)=>Math.abs(a.x-b.x)<=.5&&Math.abs(a.y-b.y)<=.5;
export function verifyLayoutGeometry(layout:LayoutResult):{ok:boolean;warnings:string[]}{
 const w:string[]=[],nodes=new Map(layout.nodes.map(n=>[n.id,n]));
 for(let i=0;i<layout.nodes.length;i++){const a=layout.nodes[i]!;if(a.width<=0||a.height<=0||!Number.isFinite(a.x+a.y+a.width+a.height))w.push(`Invalid bounds: ${a.id}`);
  for(let j=i+1;j<layout.nodes.length;j++)if(overlaps(a,layout.nodes[j]!))w.push(`Node overlap: ${a.id}, ${layout.nodes[j]!.id}`);
  if(!layout.lanes.some(l=>l.x<=a.x&&l.y<=a.y&&l.x+l.width>=a.x+a.width&&l.y+l.height>=a.y+a.height))w.push(`Node outside lane: ${a.id}`);
 }
 for(let i=0;i<layout.lanes.length;i++)for(let j=i+1;j<layout.lanes.length;j++)if(overlaps(layout.lanes[i]!,layout.lanes[j]!))w.push(`Lane overlap: ${layout.lanes[i]!.id}, ${layout.lanes[j]!.id}`);
 for(const e of layout.edges){if(e.points.length<2){w.push(`Missing route: ${e.id}`);continue}const first=e.points[0]!,last=e.points[e.points.length-1]!,s=nodes.get(e.source),t=nodes.get(e.target);
  if(s&&!Object.values(getSymbolPorts(s.symbol,s.x,s.y,s.width,s.height,layout.direction)).some(p=>near(p,first)))w.push(`Source port mismatch: ${e.id}`);
  if(t&&!Object.values(getSymbolPorts(t.symbol,t.x,t.y,t.width,t.height,layout.direction)).some(p=>near(p,last)))w.push(`Target port mismatch: ${e.id}`);
  for(let i=1;i<e.points.length;i++){const a=e.points[i-1]!,b=e.points[i]!;if(Math.abs(a.x-b.x)>.5&&Math.abs(a.y-b.y)>.5)w.push(`Non-orthogonal segment: ${e.id}`)}
  if(e.labelBounds&&layout.nodes.some(n=>overlaps(n,e.labelBounds!)))w.push(`Label overlap: ${e.id}`);
 }
 for(const a of layout.annotations)if(layout.nodes.some(n=>overlaps(n,a)))w.push(`Annotation overlap: ${a.id}`);
 return{ok:w.length===0,warnings:[...new Set(w)]};
}
