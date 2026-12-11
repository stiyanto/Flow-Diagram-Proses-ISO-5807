import ELKModule from 'elkjs/lib/elk.bundled.js';
import { getDefaultSize, getSymbolPorts } from '../iso/geometry.js';
import type { Point } from '../iso/geometry.js';
import type { FlowchartSpec } from '../schema/flowchart.js';
import type { LayoutResult, PositionedAnnotation, PositionedNode, RoutedEdge } from './types.js';

const ELK = (ELKModule as unknown as { default?: new () => { layout: (g: unknown) => Promise<any> } }).default ?? (ELKModule as unknown as new () => { layout: (g: unknown) => Promise<any> });
type PortPlan = { id: string; nodeId: string; edgeId: string; role: 'source'|'target'; side: 'N'|'S'|'E'|'W'; x: number; y: number };
const sideVector={N:{x:0,y:-1},S:{x:0,y:1},E:{x:1,y:0},W:{x:-1,y:0}} as const;

function edgeSide(spec:FlowchartSpec, edgeIndex:number, role:'source'|'target', symbol:string):'N'|'S'|'E'|'W' {
 const e=spec.edges[edgeIndex]!;
 const explicit=role==='source'?e.source_side:e.target_side;
 if(explicit)return explicit;
 if(symbol==='parallel_mode')return role==='source'?(spec.direction==='RIGHT'?'E':'S'):(spec.direction==='RIGHT'?'W':'N');
 return role==='source'?(spec.direction==='RIGHT'?'E':'S'):(spec.direction==='RIGHT'?'W':'N');
}
function spacedLocalPort(symbol:string,side:'N'|'S'|'E'|'W',index:number,count:number,w:number,h:number,direction:'RIGHT'|'DOWN'):Point{
 const base=getSymbolPorts(symbol as any,0,0,w,h,direction)[side];
 if(count<=1)return base;
 const fraction=(index+1)/(count+1);
 if(side==='N'||side==='S')return{x:Math.max(4,Math.min(w-4,w*fraction)),y:base.y};
 return{x:base.x,y:Math.max(4,Math.min(h-4,h*fraction))};
}
function normalizePoints(section:any):Point[]{
 return [section.startPoint,...(section.bendPoints??[]),section.endPoint].map((p:any)=>({x:p.x,y:p.y}));
}
function collides(box:{x:number;y:number;width:number;height:number},n:{x:number;y:number;width:number;height:number}){return box.x<n.x+n.width&&box.x+box.width>n.x&&box.y<n.y+n.height&&box.y+box.height>n.y}
function edgeLabelBox(points:Point[],text:string,nodes:PositionedNode[],labels:{x:number;y:number;width:number;height:number}[]):{x:number;y:number;width:number;height:number}|undefined{
 const width=Math.max(36,text.length*7+16),height=20;
 for(let i=1;i<points.length;i++){const a=points[i-1]!,b=points[i]!,mx=(a.x+b.x)/2,my=(a.y+b.y)/2;
  for(const shift of [-26,26,-42,42]){const box={x:mx-width/2+(Math.abs(a.x-b.x)<.01?shift:0),y:my-height/2+(Math.abs(a.y-b.y)<.01?shift:0),width,height};if(nodes.every(n=>!collides(box,n))&&labels.every(l=>!collides(box,l)))return box}
 }
 return;
}
function placeAnnotations(spec:FlowchartSpec,nodes:PositionedNode[],width:number,height:number):{items:PositionedAnnotation[];width:number;height:number}{
 const items:PositionedAnnotation[]=[];let right=width,bottom=height;
 for(const a of spec.annotations??[]){const targets=nodes.filter(n=>a.target_ids.includes(n.id));const y=Math.max(24,...targets.map(n=>n.y+n.height/2))-20;let x=Math.max(width-190,...targets.map(n=>n.x+n.width+28));let box={x,y,width:180,height:40};
  while(nodes.some(n=>collides(box,n))||items.some(p=>collides(box,p))){box.x+=24;if(box.x>right)right=box.x+box.width+24}
  items.push({...a,...box});right=Math.max(right,box.x+box.width+24);bottom=Math.max(bottom,box.y+box.height+24)
 }
 return{items,width:right,height:bottom};
}
export async function layoutFreeFlowchart(spec:FlowchartSpec,spacingMultiplier=1):Promise<LayoutResult>{
 const elk=new ELK(),direction=spec.direction;
 const nodeById=new Map(spec.nodes.map(n=>[n.id,n]));
 const sizes=new Map(spec.nodes.map(n=>{const d=getDefaultSize(n.symbol,direction);return[n.id,{width:n.width??d.width,height:n.height??d.height}]}));
 const portPlans:PortPlan[]=[];
 const portGroups=new Map<string,{edgeIndex:number;role:'source'|'target';side:'N'|'S'|'E'|'W';edgeId:string}[]>();
 for(let i=0;i<spec.edges.length;i++){const e=spec.edges[i]!,id=e.id??`edge-${i+1}`;for(const [role,nodeId] of [['source',e.source],['target',e.target]] as const){const node=nodeById.get(nodeId);if(!node)continue;const side=edgeSide(spec,i,role,node.symbol),key=`${nodeId}:${side}`,items=portGroups.get(key)??[];items.push({edgeIndex:i,role,side,edgeId:id});portGroups.set(key,items)}}
 const elkNodes=spec.nodes.map(n=>{const size=sizes.get(n.id)!;const ports:any[]=[];
  for(const [key,items] of portGroups){if(!key.startsWith(n.id+':'))continue;items.forEach((item,index)=>{const p=spacedLocalPort(n.symbol,item.side,index,items.length,size.width,size.height,direction),id=`p_${portPlans.length}`;portPlans.push({id,nodeId:n.id,edgeId:item.edgeId,role:item.role,side:item.side,...p});ports.push({id,width:0,height:0,x:p.x,y:p.y,layoutOptions:{'elk.port.side':item.side==='N'?'NORTH':item.side==='S'?'SOUTH':item.side==='E'?'EAST':'WEST'}})})}
  return{id:n.id,width:size.width,height:size.height,ports,layoutOptions:{'elk.portConstraints':'FIXED_POS'}};
 });
 const portId=new Map(portPlans.map(p=>[`${p.edgeId}:${p.role}`,p.id]));
 const elkEdges=spec.edges.map((e,i)=>{const id=e.id??`edge-${i+1}`;return{id,sources:[portId.get(`${id}:source`)!],targets:[portId.get(`${id}:target`)!],...(e.label?{labels:[{text:e.label,width:Math.max(36,e.label.length*7+16),height:20}]}:{})}});
 const result=await elk.layout({id:'root',layoutOptions:{
  'elk.algorithm':'layered','elk.direction':direction,'elk.edgeRouting':'ORTHOGONAL',
  'elk.layered.nodePlacement.strategy':'BRANDES_KOEPF','elk.layered.cycleBreaking.strategy':'MODEL_ORDER',
  'elk.layered.spacing.nodeNodeBetweenLayers':String(72*spacingMultiplier),'elk.spacing.nodeNode':String(40*spacingMultiplier),
  'elk.spacing.edgeNode':String(28*spacingMultiplier),'elk.spacing.edgeEdge':String(18*spacingMultiplier),
  'elk.portConstraints':'FIXED_POS','elk.separateConnectedComponents':'false','elk.padding':'[top=32,left=32,bottom=32,right=32]',
 },children:elkNodes,edges:elkEdges});
 const portsById=new Map<string,Point>();for(const child of result.children??[])for(const p of child.ports??[])portsById.set(p.id,{x:child.x+p.x,y:child.y+p.y});
 const nodes:PositionedNode[]=spec.nodes.map(n=>{const c=result.children.find((x:any)=>x.id===n.id),size=sizes.get(n.id)!,x=c.x,y=c.y;return{...n,x,y,width:size.width,height:size.height,laneId:'__free__',ports:getSymbolPorts(n.symbol,x,y,size.width,size.height,direction),labelBounds:{x:x+size.width*.1,y:y+size.height*.1,width:size.width*.8,height:size.height*.8}}});
 const positionedLabels:{x:number;y:number;width:number;height:number}[]=[],edges:RoutedEdge[]=result.edges.map((e:any,i:number)=>{const specEdge=spec.edges[i]!,section=e.sections?.[0],points=section?normalizePoints(section):[];const sourcePort=portsById.get(portId.get(`${e.id}:source`)!),targetPort=portsById.get(portId.get(`${e.id}:target`)!);let labelBounds:any;
  if(specEdge.label){const elkLabel=e.labels?.[0];labelBounds=elkLabel?{x:elkLabel.x,y:elkLabel.y,width:elkLabel.width,height:elkLabel.height}:edgeLabelBox(points,specEdge.label,nodes,positionedLabels);if(labelBounds)positionedLabels.push(labelBounds)}
  return{...specEdge,id:e.id,points,...(labelBounds?{labelBounds}:{}),...(sourcePort?{sourcePort}:{}),...(targetPort?{targetPort}:{})} as RoutedEdge;
 });
 let width=Math.max(result.width??0,...nodes.map(n=>n.x+n.width),...edges.flatMap(e=>e.points.map(p=>p.x)))+32;
 let height=Math.max(result.height??0,...nodes.map(n=>n.y+n.height),...edges.flatMap(e=>e.points.map(p=>p.y)))+32;
 const placed=placeAnnotations(spec,nodes,width,height);width=placed.width;height=placed.height;
 return{width,height,nodes,edges,lanes:[],annotations:placed.items,direction};
}
