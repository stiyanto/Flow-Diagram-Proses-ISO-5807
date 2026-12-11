import type { ArchitectureSpec } from './schema.js';
import type { RoutedEdge } from '../layout/types.js';
import { routeIntersectsBox } from '../layout/edge-labels.js';
import { wrapLabelLines } from '../iso/geometry.js';
import type { ResolvedTheme } from '../themes/presets.js';

export type GroupInfo={id:string;name:string;kind:'system boundary'|'container boundary'|'environment'|'deployment node';technology?:string;inputId?:string};
export type PositionedGroup=GroupInfo&{x:number;y:number;width:number;height:number};
const padding={'elk.padding':'[top=76,left=48,bottom=48,right=48]'};
const esc=(s:string)=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');

export function architectureGroups(spec:ArchitectureSpec,children:{id:string;width:number;height:number}[]){
 const info=new Map<string,GroupInfo>();
 if(spec.level==='deployment'){
  const hosts=spec.deployment_nodes!,hostIds=new Map(hosts.map((h,i)=>[h.id,`deploy_${i}`]));
  const makeHost=(host:typeof hosts[number]):any=>{
   const id=hostIds.get(host.id)!;
   info.set(id,{id,name:host.name,kind:'deployment node',technology:host.technology,inputId:host.id});
   return {id,layoutOptions:padding,children:[...children.filter((_,i)=>spec.nodes[i]!.deployed_on===host.id),...hosts.filter(h=>h.parent===host.id).map(makeHost)]};
  };
  info.set('deployment_environment',{id:'deployment_environment',name:spec.environment!,kind:'environment'});
  const roots=hosts.filter(h=>!h.parent);
  return {info,children:[...children.filter((_,i)=>!spec.nodes[i]!.deployed_on),...roots.filter(h=>h.external).map(makeHost),{id:'deployment_environment',layoutOptions:padding,children:roots.filter(h=>!h.external).map(makeHost)}]};
 }
 if(spec.boundary){
  const members=new Set(spec.boundary.node_ids);
  info.set('boundary',{id:'boundary',name:spec.boundary.name,kind:spec.level==='component'?'container boundary':'system boundary',...(spec.level==='component'?{technology:spec.container_technology}:{})});
  const layoutOptions=spec.level==='component'?{...padding,'elk.spacing.edgeEdge':'24','elk.layered.spacing.edgeEdgeBetweenLayers':'24','elk.layered.spacing.edgeNodeBetweenLayers':'28'}:padding;
  return {info,children:[...children.filter((_,i)=>!members.has(spec.nodes[i]!.id)),{id:'boundary',layoutOptions,children:children.filter((_,i)=>members.has(spec.nodes[i]!.id))}]};
 }
 return {info,children};
}

export function groupObstacles(groups:PositionedGroup[]){
 return groups.flatMap(g=>[{...g,height:64},{x:g.x-4,y:g.y,width:8,height:g.height},{x:g.x+g.width-4,y:g.y,width:8,height:g.height},{x:g.x,y:g.y+g.height-4,width:g.width,height:8}]);
}

export function renderArchitectureGroups(groups:PositionedGroup[],edges:RoutedEdge[],theme:ResolvedTheme){
 return groups.map(group=>{
  const text=[`${group.name} [${group.kind}]`,group.technology].filter(Boolean).join('\n');let title='';
  for(const width of [240,160,100]){
   if(title||width>group.width-36)continue;
   const lines=wrapLabelLines(text,width,12),height=lines.length*15+8;
   if(height>64)continue;
   for(let x=group.x+18;x+width<=group.x+group.width-18;x+=16){
    const box={x,y:group.y+8,width,height};if(edges.some(e=>routeIntersectsBox(e.points,box,4)))continue;
    title=`<text font-family="${esc(theme.fontFamily)}" font-size="12" fill="${esc(theme.edgeStyle.labelText)}">${lines.map((line,i)=>`<tspan x="${x}" y="${box.y+14+i*15}">${esc(line)}</tspan>`).join('')}</text>`;break;
   }
  }
  if(!title)throw new Error(`Unable to place group title "${group.name}" clear of routes; shorten the name.`);
  const id=group.id==='boundary'?(group.kind==='container boundary'?'architecture-container-boundary':'architecture-system-boundary'):`deployment-${Buffer.from(group.id).toString('base64url')}`;
  const dash=group.kind==='deployment node'?'':' stroke-dasharray="8 5"';
  return `<g id="${id}"><rect x="${group.x}" y="${group.y}" width="${group.width}" height="${group.height}" fill="none" stroke="${esc(theme.edgeStyle.stroke)}"${dash}/>${title}</g>`;
 }).join('');
}
