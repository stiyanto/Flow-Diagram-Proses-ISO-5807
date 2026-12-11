import type { IsoSymbolKey } from '../schema/flowchart.js';

export interface NodeThemeStyle { fill: string; stroke: string; text: string; strokeWidth?: number; fontFamily?: string }
export interface Point { x: number; y: number }
export type SymbolPorts = Record<'N' | 'S' | 'E' | 'W', Point>;

const sizes: Partial<Record<IsoSymbolKey, { width: number; height: number }>> = {
  data: { width: 168, height: 72 }, stored_data: { width: 168, height: 72 }, internal_storage: { width: 160, height: 72 },
  sequential_storage: { width: 100, height: 80 }, direct_storage: { width: 160, height: 76 }, document: { width: 168, height: 76 },
  manual_input: { width: 168, height: 72 }, card: { width: 160, height: 72 }, punched_tape: { width: 168, height: 72 }, display: { width: 168, height: 72 },
  process: { width: 168, height: 72 }, predefined_process: { width: 168, height: 72 }, manual_operation: { width: 168, height: 72 },
  preparation: { width: 168, height: 72 }, decision: { width: 144, height: 88 }, loop_start: { width: 168, height: 64 }, loop_end: { width: 168, height: 64 },
  parallel_mode: { width: 14, height: 180 }, connector: { width: 44, height: 44 }, terminator: { width: 116, height: 44 }, ellipsis: { width: 60, height: 36 },
};
const escapeXml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
const fmt = (n: number) => String(Number(n.toFixed(3)));

export function getDefaultSize(symbol: IsoSymbolKey, direction: 'RIGHT' | 'DOWN' = 'RIGHT'): { width: number; height: number } {
  if (symbol === 'parallel_mode') return direction === 'DOWN' ? { width: 180, height: 14 } : { width: 14, height: 180 };
  return sizes[symbol] ?? { width: 168, height: 72 };
}

/** Intersect a horizontal/vertical connection with the visible symbol boundary.
 * Fractions distribute multiple ports along one side; they are not box-edge anchors.
 */
