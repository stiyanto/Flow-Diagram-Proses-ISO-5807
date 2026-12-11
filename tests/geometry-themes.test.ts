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
