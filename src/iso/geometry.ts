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

export function getSymbolPorts(symbol: IsoSymbolKey, x: number, y: number, w: number, h: number, direction: 'RIGHT' | 'DOWN' = 'RIGHT'): SymbolPorts {
  let west = 0, east = w, north = 0, south = h;
  if (symbol === 'data') { west = 8; east = w - 8; }
  if (symbol === 'stored_data') east = w - 14;
  if (symbol === 'sequential_storage') { west = w / 2 - 34; east = w / 2 + 34; north = h / 2 - 34; }
  if (symbol === 'document') south = h - 4;
  if (symbol === 'manual_input') north = 8;
  if (symbol === 'punched_tape') { north = 3; south = h - 3; }
  if (symbol === 'manual_operation') { west = 7; east = w - 7; }
  if (symbol === 'parallel_mode') {
    // Port semantics follow the flow axis, regardless of caller-supplied shape dimensions.
    if (direction === 'RIGHT') { west = 0; east = w; north = h / 2; south = h / 2; }
    else { west = w / 2; east = w / 2; north = 0; south = h; }
  }
  if (symbol === 'connector') { west = 0; east = w; north = h / 2; south = h; /* corrected below for circle */
    west = w / 2 - Math.min(w, h) / 2; east = w / 2 + Math.min(w, h) / 2; north = h / 2 - Math.min(w, h) / 2; }
  return { W: { x: x + west, y: y + h / 2 }, E: { x: x + east, y: y + h / 2 }, N: { x: x + w / 2, y: y + north }, S: { x: x + w / 2, y: y + south } };
}

export function wrapLabelLines(text: string, maxWidthPx: number, fontSize = 12): string[] {
  const maxChars = Math.max(1, Math.floor(maxWidthPx / (fontSize * 0.55)));
  const result: string[] = [];
  for (const paragraph of text.split(/\r?\n/)) {
    const words = paragraph.split(/\s+/).filter(Boolean);
    let line = '';
    for (const word of words) {
      if (word.length > maxChars) {
        if (line) { result.push(line); line = ''; }
        for (let i = 0; i < word.length; i += maxChars) result.push(word.slice(i, i + maxChars));
      } else if (!line) line = word;
      else if ((line + ' ' + word).length <= maxChars) line += ' ' + word;
      else { result.push(line); line = word; }
    }
    if (line) result.push(line);
    if (!words.length) result.push('');
  }
  return result.length ? result : [''];
}

