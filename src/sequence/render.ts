import type { SequenceSpec } from './schema.js';
import { wrapLabelLines } from '../iso/geometry.js';
import type { ResolvedTheme } from '../themes/presets.js';

type Box={x:number;y:number;width:number;height:number};
type Head=Box&{id:string;center:number;nameLines:string[];technologyLines:string[]};
type Message={id:string;source:string;target:string;kind:'call'|'return'|'async';x1:number;x2:number;y:number;labelBounds:Box;lines:string[]};
export type SequenceLayout={width:number;height:number;heads:Head[];messages:Message[];lifelineBottom:number;metadata:string[];keyTop:number};
const esc=(s:string)=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
const safe=(s:string)=>Buffer.from(s).toString('base64url');

export function layoutSequence(spec:SequenceSpec):SequenceLayout{
 const width=300+(spec.participants.length-1)*260;
 const metadata=[...wrapLabelLines(`sd ${spec.title}`,width-48,18),...wrapLabelLines('UML-inspired Sequence | Skenario konseptual',width-48,11),...wrapLabelLines(`Lingkup: ${spec.scope}`,width-48,12),...spec.preconditions.flatMap(p=>wrapLabelLines(`Prasyarat: ${p}`,width-48,11))];
 const headTop=36+metadata.length*22;
 const content=spec.participants.map(p=>({nameLines:wrapLabelLines(p.name,180,13),technologyLines:p.technology?wrapLabelLines(p.technology,180,11):[]}));
 if(content.some(c=>c.nameLines.length+c.technologyLines.length>6))throw new Error('Participant header is too long; shorten its name or technology.');
 const headHeight=Math.max(72,...content.map(c=>36+c.nameLines.length*16+c.technologyLines.length*14));
 const heads=spec.participants.map((p,i)=>({id:p.id,x:50+i*260,y:headTop,width:200,height:headHeight,center:150+i*260,...content[i]!}));
 const byId=new Map(heads.map(p=>[p.id,p]));let cursor=headTop+headHeight+26;
 const messages=spec.messages.map((m,i)=>{
  const x1=byId.get(m.source)!.center,x2=byId.get(m.target)!.center,labelWidth=Math.min(340,Math.abs(x2-x1)-32);
  const lines=wrapLabelLines(`${i+1}. ${m.label}`,labelWidth-8,12),height=lines.length*15+8;
  const labelBounds={x:(x1+x2-labelWidth)/2,y:cursor,width:labelWidth,height},y=cursor+height+10;
  cursor=y+26;return {id:m.id,source:m.source,target:m.target,kind:m.kind,x1,x2,y,labelBounds,lines};
 });
 const lifelineBottom=cursor+6,keyTop=lifelineBottom+32,height=keyTop+110;
 return {width,height,heads,messages,lifelineBottom,metadata,keyTop};
}

export function verifySequenceLayout(layout:SequenceLayout){
 const warnings:string[]=[],heads=new Map(layout.heads.map(h=>[h.id,h]));let previous=0;
 const inBounds=(b:Box)=>Number.isFinite(b.x+b.y+b.width+b.height)&&b.x>=12&&b.y>=12&&b.x+b.width<=layout.width-12&&b.y+b.height<=layout.height-12;
 for(let i=0;i<layout.heads.length;i++){
  const h=layout.heads[i]!;
  if(!inBounds(h)||Math.abs(h.center-h.x-h.width/2)>.01)warnings.push(`Participant outside frame or misaligned: ${h.id}`);
  for(const other of layout.heads.slice(i+1))if(h.x<other.x+other.width&&h.x+h.width>other.x&&h.y<other.y+other.height&&h.y+h.height>other.y)warnings.push(`Participant overlap: ${h.id}, ${other.id}`);
 }
 for(const m of layout.messages){
  const s=heads.get(m.source),t=heads.get(m.target);
  if(!s||!t||Math.abs(m.x1-s.center)>.01||Math.abs(m.x2-t.center)>.01)warnings.push(`Message detached from lifeline: ${m.id}`);
  if(!Number.isFinite(m.y)||m.y<=previous||m.y>=layout.lifelineBottom)warnings.push(`Invalid message order: ${m.id}`);
  if(s&&m.labelBounds.y<=s.y+s.height)warnings.push(`Message overlaps participant header: ${m.id}`);
  if(!inBounds(m.labelBounds)||m.labelBounds.y+m.labelBounds.height>m.y-6||m.labelBounds.y<=previous+6)warnings.push(`Message label collision: ${m.id}`);
  previous=m.y;
 }
 return {ok:warnings.length===0,warnings};
}

