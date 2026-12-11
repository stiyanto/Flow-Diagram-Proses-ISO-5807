import { getDefaultSize, getSymbolPorts } from '../iso/geometry.js';
import type { FlowchartSpec } from '../schema/flowchart.js';
import type { PositionedAnnotation, PositionedLane, PositionedNode, SwimlaneGridResult } from './types.js';
const margin=64,laneGap=56,nodeGap=110;
function ranks(spec:FlowchartSpec):Map<string,number>{
 const indegree=new Map(spec.nodes.map(n=>[n.id,0])),out=new Map(spec.nodes.map(n=>[n.id,[] as string[]]));
 for(const e of spec.edges)if(indegree.has(e.source)&&indegree.has(e.target)&&e.source!==e.target){out.get(e.source)!.push(e.target);indegree.set(e.target,indegree.get(e.target)!+1)}
 const q=spec.nodes.filter(n=>indegree.get(n.id)===0).map(n=>n.id),r=new Map(spec.nodes.map(n=>[n.id,0]));
 while(q.length){const id=q.shift()!;for(const t of out.get(id)!){r.set(t,Math.max(r.get(t)!,r.get(id)!+1));indegree.set(t,indegree.get(t)!-1);if(indegree.get(t)===0)q.push(t)}}
 const max=Math.max(0,...r.values());for(const n of spec.nodes)if(indegree.get(n.id)!>0)r.set(n.id,max+1);return r;
}
export async function layoutSwimlaneGrid(spec:FlowchartSpec):Promise<SwimlaneGridResult>{
 const vertical=spec.swimlane_orientation==='vertical',direction=vertical?'DOWN':'RIGHT',ls=spec.swimlanes?.length?spec.swimlanes:[{id:'default',title:'Process'}],li=new Map(ls.map((l,i)=>[l.id,i])),rank=ranks(spec);
 const maxRank=Math.max(0,...rank.values()),sizes=spec.nodes.map(n=>{const d=getDefaultSize(n.symbol,direction);return{w:n.width??d.width,h:n.height??d.height}});
 const maxMain=vertical?Math.max(180,...sizes.map(s=>s.h)):Math.max(180,...sizes.map(s=>s.w));
 const crossSizes=ls.map(l=>{const members=spec.nodes.filter(n=>(n.swimlane??ls[0]!.id)===l.id),counts=new Map<number,number>();for(const n of members){const r=rank.get(n.id)??0;counts.set(r,(counts.get(r)??0)+1)}const slots=Math.max(1,...counts.values()),cross=Math.max(1,...members.map(n=>{const i=spec.nodes.indexOf(n);return vertical?sizes[i]!.w:sizes[i]!.h}));return Math.max(180,(slots-1)*110+cross)+2*margin}),offsets:number[]=[];
 let cursor=margin;for(const s of crossSizes){offsets.push(cursor);cursor+=s+laneGap}
 const start=margin+100,step=maxMain+nodeGap;
 const nodes:PositionedNode[]=spec.nodes.map((n,i)=>{
  const lane=li.get(n.swimlane??ls[0]!.id)??0,cell=spec.nodes.filter(x=>(x.swimlane??ls[0]!.id)===ls[lane]!.id&&rank.get(x.id)===rank.get(n.id)),row=cell.findIndex(x=>x.id===n.id),s=sizes[i]!;
  const cross=offsets[lane]!+margin+row*110,main=start+(rank.get(n.id)??i)*step,x=vertical?cross+crossSizes[lane]!/2-s.w/2:main,y=vertical?main:cross;
  return{...n,x,y,width:s.w,height:s.h,ports:getSymbolPorts(n.symbol,x,y,s.w,s.h,direction),labelBounds:{x:x+s.w*.1,y:y+s.h*.1,width:s.w*.8,height:s.h*.8}};
 });
 const lanes:PositionedLane[]=ls.map((l,i)=>vertical?{...l,x:offsets[i]!,y:margin,width:crossSizes[i]!,height:maxRank*step+maxMain+2*margin}:{...l,x:margin,y:offsets[i]!,width:maxRank*step+maxMain+2*margin,height:crossSizes[i]!});
 const width=vertical?Math.max(...lanes.map(l=>l.x+l.width))+margin:lanes[0]!.width+2*margin,height=vertical?lanes[0]!.height+2*margin:Math.max(...lanes.map(l=>l.y+l.height))+margin;
 const annotations:PositionedAnnotation[]=(spec.annotations??[]).map((a,i)=>{const t=nodes.find(n=>a.target_ids.includes(n.id));return{...a,x:(t?.x??margin)+(t?.width??0)+24,y:(t?.y??margin)+i*48,width:180,height:40}});
 return{spec,nodes,lanes,annotations,direction,width,height};
}