export function getSymbolPort(symbol:IsoSymbolKey,x:number,y:number,w:number,h:number,side:keyof SymbolPorts,fraction=.5,direction:'RIGHT'|'DOWN'='RIGHT'):Point {
 const f=Math.max(.001,Math.min(.999,fraction)),vertical=side==='N'||side==='S';
 const u=w*f,v=h*f;
 let points:Point[]=[];
 const polygon=(pairs:number[][])=>{points=pairs.map(([px,py])=>({x:px!,y:py!}));};
 const quad=(a:Point,c:Point,b:Point)=>{for(let i=0;i<=256;i++){const t=i/256;points.push({x:(1-t)**2*a.x+2*(1-t)*t*c.x+t*t*b.x,y:(1-t)**2*a.y+2*(1-t)*t*c.y+t*t*b.y});}};
 if(symbol==='parallel_mode')return direction==='RIGHT'?{x:x+(side==='W'?4:side==='E'?w-4:w/2),y:y+(vertical?h/2:v)}:{x:x+(vertical?u:w/2),y:y+(side==='N'?4:side==='S'?h-4:h/2)};
 switch(symbol){
  case 'data':polygon([[16,0],[w,0],[w-16,h],[0,h]]);break;
  case 'manual_input':polygon([[0,16],[w,0],[w,h],[0,h]]);break;
  case 'manual_operation':polygon([[0,0],[w,0],[w-14,h],[14,h]]);break;
  case 'decision':polygon([[w/2,0],[w,h/2],[w/2,h],[0,h/2]]);break;
  case 'preparation':polygon([[18,0],[w-18,0],[w,h/2],[w-18,h],[18,h],[0,h/2]]);break;
  case 'card':polygon([[0,18],[18,0],[w,0],[w,h],[0,h]]);break;
  case 'loop_start':polygon([[14,0],[w,0],[w,h],[0,h],[0,14]]);break;
  case 'loop_end':polygon([[0,0],[w,0],[w,h-14],[w-14,h],[0,h]]);break;
  case 'stored_data':
   // Convex left and concave right sides, ISO 5807 9.1.1.2.
   quad({x:14,y:0},{x:-14,y:h/2},{x:14,y:h});
   quad({x:w,y:h},{x:w-28,y:h/2},{x:w,y:0});break;
  case 'display':
   polygon([[20,0],[w-20,0]]);quad({x:w-20,y:0},{x:w+20,y:h/2},{x:w-20,y:h});
   points.push({x:20,y:h});quad({x:20,y:h},{x:0,y:h*.75},{x:0,y:h/2});quad({x:0,y:h/2},{x:0,y:h*.25},{x:20,y:0});break;
  case 'direct_storage':
   // Horizontal cylinder; the left cap is convex and the right cap is elliptical.
   for(let i=0;i<=256;i++){const t=Math.PI/2+i*Math.PI/256;points.push({x:12+12*Math.cos(t),y:h/2+h/2*Math.sin(t)});}
   for(let i=0;i<=256;i++){const t=-Math.PI/2+i*Math.PI/256;points.push({x:w-12+12*Math.cos(t),y:h/2+h/2*Math.sin(t)});}break;
  case 'document':
   polygon([[0,0],[w,0],[w,h-8]]);quad({x:w,y:h-8},{x:w*.75,y:h+4},{x:w/2,y:h-4});quad({x:w/2,y:h-4},{x:w*.25,y:h-12},{x:0,y:h-4});break;
  case 'punched_tape':
   quad({x:0,y:6},{x:w/4,y:-6},{x:w/2,y:6});quad({x:w/2,y:6},{x:w*.75,y:18},{x:w,y:6});
   points.push({x:w,y:h-6});quad({x:w,y:h-6},{x:w*.75,y:h+6},{x:w/2,y:h-6});quad({x:w/2,y:h-6},{x:w/4,y:h-18},{x:0,y:h-6});break;
  case 'connector':case 'sequential_storage':{
   const r=symbol==='connector'?Math.min(w,h)/2:34;
   const at=vertical?Math.max(w/2-r+.001,Math.min(w/2+r-.001,u)):Math.max(h/2-r+.001,Math.min(h/2+r-.001,v));
   const cross=vertical?at-w/2:at-h/2,offset=Math.sqrt(Math.max(0,r*r-cross*cross));
   return vertical?{x:x+at,y:y+h/2+(side==='N'?-offset:offset)}:{x:x+w/2+(side==='W'?-offset:offset),y:y+at};
  }
  case 'terminator':{
   const r=Math.min(w,h)/2;
   if(vertical){const dx=u<r?u-r:u>w-r?u-(w-r):0,dy=Math.sqrt(Math.max(0,r*r-dx*dx));return{x:x+u,y:y+(side==='N'?r-dy:h-r+dy)};}
   const dy=v<r?v-r:v>h-r?v-(h-r):0,dx=Math.sqrt(Math.max(0,r*r-dy*dy));return{x:x+(side==='W'?r-dx:w-r+dx),y:y+v};
  }
  default:polygon([[0,0],[w,0],[w,h],[0,h]]);
 }
 const hits:number[]=[];
 for(let i=0;i<points.length;i++){
  const a=points[i]!,b=points[(i+1)%points.length]!,aa=vertical?a.x:a.y,bb=vertical?b.x:b.y,at=vertical?u:v;
  if(Math.abs(bb-aa)<1e-9)continue;
  const t=(at-aa)/(bb-aa);if(t>=-1e-9&&t<=1+1e-9)hits.push(vertical?a.y+t*(b.y-a.y):a.x+t*(b.x-a.x));
 }
 const coordinate=(side==='N'||side==='W')?Math.min(...hits):Math.max(...hits);
 return vertical?{x:x+u,y:y+coordinate}:{x:x+coordinate,y:y+v};
}

export function getSymbolPorts(symbol:IsoSymbolKey,x:number,y:number,w:number,h:number,direction:'RIGHT'|'DOWN'='RIGHT'):SymbolPorts {
 return {W:getSymbolPort(symbol,x,y,w,h,'W',.5,direction),E:getSymbolPort(symbol,x,y,w,h,'E',.5,direction),N:getSymbolPort(symbol,x,y,w,h,'N',.5,direction),S:getSymbolPort(symbol,x,y,w,h,'S',.5,direction)};
}

const labelSegmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

