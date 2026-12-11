import { describe, it, expect } from 'vitest';
import { ISO_SYMBOLS, listIsoSymbols } from '../src/iso/symbols.js';
import { isSymbolAllowed } from '../src/iso/matrix.js';
import { FlowchartSpecSchema, GenerateOptionsSchema } from '../src/schema/flowchart.js';

describe('ISO 5807 catalog & schemas', () => {
  it('registers all 25 ISO 5807 symbol definitions (including loop_start/loop_end)', () => {
    const keys = Object.keys(ISO_SYMBOLS);
    expect(keys.length).toBeGreaterThanOrEqual(25);
    expect(ISO_SYMBOLS.decision.clause).toBe('9.2.2.4');
    expect(ISO_SYMBOLS.terminator.clause).toBe('9.4.2');
    expect(ISO_SYMBOLS.parallel_mode.clause).toBe('9.2.2.5');
  });

  it('enforces Clause 11 matrix compatibility per chart type', () => {
    expect(isSymbolAllowed('decision', 'program_flowchart')).toBe('yes');
    expect(isSymbolAllowed('decision', 'data_flowchart')).toBe('no');
    expect(isSymbolAllowed('document', 'program_flowchart')).toBe('no');
    expect(isSymbolAllowed('document', 'business_process')).toBe('yes');
    expect(isSymbolAllowed('card', 'business_process')).toBe('warn');
    expect(isSymbolAllowed('preparation', 'program_network')).toBe('no');
    expect(isSymbolAllowed('decision', 'program_network')).toBe('no');
    expect(isSymbolAllowed('loop_start', 'business_process')).toBe('warn');
    expect(isSymbolAllowed('loop_end', 'business_process')).toBe('warn');
  });

  it('defaults theme to corporate and page_size to auto', () => {
    const opts = GenerateOptionsSchema.parse({});
    expect(opts.theme).toBe('corporate');
    expect(opts.page_size).toBe('auto');
    expect(opts.output_format).toBe('both');
  });

  it('parses minimal valid FlowchartSpec', () => {
    const parsed = FlowchartSpecSchema.parse({
      chart_type: 'business_process',
      title: 'SOP-01',
      nodes: [{ id: 'a', symbol: 'terminator', label: 'Mulai' }],
      edges: [],
    });
    expect(parsed.direction).toBe('RIGHT');
    expect(listIsoSymbols('program_flowchart').some((s) => s.key === 'loop_start')).toBe(true);
  });
});
