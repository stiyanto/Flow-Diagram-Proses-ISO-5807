import type { FlowchartSpec } from '../schema/flowchart.js';
import type { LayoutResult, RoutedEdge } from '../layout/types.js';
import { renderSymbolShape, wrapLabelLines } from '../iso/geometry.js';
import { ISO_SYMBOLS } from '../iso/symbols.js';
import type { ResolvedTheme } from '../themes/presets.js';

const esc = (s: string) => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
const n = (v:number) => String(Math.round(v));
const safeId = (s:string) => s.replace(/[^A-Za-z0-9_.-]/g,'_');
function textBlock(text:string,x:number,y:number,maxWidth:number,color:string,font:string,size=12):string {
  const lines=wrapLabelLines(text,maxWidth,size),lineH=size*1.25,start=y-(lines.length-1)*lineH/2+size*.35;
  return `<text x="${n(x)}" y="${n(start)}" text-anchor="middle" font-family="${esc(font)}" font-size="${size}" fill="${esc(color)}">${lines.map((l,i)=>`<tspan x="${n(x)}" y="${n(start+i*lineH)}">${esc(l)}</tspan>`).join('')}</text>`;
}
function arrow(points:RoutedEdge['points'], color:string):string {
  if(points.length<2)return '';
  const end=points.at(-1)!, prev=points.at(-2)!;let a:{x:number;y:number},b:{x:number;y:number},c:{x:number;y:number};
  if(Math.abs(end.x-prev.x)>=Math.abs(end.y-prev.y)){const d=end.x>=prev.x?1:-1;a={x:end.x-d*8,y:end.y-5};b={x:end.x,y:end.y};c={x:end.x-d*8,y:end.y+5};}
  else {const d=end.y>=prev.y?1:-1;a={x:end.x-5,y:end.y-d*8};b={x:end.x,y:end.y};c={x:end.x+5,y:end.y-d*8};}
  return `<polygon points="${n(a.x)},${n(a.y)} ${n(b.x)},${n(b.y)} ${n(c.x)},${n(c.y)}" fill="${esc(color)}" stroke="${esc(color)}"/>`;
}
export function renderSvg(spec:FlowchartSpec,layout:LayoutResult,theme:ResolvedTheme,options:{show_iso_codes?:boolean}={}):string {
 const w=Math.ceil(layout.width),h=Math.ceil(layout.height),meta=spec.iso9001;
 const lines=(layout.edges as RoutedEdge[]).map(e=>{
   const pts=e.points;if(pts.length<2)return '';
   const d=pts.map((p,i)=>`${i?'L':'M'} ${n(p.x)} ${n(p.y)}`).join(' '),style=e.line_style??'solid';
   const dash=style==='dashed'?' stroke-dasharray="7 5"':'';
   const body=`<path d="${d}" fill="none" stroke="${esc(theme.edgeStyle.stroke)}" stroke-width="${theme.edgeStyle.strokeWidth}"${dash}/>`;
   const arr=style==='control_transfer'?'':arrow(pts,theme.edgeStyle.stroke);
   const label=e.label&&e.labelBounds?textBlock(e.label,e.labelBounds.x+e.labelBounds.width/2,e.labelBounds.y+e.labelBounds.height/2,e.labelBounds.width,theme.edgeStyle.labelText,theme.fontFamily,11):'';
   return `<g id="edge-${safeId(e.id)}">${body}${arr}${label}</g>`;
 }).join('');
 const laneSvg=layout.lanes.map((l,i)=>`<g id="lane-${safeId(l.id)}"><rect x="${n(l.x)}" y="${n(l.y)}" width="${n(l.width)}" height="${n(l.height)}" fill="${i%2?theme.swimlanes.alternate:'#FFFFFF'}" stroke="${esc(theme.swimlanes.stroke)}"/><text x="${n(l.x+12)}" y="${n(l.y+23)}" font-family="${esc(theme.fontFamily)}" font-size="13" font-weight="bold" fill="${esc(theme.swimlanes.text)}">${esc(l.title)}${l.role?` · ${esc(l.role)}`:''}</text></g>`).join('');
 const nodes=layout.nodes.map(node=>{
   const style=theme.nodeStyles[node.symbol],shape=renderSymbolShape(node.symbol,node.x,node.y,node.width,node.height,style,layout.direction,node.label);
   const attrs=[node.identifier?`<text x="${n(node.x+node.width/2)}" y="${n(node.y+12)}" text-anchor="middle" font-family="${esc(theme.fontFamily)}" font-size="9" fill="${esc(style.text)}">${esc(node.identifier)}</text>`:'',node.descriptor?`<text x="${n(node.x+node.width/2)}" y="${n(node.y+node.height-5)}" text-anchor="middle" font-family="${esc(theme.fontFamily)}" font-size="9" fill="${esc(style.text)}">${esc(node.descriptor)}</text>`:'',node.detailed_ref?`<text x="${n(node.x+node.width-4)}" y="${n(node.y+node.height-4)}" text-anchor="end" font-family="${esc(theme.fontFamily)}" font-size="8" fill="${esc(style.text)}">${esc(node.detailed_ref)}</text>`:'',node.repetitive?`<text x="${n(node.x+node.width-8)}" y="${n(node.y+12)}" text-anchor="end" font-size="9" fill="${esc(style.text)}">↻</text>`:''];
   const code=options.show_iso_codes?`<title>${esc(ISO_SYMBOLS[node.symbol].clause)} · ${esc(ISO_SYMBOLS[node.symbol].name)}</title>`:'';
   return `<g id="node-${safeId(node.id)}">${code}${shape}${attrs.join('')}</g>`;
 }).join('');
 const anns=layout.annotations.map(a=>`<g id="annotation-${safeId(a.id)}"><path d="M ${n(a.x+a.width)},${n(a.y)} H ${n(a.x+10)} V ${n(a.y+a.height)} H ${n(a.x+a.width)}" fill="none" stroke="${esc(theme.edgeStyle.stroke)}"/><text x="${n(a.x+16)}" y="${n(a.y+17)}" font-family="${esc(theme.fontFamily)}" font-size="11" fill="${esc(theme.edgeStyle.labelText)}">${esc(a.text)}</text></g>`).join('');
 const header=meta?`<g id="layer-header"><rect x="0" y="0" width="${w}" height="58" fill="${esc(theme.header.fill)}" stroke="${esc(theme.header.stroke)}"/><text x="18" y="24" font-family="${esc(theme.fontFamily)}" font-size="16" font-weight="bold" fill="${esc(theme.header.text)}">${esc(meta.title??spec.title)}</text><text x="18" y="44" font-family="${esc(theme.fontFamily)}" font-size="10" fill="${esc(theme.header.text)}">${esc([meta.doc_id,meta.revision,meta.effective_date,meta.process_owner].filter(Boolean).join('  ·  '))}</text></g>`:`<g id="layer-header"><text x="16" y="24" font-family="${esc(theme.fontFamily)}" font-size="16" font-weight="bold" fill="${esc(theme.header.text)}">${esc(spec.title)}</text></g>`;
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><g id="layer-background"><rect x="0" y="0" width="${w}" height="${h}" fill="${esc(theme.background)}"/></g>${header}<g id="layer-swimlanes">${laneSvg}</g><g id="layer-edges">${lines}</g><g id="layer-nodes">${nodes}${anns}</g></svg>`;
}