export function wrapLabelLines(text: string, maxWidthPx: number, fontSize = 12): string[] {
  const maxChars = Math.max(1, Math.floor(maxWidthPx / (fontSize * 0.55)));
  const result: string[] = [];
  for (const paragraph of text.split(/\r?\n/)) {
    const words = paragraph.split(/\s+/).filter(Boolean);
    let line = '', lineLength = 0;
    for (const word of words) {
      const units = [...labelSegmenter.segment(word)].map(part => part.segment);
      if (units.length > maxChars) {
        if (line) { result.push(line); line = ''; lineLength = 0; }
        for (let i = 0; i < units.length; i += maxChars) result.push(units.slice(i, i + maxChars).join(''));
      } else if (!line) { line = word; lineLength = units.length; }
      else if (lineLength + 1 + units.length <= maxChars) { line += ' ' + word; lineLength += 1 + units.length; }
      else { result.push(line); line = word; lineLength = units.length; }
    }
    if (line) result.push(line);
    if (!words.length) result.push('');
  }
  return result.length ? result : [''];
}

export function symbolLabelWidth(symbol:IsoSymbolKey,width:number){
 return width*((symbol==='decision'||symbol==='preparation')?.52:['manual_operation','data','display','manual_input'].includes(symbol)?.72:.82);
}