export function renderSymbolShape(symbol: IsoSymbolKey, x: number, y: number, w: number, h: number, style: NodeThemeStyle, direction: 'RIGHT' | 'DOWN' = 'RIGHT', label = ''): string {
  const common = `fill="${escapeXml(style.fill)}" stroke="${escapeXml(style.stroke)}" stroke-width="${style.strokeWidth ?? 1.75}"`;
  const rect = (rx = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" ${common}/>`;
  let shape: string;
  switch (symbol) {
    case 'data': shape = `<polygon points="${x + 16},${y} ${x + w},${y} ${x + w - 16},${y + h} ${x},${y + h}" ${common}/>`; break;
    case 'stored_data': shape = `<path d="M ${x + h / 2},${y} H ${x + w - 14} Q ${x + w},${y + h / 2} ${x + w - 14},${y + h} H ${x + h / 2} A ${h / 2},${h / 2} 0 0 1 ${x + h / 2},${y}" ${common}/>`; break;
    case 'internal_storage': shape = `${rect()}<path d="M ${x + 20},${y} V ${y + h} M ${x},${y + 16} H ${x + w}" fill="none" stroke="${style.stroke}" stroke-width="${style.strokeWidth ?? 1.75}"/>`; break;
    case 'sequential_storage': shape = `<circle cx="${x + w / 2}" cy="${y + h / 2}" r="34" ${common}/><path d="M ${x + w / 2},${y + h / 2 + 34} H ${x + w}" fill="none" stroke="${style.stroke}" stroke-width="${style.strokeWidth ?? 1.75}"/>`; break;
    case 'direct_storage': shape = `<path d="M ${x},${y} H ${x + w - 12} A 12,${h / 2} 0 0 1 ${x + w - 12},${y + h} H ${x} Z" ${common}/><path d="M ${x + w - 12},${y} A 12,${h / 2} 0 0 0 ${x + w - 12},${y + h}" fill="none" stroke="${style.stroke}"/>`; break;
    case 'document': shape = `<path d="M ${x},${y} H ${x + w} V ${y + h - 8} Q ${x + w * .75},${y + h + 4} ${x + w / 2},${y + h - 4} Q ${x + w * .25},${y + h - 12} ${x},${y + h - 4} Z" ${common}/>`; break;
    case 'manual_input': shape = `<polygon points="${x},${y + 16} ${x + w},${y} ${x + w},${y + h} ${x},${y + h}" ${common}/>`; break;
    case 'card': shape = `<polygon points="${x},${y + 18} ${x + 18},${y} ${x + w},${y} ${x + w},${y + h} ${x},${y + h}" ${common}/>`; break;
    case 'punched_tape': shape = `<path d="M ${x},${y + 6} Q ${x + w / 4},${y - 6} ${x + w / 2},${y + 6} T ${x + w},${y + 6} V ${y + h - 6} Q ${x + w * .75},${y + h + 6} ${x + w / 2},${y + h - 6} T ${x},${y + h - 6} Z" ${common}/>`; break;
    case 'display': shape = `<path d="M ${x + 20},${y} H ${x + w - 20} Q ${x + w},${y + h / 2} ${x + w - 20},${y + h} H ${x + 20} L ${x},${y + h / 2} Z" ${common}/>`; break;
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
    case 'control_transfer': shape = `<path d="M ${x},${y + h / 2} H ${fmt(x + w * 0.4)} L ${fmt(x + w * 0.45)},${fmt(y + h * 0.3)} H ${fmt(x + w * 0.55)} L ${fmt(x + w * 0.55)},${fmt(y + h * 0.7)} L ${fmt(x + w * 0.6)},${y + h / 2} H ${x + w}" fill="none" stroke="${style.stroke}" stroke-width="${style.strokeWidth ?? 1.75}"/>`; break;
    case 'communication_link': shape = `<path d="M ${x},${y + h / 2} H ${fmt(x + w * 0.4)} L ${fmt(x + w * 0.44)},${fmt(y + h * 0.3)} L ${fmt(x + w * 0.48)},${fmt(y + h * 0.7)} L ${fmt(x + w * 0.52)},${fmt(y + h * 0.3)} L ${fmt(x + w * 0.56)},${fmt(y + h * 0.7)} L ${fmt(x + w * 0.6)},${y + h / 2} H ${x + w}" fill="none" stroke="${style.stroke}" stroke-width="${style.strokeWidth ?? 1.75}"/>`; break;
    case 'line': case 'dashed': shape = `<path d="M ${x},${y + h / 2} H ${x + w}" fill="none" stroke="${style.stroke}" stroke-width="${style.strokeWidth ?? 1.75}"${symbol === 'dashed' ? ' stroke-dasharray="6,4"' : ''}/>`; break;
    case 'process': default: shape = rect(4); break;
  }
  if (!label) return shape;
  const safeWidth = (symbol === 'decision' || symbol === 'preparation') ? w * 0.52 : ['manual_operation', 'data', 'display', 'manual_input'].includes(symbol) ? w * 0.72 : w * 0.82;
  const fontSize = 12;
  const lines = wrapLabelLines(label, safeWidth, fontSize);
  const lineHeight = Math.min(fontSize * 1.2, (h * 0.72) / Math.max(1, lines.length));
  const firstY = y + h / 2 - ((lines.length - 1) * lineHeight) / 2 + fontSize * 0.35;
  const tspans = lines.map((line, i) => `<tspan x="${x + w / 2}" y="${firstY + i * lineHeight}">${escapeXml(line)}</tspan>`).join('');
  return `${shape}<text text-anchor="middle" font-size="${fontSize}" font-family="${escapeXml(style.fontFamily ?? 'Arial, sans-serif')}" fill="${escapeXml(style.text)}">${tspans}</text>`;
}
