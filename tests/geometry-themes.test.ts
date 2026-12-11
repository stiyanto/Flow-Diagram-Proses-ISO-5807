import { describe, it, expect } from 'vitest';
import { ISO_SYMBOLS } from '../src/iso/symbols.js';
import { getDefaultSize, getSymbolPorts, renderSymbolShape, wrapLabelLines } from '../src/iso/geometry.js';
import { resolveTheme } from '../src/themes/presets.js';

describe('ISO 5807 geometry & themes', () => {
  it('computes valid shape SVG and W/E/N/S boundary ports for every node symbol', () => {
    const nodeSymbols = Object.values(ISO_SYMBOLS).filter((s) => s.category !== 'Line' && s.key !== 'annotation');
    for (const sym of nodeSymbols) {
      const { width, height } = getDefaultSize(sym.key, 'RIGHT');
      const ports = getSymbolPorts(sym.key, 100, 200, width, height, 'RIGHT');
      expect(ports.W.x).toBeGreaterThanOrEqual(100);
      expect(ports.E.x).toBeLessThanOrEqual(100 + width);
      expect(ports.N.y).toBeGreaterThanOrEqual(200);
      expect(ports.S.y).toBeLessThanOrEqual(200 + height);
      const svg = renderSymbolShape(sym.key, 100, 200, width, height, { fill: '#FFFFFF', stroke: '#1E293B', text: '#0F172A' }, 'RIGHT');
      expect(svg).not.toContain('rotate(');
      expect(svg).not.toContain('<foreignObject');
    }
  });

  it('orients parallel_mode perpendicular to flow direction', () => {
    const rightSize = getDefaultSize('parallel_mode', 'RIGHT');
    const downSize = getDefaultSize('parallel_mode', 'DOWN');
    expect(rightSize.height).toBeGreaterThan(rightSize.width);
    expect(downSize.width).toBeGreaterThan(downSize.height);
  });

  it('uses exact boundary ports for asymmetric symbols and explicit parallel flow direction', () => {
    expect(getSymbolPorts('data', 10, 20, 168, 72)).toEqual({
      W: { x: 18, y: 56 }, E: { x: 170, y: 56 }, N: { x: 94, y: 20 }, S: { x: 94, y: 92 },
    });
    expect(getSymbolPorts('stored_data', 10, 20, 168, 72)).toEqual({
      W: { x: 10, y: 56 }, E: { x: 164, y: 56 }, N: { x: 94, y: 20 }, S: { x: 94, y: 92 },
    });
    expect(getSymbolPorts('manual_operation', 10, 20, 168, 72)).toEqual({
      W: { x: 17, y: 56 }, E: { x: 171, y: 56 }, N: { x: 94, y: 20 }, S: { x: 94, y: 92 },
    });
    expect(getSymbolPorts('parallel_mode', 10, 20, 200, 40, 'RIGHT')).toEqual({
      W: { x: 14, y: 40 }, E: { x: 206, y: 40 }, N: { x: 110, y: 40 }, S: { x: 110, y: 40 },
    });
    expect(getSymbolPorts('parallel_mode', 10, 20, 40, 200, 'DOWN')).toEqual({
      W: { x: 30, y: 120 }, E: { x: 30, y: 120 }, N: { x: 30, y: 24 }, S: { x: 30, y: 216 },
    });
  });

  it('draws parallel bars perpendicular to the explicit flow direction at any dimensions', () => {
    const style = { fill: '#FFFFFF', stroke: '#1E293B', text: '#0F172A' };
    expect(renderSymbolShape('parallel_mode', 10, 20, 200, 40, style, 'RIGHT'))
      .toContain('M 14,20 V 60 M 206,20 V 60');
    expect(renderSymbolShape('parallel_mode', 10, 20, 40, 200, style, 'DOWN'))
      .toContain('M 10,24 H 50 M 10,216 H 50');
  });

  it('renders an unfilled right-pointing control-transfer triangle and jagged communication link', () => {
    const style = { fill: 'none', stroke: '#334155', text: '#0F172A' };
    const control = renderSymbolShape('control_transfer', 0, 0, 100, 20, style);
    const communication = renderSymbolShape('communication_link', 0, 0, 100, 20, style);
    expect(control).toContain('<polygon points="0,0 0,20 100,10" fill="none"');
    expect(control).not.toContain('<path');
    expect(communication).toContain('L 44,6 L 48,14 L 52,6 L 56,14');
    expect(control).not.toBe(communication);
  });

  it('wraps long Indonesian labels into bounded lines for narrow shapes', () => {
    const lines = wrapLabelLines('Verifikasi Kelengkapan Dokumen Kontrak Vendor Tahap Akhir', 96, 11);
    expect(lines.length).toBeGreaterThanOrEqual(3);
    expect(lines.every((l) => l.length <= 20)).toBe(true);
    const shape = renderSymbolShape('decision', 0, 0, 144, 88,
      { fill: '#FFFFFF', stroke: '#1E293B', text: '#0F172A' }, 'RIGHT',
      'Verifikasi Kelengkapan Dokumen Kontrak Vendor Tahap Akhir');
    expect((shape.match(/<tspan\b/g) ?? []).length).toBeGreaterThanOrEqual(3);
  });

  it('provides monochrome-first corporate default theme and supports custom overrides', () => {
    const corp = resolveTheme('corporate');
    expect(corp.nodeStyles.process.fill).toBe('#FFFFFF');
    expect(corp.nodeStyles.decision.fill).toBe('#FFFFFF');
    expect(corp.nodeStyles.process.stroke).toBe('#1E293B');
    expect(corp.nodeStyles.terminator.stroke).toBe('#1E3A5F');
    const mono = resolveTheme('iso-monochrome');
    expect(mono.nodeStyles.process.stroke).toBe('#000000');
    const colorful = resolveTheme('colorful');
    expect(colorful.nodeStyles.decision.fill).not.toBe('#FFFFFF');
    const custom = resolveTheme('corporate', { accent: '#0B4F6C' });
    expect(custom.nodeStyles.terminator.stroke).toBe('#0B4F6C');
  });
});

it('keeps Unicode graphemes intact at long-word wrapping boundaries',()=>{
 for(const word of ['a'.repeat(19)+'😀','a'.repeat(19)+'👩🏽‍💻','a'.repeat(19)+'e\u0301','a'.repeat(19)+'🇮🇩']){
  const lines=wrapLabelLines(word,132,12);
  expect(lines.join('')).toBe(word);
  expect(lines.every(line=>Buffer.from(line).toString('utf8')===line)).toBe(true);
  const tail=new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(word);
  const last=[...tail].at(-1)!.segment;
  expect(lines.some(line=>line.endsWith(last))).toBe(true);
 }
});
