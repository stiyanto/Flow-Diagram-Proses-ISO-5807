import { laneHeaderMetrics } from '../layout/lane-header.js';
import type { FlowchartSpec } from '../schema/flowchart.js';
import type { LayoutResult, RoutedEdge } from '../layout/types.js';
import { renderSymbolShape, wrapLabelLines } from '../iso/geometry.js';
import { ISO_SYMBOLS } from '../iso/symbols.js';
import type { ResolvedTheme } from '../themes/presets.js';

const esc = (s: string) => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
const n = (v:number) => String(Number(v.toFixed(3)));
const safeId = (s:string) => Buffer.from(s,'utf8').toString('base64url') || 'empty';
function textBlock(text:string,x:number,y:number,maxWidth:number,color:string,font:string,size=12):string {
  const lines=wrapLabelLines(text,maxWidth,size),lineH=size*1.25,start=y-(lines.length-1)*lineH/2+size*.35;
  return `<text x="${n(x)}" y="${n(start)}" text-anchor="middle" font-family="${esc(font)}" font-size="${size}" fill="${esc(color)}">${lines.map((l,i)=>`<tspan x="${n(x)}" y="${n(start+i*lineH)}">${esc(l)}</tspan>`).join('')}</text>`;
}
function arrow(points:RoutedEdge['points'], color:string, open:boolean):{base:{x:number;y:number};index:number;markup:string}|undefined {
  if(points.length<2)return;
  const end=points.at(-1)!;let index=points.length-2;
  while(index>=0&&Math.hypot(end.x-points[index]!.x,end.y-points[index]!.y)<.01)index--;
  if(index<0)return;
  const prev=points[index]!,length=Math.hypot(end.x-prev.x,end.y-prev.y),depth=Math.min(8,length),halfWidth=Math.min(5,depth*.65),ux=(end.x-prev.x)/length,uy=(end.y-prev.y)/length,nx=-uy,ny=ux;
  const base={x:end.x-ux*depth,y:end.y-uy*depth},a={x:base.x+nx*halfWidth,y:base.y+ny*halfWidth},c={x:base.x-nx*halfWidth,y:base.y-ny*halfWidth};
  const fill=open?'none':color;
  return{base,index,markup:`<polygon points="${n(a.x)},${n(a.y)} ${n(end.x)},${n(end.y)} ${n(c.x)},${n(c.y)}" fill="${esc(fill)}" stroke="${esc(color)}" stroke-width="1.75"/>`};
}
function communicationPoints(points:RoutedEdge['points']):RoutedEdge['points'] {
  let index=-1,longest=0;
  for(let i=1;i<points.length;i++){const length=Math.abs(points[i]!.x-points[i-1]!.x)+Math.abs(points[i]!.y-points[i-1]!.y);if(length>longest){longest=length;index=i}}
  if(index<1||longest<36)return points;
  const a=points[index-1]!,b=points[index]!,horizontal=Math.abs(a.y-b.y)<.01,dx=horizontal?Math.sign(b.x-a.x):0,dy=horizontal?0:Math.sign(b.y-a.y),span=24,start=(longest-span)/2;
  const wiggle=[0,-5,5,-5,5,0].map((offset,i)=>{
    const along=start+i*span/5,base={x:a.x+dx*along,y:a.y+dy*along};
    return horizontal?{x:base.x,y:base.y+offset}:{x:base.x+offset,y:base.y};
  });
  return [...points.slice(0,index),...wiggle,...points.slice(index)];
}
export function renderSvg(spec:FlowchartSpec,layout:LayoutResult,theme:ResolvedTheme,options:{show_iso_codes?:boolean}={}):string {
 if(spec.nodes.some(node=>node.repetitive||node.overlay_labels?.length))throw new Error('Repetitive stacked symbols and copy labels are not supported yet.');
 const w=Math.ceil(layout.width),h=Math.ceil(layout.height),meta=spec.iso9001;
 const lines=(layout.edges as RoutedEdge[]).map(e=>{
   const originalPoints=e.points;if(originalPoints.length<2)return '';
   const style=e.line_style??'solid';
   const pts=style==='communication_link'?communicationPoints(originalPoints):originalPoints;
   const head=arrow(pts,theme.edgeStyle.stroke,style==='control_transfer');
   const pathPoints=head?[...pts.slice(0,head.index+1),head.base]:pts;
   const d=pathPoints.map((p,i)=>`${i?'L':'M'} ${n(p.x)} ${n(p.y)}`).join(' ');
   const dash=style==='dashed'?' stroke-dasharray="7 5"':'';
   const body=`<path d="${d}" fill="none" stroke="${esc(theme.edgeStyle.stroke)}" stroke-width="${theme.edgeStyle.strokeWidth}"${dash}/>`;
   const arr=head?.markup??'';
   const label=e.label&&e.labelBounds?textBlock(e.label,e.labelBounds.x+e.labelBounds.width/2,e.labelBounds.y+e.labelBounds.height/2,e.labelBounds.width,theme.edgeStyle.labelText,theme.fontFamily,11):'';
   return `<g id="edge-${safeId(e.id)}">${body}${arr}${label}</g>`;
 }).join('');
 const laneSvg=layout.lanes.map((l,i)=>{
  const vertical=spec.swimlane_orientation==='vertical';
  const metrics=laneHeaderMetrics(l.title,l.role,l.width);
  const title=vertical
   ? `<rect x="${n(l.x)}" y="${n(l.y)}" width="${n(l.width)}" height="${n((l.headerHeight??metrics.height+8)-8)}" fill="${esc(theme.header.fill)}" stroke="${esc(theme.swimlanes.stroke)}"/>${textBlock(l.title,l.x+l.width/2,l.y+metrics.titleY,l.width-24,theme.swimlanes.text,theme.fontFamily,13)}${l.role?textBlock(l.role,l.x+l.width/2,l.y+metrics.roleY,l.width-24,theme.swimlanes.text,theme.fontFamily,11):''}`
   : `<text x="${n(l.x+12)}" y="${n(l.y+23)}" font-family="${esc(theme.fontFamily)}" font-size="13" font-weight="bold" fill="${esc(theme.swimlanes.text)}">${esc(l.title)}${l.role?` · ${esc(l.role)}`:''}</text>`;
  return `<g id="lane-${safeId(l.id)}"><rect x="${n(l.x)}" y="${n(l.y)}" width="${n(l.width)}" height="${n(l.height)}" fill="${i%2?theme.swimlanes.alternate:'#FFFFFF'}" stroke="${esc(theme.swimlanes.stroke)}"/>${title}</g>`;
 }).join('');
 const nodes=layout.nodes.map(node=>{
   const style=theme.nodeStyles[node.symbol],shape=renderSymbolShape(node.symbol,node.x,node.y,node.width,node.height,style,layout.direction,node.label);
   const attrs=[node.identifier?`<text x="${n(node.x+node.width/2)}" y="${n(node.y+12)}" text-anchor="middle" font-family="${esc(theme.fontFamily)}" font-size="9" fill="${esc(style.text)}">${esc(node.identifier)}</text>`:'',node.descriptor?`<text x="${n(node.x+node.width/2)}" y="${n(node.y+node.height-5)}" text-anchor="middle" font-family="${esc(theme.fontFamily)}" font-size="9" fill="${esc(style.text)}">${esc(node.descriptor)}</text>`:'',node.detailed_ref?`<text x="${n(node.x+node.width-4)}" y="${n(node.y+node.height-4)}" text-anchor="end" font-family="${esc(theme.fontFamily)}" font-size="8" fill="${esc(style.text)}">${esc(node.detailed_ref)}</text>`:''];
   const code=options.show_iso_codes?`<title>${esc(ISO_SYMBOLS[node.symbol].clause)} · ${esc(ISO_SYMBOLS[node.symbol].name)}</title>`:'';
   return `<g id="node-${safeId(node.id)}">${code}${shape}${attrs.join('')}</g>`;
 }).join('');
 const anns=layout.annotations.map(a=>`<g id="annotation-${safeId(a.id)}"><path d="M ${n(a.x+a.width)},${n(a.y)} H ${n(a.x+10)} V ${n(a.y+a.height)} H ${n(a.x+a.width)}" fill="none" stroke="${esc(theme.edgeStyle.stroke)}"/>${textBlock(a.text,a.x+a.width/2+4,a.y+a.height/2,a.width-32,theme.edgeStyle.labelText,theme.fontFamily,11)}</g>`).join('');
 const header=meta?`<g id="layer-header"><rect x="0" y="0" width="${w}" height="58" fill="${esc(theme.header.fill)}" stroke="${esc(theme.header.stroke)}"/><text x="18" y="24" font-family="${esc(theme.fontFamily)}" font-size="16" font-weight="bold" fill="${esc(theme.header.text)}">${esc(meta.title??spec.title)}</text><text x="18" y="44" font-family="${esc(theme.fontFamily)}" font-size="10" fill="${esc(theme.header.text)}">${esc([meta.doc_id,meta.revision,meta.effective_date,meta.process_owner].filter(Boolean).join('  ·  '))}</text></g>`:`<g id="layer-header"><text x="16" y="24" font-family="${esc(theme.fontFamily)}" font-size="16" font-weight="bold" fill="${esc(theme.header.text)}">${esc(spec.title)}</text></g>`;
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><g id="layer-background"><rect x="0" y="0" width="${w}" height="${h}" fill="${esc(theme.background)}"/></g>${header}<g id="layer-swimlanes">${laneSvg}</g><g id="layer-edges">${lines}</g><g id="layer-nodes">${nodes}</g><g id="layer-annotations">${anns}</g></svg>`;
}