function messageStroke(x1:number,x2:number,y:number,kind:Message['kind'],stroke:string){
 const direction=Math.sign(x2-x1),base=x2-direction*8;
 const line=`<path d="M ${x1} ${y} H ${kind==='call'?base:x2}" fill="none" stroke="${esc(stroke)}" stroke-width="1.75"${kind==='return'?' stroke-dasharray="7 5"':''}/>`;
 const arrow=kind==='call'?`<polygon points="${base},${y-4} ${x2},${y} ${base},${y+4}" fill="${esc(stroke)}"/>`:`<path d="M ${base} ${y-4} L ${x2} ${y} L ${base} ${y+4}" fill="none" stroke="${esc(stroke)}" stroke-width="1.75"/>`;
 return line+arrow;
}

export function renderSequence(spec:SequenceSpec,theme:ResolvedTheme){
 const layout=layoutSequence(spec),geometry=verifySequenceLayout(layout);
 if(!geometry.ok)throw new Error(geometry.warnings.join('; '));
 const font=esc(theme.fontFamily),text=esc(theme.edgeStyle.labelText),stroke=theme.edgeStyle.stroke;
 const metadata=layout.metadata.map((line,i)=>`<text x="24" y="${34+i*22}" font-family="${font}" font-size="${i===0?18:11}" fill="${text}">${esc(line)}</text>`).join('');
 const heads=layout.heads.map((h,i)=>{
  const p=spec.participants[i]!,style=theme.nodeStyles[p.kind==='actor'?'terminator':p.kind==='datastore'?'stored_data':'process'];
  return `<g id="participant-${safe(h.id)}"><rect x="${h.x}" y="${h.y}" width="${h.width}" height="${h.height}" fill="${esc(style.fill)}" stroke="${esc(style.stroke)}" stroke-width="1.75"/><text x="${h.center}" y="${h.y+14}" text-anchor="middle" font-family="${font}" font-size="10" fill="${esc(style.text)}">[${p.kind}]</text><text text-anchor="middle" font-family="${font}" font-size="13" fill="${esc(style.text)}">${h.nameLines.map((line,j)=>`<tspan x="${h.center}" y="${h.y+34+j*16}">${esc(line)}</tspan>`).join('')}</text><text text-anchor="middle" font-family="${font}" font-size="11" fill="${esc(style.text)}">${h.technologyLines.map((line,j)=>`<tspan x="${h.center}" y="${h.y+36+h.nameLines.length*16+j*14}">${esc(line)}</tspan>`).join('')}</text></g>`;
 }).join('');
 const lifelines=layout.heads.map(h=>`<path id="lifeline-${safe(h.id)}" d="M ${h.center} ${h.y+h.height} V ${layout.lifelineBottom}" fill="none" stroke="${esc(stroke)}" stroke-width="1" stroke-dasharray="5 5"/>`).join('');
 const messages=layout.messages.map(m=>`<g id="message-${safe(m.id)}" data-kind="${m.kind}">${messageStroke(m.x1,m.x2,m.y,m.kind,stroke)}<g id="message-label-${safe(m.id)}"><rect x="${m.labelBounds.x}" y="${m.labelBounds.y}" width="${m.labelBounds.width}" height="${m.labelBounds.height}" fill="${esc(theme.background)}"/><text text-anchor="middle" font-family="${font}" font-size="12" fill="${text}">${m.lines.map((line,j)=>`<tspan x="${m.labelBounds.x+m.labelBounds.width/2}" y="${m.labelBounds.y+16+j*15}">${esc(line)}</tspan>`).join('')}</text></g></g>`).join('');
 const key=['call','return','async'].map((kind,i)=>{const x=24+i*(layout.width-48)/3;return `<g>${messageStroke(x,x+48,layout.keyTop+12,kind as Message['kind'],stroke)}<text x="${x+60}" y="${layout.keyTop+16}" font-family="${font}" font-size="11" fill="${text}">${kind==='call'?'Panggilan sinkron':kind==='return'?'Balasan / reply':'Pesan asinkron'}</text></g>`;}).join('');
 const keyText=['Urutan pesan dibaca dari atas ke bawah; jarak vertikal bukan durasi.','Garis putus-putus vertikal = lifeline. Melintas lifeline lain bukan pengiriman ke pihak tersebut.'].flatMap(line=>wrapLabelLines(line,layout.width-48,11));
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${layout.width}" height="${layout.height}" viewBox="0 0 ${layout.width} ${layout.height}"><g id="sequence-background"><rect width="${layout.width}" height="${layout.height}" fill="${esc(theme.background)}"/><rect x="12" y="12" width="${layout.width-24}" height="${layout.height-24}" fill="none" stroke="${esc(stroke)}"/></g><g id="sequence-metadata">${metadata}</g><g id="sequence-lifelines">${lifelines}</g><g id="sequence-participants">${heads}</g><g id="sequence-messages">${messages}</g><g id="sequence-key">${key}${keyText.map((line,i)=>`<text x="24" y="${layout.keyTop+48+i*18}" font-family="${font}" font-size="11" fill="${text}">${esc(line)}</text>`).join('')}</g></svg>`;
 return {svg,layout,geometry};
}
