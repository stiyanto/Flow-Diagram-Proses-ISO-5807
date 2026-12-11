import { laneHeaderMetrics } from './lane-header.js';
import { getDefaultSize, getSymbolPorts } from '../iso/geometry.js';
import type { FlowchartSpec } from '../schema/flowchart.js';
import type { PositionedAnnotation, PositionedLane, PositionedNode, SwimlaneGridResult } from './types.js';
function rankNodes(spec:FlowchartSpec):{rank:Map<string,number>;feedback:Set<string>}{
 const ids=new Set(spec.nodes.map(n=>n.id)),adj=new Map(spec.nodes.map(n=>[n.id,[] as {to:string;id:string}[]])),feedback=new Set<string>(),state=new Map<string,number>();
 spec.edges.forEach((e,i)=>{if(ids.has(e.source)&&ids.has(e.target))adj.get(e.source)!.push({to:e.target,id:e.id??`edge-${i+1}`})});
 const visit=(id:string)=>{state.set(id,1);for(const e of adj.get(id)!){if(state.get(e.to)===1)feedback.add(e.id);else if(!state.has(e.to))visit(e.to)}state.set(id,2)};
 for(const n of spec.nodes)if(!state.has(n.id))visit(n.id);
 const indegree=new Map(spec.nodes.map(n=>[n.id,0])),dag=new Map(spec.nodes.map(n=>[n.id,[] as string[]]));
 for(const e of spec.edges){const id=e.id??`edge-${spec.edges.indexOf(e)+1}`;if(feedback.has(id)||!ids.has(e.source)||!ids.has(e.target)||e.source===e.target)continue;dag.get(e.source)!.push(e.target);indegree.set(e.target,indegree.get(e.target)!+1)}
 const q=spec.nodes.filter(n=>indegree.get(n.id)===0).map(n=>n.id),rank=new Map(spec.nodes.map(n=>[n.id,0]));
 for(let i=0;i<q.length;i++){const id=q[i]!;for(const to of dag.get(id)!){rank.set(to,Math.max(rank.get(to)!,rank.get(id)!+1));indegree.set(to,indegree.get(to)!-1);if(indegree.get(to)===0)q.push(to)}}
 return{rank,feedback};
}
export async function layoutSwimlaneGrid(spec:FlowchartSpec,spacingMultiplier=1):Promise<SwimlaneGridResult>{
 const isVertical=spec.swimlane_orientation==='vertical';
 const margin=(isVertical?40:64)*spacingMultiplier,cellGap=42*spacingMultiplier,laneGap=(isVertical?0:56)*spacingMultiplier,mainGap=(isVertical?64:140)*spacingMultiplier;
 const vertical=spec.swimlane_orientation==='vertical',direction=vertical?'DOWN':'RIGHT',ls=spec.swimlanes?.length?spec.swimlanes:[{id:'default',title:'Process'}],laneMap=new Map(ls.map((l,i)=>[l.id,i]));
 for(const n of spec.nodes)if(n.swimlane&&!laneMap.has(n.swimlane))throw new Error(`Unknown swimlane "${n.swimlane}" for node "${n.id}".`);
 const originY=isVertical&&spec.iso9001?Math.max(margin,80):margin;
 const {rank,feedback}=rankNodes(spec),maxRank=Math.max(0,...rank.values()),size=spec.nodes.map(n=>{const d=getDefaultSize(n.symbol,direction);return{w:n.width??d.width,h:n.height??d.height}});
 const mainMax=vertical?Math.max(1,...size.map(s=>s.h)):Math.max(1,...size.map(s=>s.w)),mainStep=mainMax+mainGap;
 const offsets:number[]=[],crossSizes:number[]=[];let offset=margin;
 for(const lane of ls){offsets.push(offset);const members=spec.nodes.map((n,i)=>({n,i})).filter(({n})=>(n.swimlane??ls[0]!.id)===lane.id);let maxCross=0;
  for(let col=0;col<=maxRank;col++){const cell=members.filter(({n})=>rank.get(n.id)===col);const extent=cell.reduce((sum,{i})=>sum+(vertical?size[i]!.w:size[i]!.h),0)+Math.max(0,cell.length-1)*cellGap;maxCross=Math.max(maxCross,extent)}
  const cross=Math.max(180,maxCross)+2*margin;crossSizes.push(cross);offset+=cross+laneGap;
 }
 const headerHeight=isVertical?Math.max(64,...ls.map((lane,i)=>laneHeaderMetrics(lane.title,lane.role,crossSizes[i]!).height+8)):0;
 const nodes:PositionedNode[]=spec.nodes.map((n,i)=>{
  const laneId=n.swimlane??ls[0]!.id,lane=laneMap.get(laneId)!,col=rank.get(n.id)??0,cell=spec.nodes.map((item,index)=>({item,index})).filter(({item})=>(item.swimlane??ls[0]!.id)===laneId&&(rank.get(item.id)??0)===col),row=cell.findIndex(({item})=>item.id===n.id),s=size[i]!;
  const previous=cell.slice(0,row).reduce((sum,{index})=>sum+(vertical?size[index]!.w:size[index]!.h)+cellGap,0),extent=cell.reduce((sum,{index})=>sum+(vertical?size[index]!.w:size[index]!.h),0)+Math.max(0,cell.length-1)*cellGap,crossCenter=vertical?offsets[lane]!+crossSizes[lane]!/2-extent/2+previous+s.w/2:offsets[lane]!+margin+previous+s.h/2,main=(vertical?originY:margin)+headerHeight+mainMax/2+col*mainStep;
  const x=vertical?crossCenter-s.w/2:main-s.w/2,y=vertical?main-s.h/2:crossCenter-s.h/2;
  return{...n,laneId,x,y,width:s.w,height:s.h,ports:getSymbolPorts(n.symbol,x,y,s.w,s.h,direction),labelBounds:{x:x+s.w*.1,y:y+s.h*.1,width:s.w*.8,height:s.h*.8}};
 });
 const lanes:PositionedLane[]=ls.map((l,i)=>vertical?{...l,headerHeight,x:offsets[i]!,y:originY,width:crossSizes[i]!,height:headerHeight+maxRank*mainStep+mainMax+2*margin}:{...l,x:margin,y:offsets[i]!,width:maxRank*mainStep+mainMax+2*margin,height:crossSizes[i]!});
 const width=vertical?Math.max(...lanes.map(l=>l.x+l.width))+margin:lanes[0]!.width+2*margin,height=vertical?Math.max(...lanes.map(l=>l.y+l.height))+margin:Math.max(...lanes.map(l=>l.y+l.height))+margin;
 const annotations:PositionedAnnotation[]=(spec.annotations??[]).map((a,i)=>{const t=nodes.find(n=>a.target_ids.includes(n.id));return{...a,x:(t?.x??margin)+(t?.width??0)+24,y:(t?.y??margin)+i*48,width:180,height:40}});
 return{spec,nodes,lanes,annotations,direction,width,height,feedbackEdgeIds:[...feedback]};
}