export function renderSymbolShape(symbol: IsoSymbolKey, x: number, y: number, w: number, h: number, style: NodeThemeStyle, direction: 'RIGHT' | 'DOWN' = 'RIGHT', label = ''): string {
  const common = `fill="${escapeXml(style.fill)}" stroke="${escapeXml(style.stroke)}" stroke-width="${style.strokeWidth ?? 1.75}"`;
  const rect = (rx = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" ${common}/>`;
  let shape: string;
  switch (symbol) {
    case 'data': shape = `<polygon points="${x + 16},${y} ${x + w},${y} ${x + w - 16},${y + h} ${x},${y + h}" ${common}/>`; break;
    case 'stored_data': shape = `<path d="M ${x + 14},${y} H ${x + w} Q ${x + w - 28},${y + h / 2} ${x + w},${y + h} H ${x + 14} Q ${x - 14},${y + h / 2} ${x + 14},${y} Z" ${common}/>`; break;
    case 'internal_storage': shape = `${rect()}<path d="M ${x + 20},${y} V ${y + h} M ${x},${y + 16} H ${x + w}" fill="none" stroke="${style.stroke}" stroke-width="${style.strokeWidth ?? 1.75}"/>`; break;
    case 'sequential_storage': shape = `<circle cx="${x + w / 2}" cy="${y + h / 2}" r="34" ${common}/><path d="M ${x + w / 2},${y + h / 2 + 34} H ${x + w}" fill="none" stroke="${style.stroke}" stroke-width="${style.strokeWidth ?? 1.75}"/>`; break;
    case 'direct_storage': shape = `<path d="M ${x + 12},${y} H ${x + w - 12} A 12,${h / 2} 0 0 1 ${x + w - 12},${y + h} H ${x + 12} A 12,${h / 2} 0 0 1 ${x + 12},${y} Z" ${common}/><path d="M ${x + w - 12},${y} A 12,${h / 2} 0 0 0 ${x + w - 12},${y + h}" fill="none" stroke="${style.stroke}"/>`; break;
    case 'document': shape = `<path d="M ${x},${y} H ${x + w} V ${y + h - 8} Q ${x + w * .75},${y + h + 4} ${x + w / 2},${y + h - 4} Q ${x + w * .25},${y + h - 12} ${x},${y + h - 4} Z" ${common}/>`; break;
    case 'manual_input': shape = `<polygon points="${x},${y + 16} ${x + w},${y} ${x + w},${y + h} ${x},${y + h}" ${common}/>`; break;
    case 'card': shape = `<polygon points="${x},${y + 18} ${x + 18},${y} ${x + w},${y} ${x + w},${y + h} ${x},${y + h}" ${common}/>`; break;
    case 'punched_tape': shape = `<path d="M ${x},${y + 6} Q ${x + w / 4},${y - 6} ${x + w / 2},${y + 6} T ${x + w},${y + 6} V ${y + h - 6} Q ${x + w * .75},${y + h + 6} ${x + w / 2},${y + h - 6} T ${x},${y + h - 6} Z" ${common}/>`; break;
    case 'display': shape = `<path d="M ${x + 20},${y} H ${x + w - 20} Q ${x + w + 20},${y + h / 2} ${x + w - 20},${y + h} H ${x + 20} Q ${x},${y + h * .75} ${x},${y + h / 2} Q ${x},${y + h * .25} ${x + 20},${y} Z" ${common}/>`; break;
    case 'predefined_process': shape = `${rect()}<path d="M ${x + 14},${y} V ${y + h} M ${x + w - 14},${y} V ${y + h}" fill="none" stroke="${style.stroke}"/>`; break;
    case 'manual_operation': shape = `<polygon points="${x},${y} ${x + w},${y} ${x + w - 14},${y + h} ${x + 14},${y + h}" ${common}/>`; break;
    case 'preparation': shape = `<polygon points="${x + 18},${y} ${x + w - 18},${y} ${x + w},${y + h / 2} ${x + w - 18},${y + h} ${x + 18},${y + h} ${x},${y + h / 2}" ${common}/>`; break;
    case 'decision': shape = `<polygon points="${x + w / 2},${y} ${x + w},${y + h / 2} ${x + w / 2},${y + h} ${x},${y + h / 2}" ${common}/>`; break;
    case 'parallel_mode': shape = direction === 'DOWN' ? `<path d="M ${x},${y + 4} H ${x + w} M ${x},${y + h - 4} H ${x + w}" fill="none" stroke="${style.stroke}" stroke-width="${style.strokeWidth ?? 1.75}"/>` : `<path d="M ${x + 4},${y} V ${y + h} M ${x + w - 4},${y} V ${y + h}" fill="none" stroke="${style.stroke}" stroke-width="${style.strokeWidth ?? 1.75}"/>`; break;
    case 'loop_start': shape = `<polygon points="${x + 14},${y} ${x + w},${y} ${x + w},${y + h} ${x},${y + h} ${x},${y + 14}" ${common}/>`; break;
    case 'loop_end': shape = `<polygon points="${x},${y} ${x + w},${y} ${x + w},${y + h - 14} ${x + w - 14},${y + h} ${x},${y + h}" ${common}/>`; break;
    case 'connector': shape = `<circle cx="${x + w / 2}" cy="${y + h / 2}" r="${Math.min(w, h) / 2}" ${common}/>`; break;
    case 'terminator': shape = rect(Math.min(w, h) / 2); break;
    case 'ellipsis': shape = [0, 1, 2].map(i => `<circle cx="${x + w / 2 + (i - 1) * 12}" cy="${y + h / 2}" r="3.5" fill="${style.stroke}"/>`).join(''); break;
    case 'annotation': shape = `<path d="M ${x + w},${y} H ${x + 10} V ${y + h} H ${x + w}" fill="none" stroke="${style.stroke}" stroke-width="${style.strokeWidth ?? 1.75}"/>`; break;
    case 'control_transfer': shape = `<polygon points="${x},${y} ${x},${y + h} ${x + w},${y + h / 2}" fill="none" stroke="${style.stroke}" stroke-width="${style.strokeWidth ?? 1.75}"/>`; break;
    case 'communication_link': shape = `<path d="M ${x},${y + h / 2} H ${fmt(x + w * 0.4)} L ${fmt(x + w * 0.44)},${fmt(y + h * 0.3)} L ${fmt(x + w * 0.48)},${fmt(y + h * 0.7)} L ${fmt(x + w * 0.52)},${fmt(y + h * 0.3)} L ${fmt(x + w * 0.56)},${fmt(y + h * 0.7)} L ${fmt(x + w * 0.6)},${y + h / 2} H ${x + w}" fill="none" stroke="${style.stroke}" stroke-width="${style.strokeWidth ?? 1.75}"/>`; break;
    case 'line': case 'dashed': shape = `<path d="M ${x},${y + h / 2} H ${x + w}" fill="none" stroke="${style.stroke}" stroke-width="${style.strokeWidth ?? 1.75}"${symbol === 'dashed' ? ' stroke-dasharray="6,4"' : ''}/>`; break;
    case 'process': default: shape = rect(); break;
  }
  if (!label) return shape;
  const safeWidth = symbolLabelWidth(symbol,w);
  const fontSize = 12;
  const lines = wrapLabelLines(label, safeWidth, fontSize);
  const lineHeight = Math.min(fontSize * 1.2, (h * 0.72) / Math.max(1, lines.length));
  const firstY = y + h / 2 - ((lines.length - 1) * lineHeight) / 2 + fontSize * 0.35;
  const tspans = lines.map((line, i) => `<tspan x="${x + w / 2}" y="${firstY + i * lineHeight}">${escapeXml(line)}</tspan>`).join('');
  return `${shape}<text text-anchor="middle" font-size="${fontSize}" font-family="${escapeXml(style.fontFamily ?? 'Arial, sans-serif')}" fill="${escapeXml(style.text)}">${tspans}</text>`;
}
