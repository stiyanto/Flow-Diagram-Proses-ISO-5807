import ELKModule from 'elkjs/lib/elk.bundled.js';
const ELK=(ELKModule as unknown as {default?:new()=>{layout:(g:any)=>Promise<any>}}).default??(ELKModule as unknown as new()=>{layout:(g:any)=>Promise<any>});
import type { ArchitectureSpec } from './schema.js';
import type { FlowchartSpec } from '../schema/flowchart.js';
import type { LayoutResult, PositionedNode, RoutedEdge } from '../layout/types.js';
import { getSymbolPorts, wrapLabelLines } from '../iso/geometry.js';
import { placeEdgeLabels, routeIntersectsBox } from '../layout/edge-labels.js';
import { verifyLayoutGeometry } from '../layout/verify-geometry.js';
import { renderSvg } from '../renderer/svg.js';
import type { ResolvedTheme } from '../themes/presets.js';
import { straightenArchitectureRoutes } from './routes.js';
import { architectureGroups, groupObstacles, renderArchitectureGroups, type PositionedGroup } from './groups.js';

const esc=(s:string)=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
type Boundary={x:number;y:number;width:number;height:number};

export async function generateArchitecture(spec:ArchitectureSpec,theme:ResolvedTheme){
 const ids=new Map(spec.nodes.map((n,i)=>[n.id,`node_${i}`]));
 const children=spec.nodes.map(n=>({id:ids.get(n.id)!,width:260,height:136}));
 const grouped=architectureGroups(spec,children);
 const elk=new ELK();
 const graph=await elk.layout({id:'root',layoutOptions:{'elk.algorithm':'layered','elk.direction':spec.direction,'elk.hierarchyHandling':'INCLUDE_CHILDREN','elk.edgeRouting':'ORTHOGONAL','elk.layered.spacing.nodeNodeBetweenLayers':'96','elk.spacing.nodeNode':'100','elk.spacing.edgeNode':'40','elk.spacing.edgeEdge':'28','elk.padding':'[top=100,left=48,bottom=56,right=48]'},
  children:grouped.children,
  edges:spec.relationships.map((r,i)=>({id:`rel_${i}`,sources:[ids.get(r.source)!],targets:[ids.get(r.target)!],labels:[{text:r.technology?`${r.label} · ${r.technology}`:r.label,width:Math.max(60,(r.technology?`${r.label} · ${r.technology}`:r.label).length*7+48),height:36}]})),
 });
 const positions=new Map<string,Boundary>(),offsets=new Map<string,Boundary>(),groups:PositionedGroup[]=[];
 const collect=(g:any,ox=0,oy=0)=>{for(const c of g.children??[]){const box={x:ox+c.x,y:oy+c.y,width:c.width,height:c.height};
  const info=grouped.info.get(c.id);if(info){groups.push({...info,...box});offsets.set(c.id,box);}else positions.set(c.id,box);
  collect(c,box.x,box.y);
 }};
 collect(graph);
 const boundary=offsets.get('boundary');
 const nodes:PositionedNode[]=spec.nodes.map(n=>{
  const box=positions.get(ids.get(n.id)!)!;
  const description=n.description??'';
  if(wrapLabelLines([n.name,n.technology,description].filter(Boolean).join('\n'),box.width*.82,12).length>6)throw new Error(`Architecture text too long for element "${n.id}"; shorten its name, technology or description.`);
  return {...box,id:n.id,symbol:'process',label:[n.name,n.technology,description].filter(Boolean).join('\n'),identifier:`[${n.kind}${n.external?' · external':''}]`,...(n.instance_of?{descriptor:`Instance of: ${n.instance_of}`} : {}),laneId:'__architecture__',ports:getSymbolPorts('process',box.x,box.y,box.width,box.height),labelBounds:box};
 });
 const side=(p:{x:number;y:number},n:PositionedNode)=>Math.abs(p.x-n.x)<.5?'W':Math.abs(p.x-n.x-n.width)<.5?'E':Math.abs(p.y-n.y)<.5?'N':'S';
 const edges:RoutedEdge[]=spec.relationships.map((r,i)=>{
  const e=graph.edges!.find((e:any)=>e.id===`rel_${i}`)!,section=e.sections?.[0];
  if(!section||e.sections!.length!==1)throw new Error(`Unsupported compound route for "${r.id}".`);
  const offset=offsets.get(e.container);
  const points=[section.startPoint,...section.bendPoints??[],section.endPoint].map((p:any)=>({x:p.x+(offset?.x??0),y:p.y+(offset?.y??0)}));
  return {id:r.id,source:r.source,target:r.target,label:r.technology?`${r.label} · ${r.technology}`:r.label,points,source_side:side(points[0]!,nodes.find(n=>n.id===r.source)!),target_side:side(points.at(-1)!,nodes.find(n=>n.id===r.target)!),sourcePort:points[0],targetPort:points.at(-1)};
 });
 const layout:LayoutResult={width:graph.width!+32,height:graph.height!+128,direction:spec.direction,nodes,edges,lanes:[],annotations:[]};
 straightenArchitectureRoutes(layout);
 placeEdgeLabels(edges,nodes,{x:24,y:70,width:layout.width-48,height:graph.height!-70},groupObstacles(groups),120);
 const geometry=verifyLayoutGeometry(layout);
 if(!geometry.ok)throw new Error(`Architecture geometry failed: ${geometry.warnings.join('; ')}`);
 const adapter:FlowchartSpec={chart_type:'program_network',title:spec.title,direction:spec.direction,swimlane_orientation:'horizontal',nodes:[],edges:[]};
 let svg=renderSvg(adapter,layout,theme);
 const group=renderArchitectureGroups(groups,edges,theme);
 svg=svg.replace('<g id="layer-swimlanes"></g>',`<g id="layer-boundaries">${group}</g>`).replace('</svg>',`<g id="architecture-notation"><text x="16" y="52" font-family="${esc(theme.fontFamily)}" font-size="11" fill="${esc(theme.edgeStyle.labelText)}">C4-inspired · ${spec.level==='deployment'?'Deployment view':spec.level==='component'?'Component view':spec.level==='container'?'Container view':'System context'} · Design preview</text></g></svg>`);
 const key=spec.level==='deployment'
  ? 'Legenda: bingkai putus-putus = lingkungan; bingkai solid bersarang = deployment node; instance = software berjalan; infrastructure = layanan pendukung; datastore = penyimpanan.'
  : spec.level==='component'?'Legenda: bingkai putus-putus = satu container aplikasi; component = bagian di dalam aplikasi; komponen pendukung berada di luar batas container; PHP = pemanggilan dalam proses, bukan layanan jaringan.'
  : 'Legenda: bingkai putus-putus = batas sistem; kotak berlabel tipe = elemen arsitektur.';
 const connectionKey=`Panah = ${spec.level==='component'?'dependensi/pemanggilan, bukan urutan eksekusi':'hubungan satu arah sesuai label'}; bersarang = ${spec.level==='deployment'?'penempatan':spec.level==='component'?'lingkup satu container':'lingkup sistem'}; external = di luar lingkup. HTTPS = web terenkripsi; SQL = akses database; SMTP = email; CLI = command-line interface.`;
 const keyLines=[...wrapLabelLines(key,layout.width-48,10),...wrapLabelLines(connectionKey,layout.width-48,10)];
 svg=svg.replace('</svg>',`<g id="architecture-key"><text font-family="${esc(theme.fontFamily)}" font-size="10" fill="${esc(theme.edgeStyle.labelText)}">${keyLines.map((line,i)=>`<tspan x="24" y="${graph.height!+26+i*14}">${esc(line)}</tspan>`).join('')}</text></g></svg>`);
 return {svg,layout,adapter,geometry,boundary,groups};
}
