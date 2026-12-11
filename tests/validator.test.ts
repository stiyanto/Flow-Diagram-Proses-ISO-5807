import { describe, expect, it } from 'vitest';
import { validateAndNormalizeSpec } from '../src/validator/validate.js';
import type { FlowchartSpec } from '../src/schema/flowchart.js';

const spec = (overrides: Partial<FlowchartSpec> = {}): FlowchartSpec => ({
  chart_type: 'business_process',
  title: 'SOP',
  direction: 'RIGHT',
  swimlane_orientation: 'horizontal',
  nodes: [{ id: 'start', symbol: 'terminator', label: 'Start' }, { id: 'work', symbol: 'process', label: 'Work' }],
  edges: [{ source: 'start', target: 'work' }],
  ...overrides,
});

describe('validateAndNormalizeSpec', () => {
  it('accepts a valid business process and generates stable edge ids', () => {
    const result = validateAndNormalizeSpec(spec());
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.normalizedSpec.edges[0]?.id).toBe('edge-1');
  });

  it('rejects duplicate node ids and dangling edge references', () => {
    const result = validateAndNormalizeSpec(spec({
      nodes: [{ id: 'x', symbol: 'process', label: 'A' }, { id: 'x', symbol: 'process', label: 'B' }],
      edges: [{ source: 'x', target: 'missing' }],
    }));
    expect(result.valid).toBe(false);
    expect(result.errors.map((issue) => issue.code)).toContain('DUPLICATE_NODE_ID');
    expect(result.errors.map((issue) => issue.code)).toContain('DANGLING_EDGE_TARGET');
  });

  it('rejects duplicate edge ids, swimlane ids, and annotation ids', () => {
    const duplicateEdges = validateAndNormalizeSpec(spec({ edges: [
      { id: 'same', source: 'start', target: 'work' },
      { id: 'same', source: 'start', target: 'work' },
    ] }));
    expect(duplicateEdges.errors.some((issue) => issue.code === 'DUPLICATE_EDGE_ID')).toBe(true);

    const duplicateLanes = validateAndNormalizeSpec(spec({
      swimlanes: [{ id: 'lane', title: 'A' }, { id: 'lane', title: 'B' }],
    }));
    expect(duplicateLanes.errors.some((issue) => issue.code === 'DUPLICATE_SWIMLANE_ID')).toBe(true);

    const duplicateAnnotations = validateAndNormalizeSpec(spec({ annotations: [
      { id: 'note', text: 'One', target_ids: ['work'] },
      { id: 'note', text: 'Two', target_ids: ['work'] },
    ] }));
    expect(duplicateAnnotations.errors.some((issue) => issue.code === 'DUPLICATE_ANNOTATION_ID')).toBe(true);
  });

  it('downgrades Clause 11 incompatibility to warning unless strict ISO is enabled', () => {
    const incompatible = spec({ chart_type: 'data_flowchart', nodes: [{ id: 'd', symbol: 'decision', label: 'Choice' }], edges: [] });
    const lenient = validateAndNormalizeSpec(incompatible);
    expect(lenient.valid).toBe(true);
    expect(lenient.warnings.some((issue) => issue.code === 'CLAUSE_11_SYMBOL_INCOMPATIBLE')).toBe(true);
    const strict = validateAndNormalizeSpec(incompatible, { strict_iso: true });
    expect(strict.valid).toBe(false);
    expect(strict.errors.some((issue) => issue.code === 'CLAUSE_11_SYMBOL_INCOMPATIBLE')).toBe(true);
  });

  it('pairs loop boundaries by identifier or normalized label without a loop-back edge', () => {
    const nodes = [
      { id: 'ls', symbol: 'loop_start', label: 'Begin', identifier: ' L1 ' },
      { id: 'le', symbol: 'loop_end', label: 'Finish', identifier: 'l1' },
    ] as const;
    expect(validateAndNormalizeSpec(spec({ chart_type: 'program_flowchart', nodes: [...nodes], edges: [] })).valid).toBe(true);
    const unmatched = validateAndNormalizeSpec(spec({ chart_type: 'program_flowchart', nodes: [nodes[0]], edges: [] }));
    expect(unmatched.errors.some((issue) => issue.code === 'UNPAIRED_LOOP_START')).toBe(true);
    const emptyLabels = validateAndNormalizeSpec(spec({ chart_type: 'program_flowchart', nodes: [
      { id: 'blank-start', symbol: 'loop_start', label: '' },
      { id: 'blank-end', symbol: 'loop_end', label: '' },
    ], edges: [] }));
    expect(emptyLabels.errors.map((issue) => issue.code)).toEqual(expect.arrayContaining(['UNPAIRED_LOOP_START', 'UNPAIRED_LOOP_END']));
  });

  it('accepts N:1 connector pairing and rejects unpaired connectors in strict mode', () => {
    const connectors = [
      { id: 'out1', symbol: 'connector', label: 'A', identifier: 'A' },
      { id: 'out2', symbol: 'connector', label: 'A', identifier: 'A' },
      { id: 'in', symbol: 'connector', label: 'A', identifier: 'A' },
      { id: 'p1', symbol: 'process', label: 'P1' }, { id: 'p2', symbol: 'process', label: 'P2' },
    ] as const;
    const paired = validateAndNormalizeSpec(spec({ nodes: [...connectors], edges: [
      { source: 'p1', target: 'out1' }, { source: 'p2', target: 'out2' }, { source: 'in', target: 'p1' },
    ] }), { strict_iso: true });
    expect(paired.errors.some((issue) => issue.code === 'UNPAIRED_CONNECTOR')).toBe(false);
    const unpaired = validateAndNormalizeSpec(spec({ nodes: [{ id: 'c', symbol: 'connector', label: 'C' }], edges: [] }), { strict_iso: true });
    expect(unpaired.errors.some((issue) => issue.code === 'UNPAIRED_CONNECTOR')).toBe(true);
  });

  it('does not let bidirectional connectors satisfy either side of a pair', () => {
    const bothWays = validateAndNormalizeSpec(spec({
      nodes: [{ id: 'c', symbol: 'connector', label: 'A', identifier: 'A' }, { id: 'p', symbol: 'process', label: 'P' }],
      edges: [{ source: 'p', target: 'c' }, { source: 'c', target: 'p' }],
    }), { strict_iso: true });
    expect(bothWays.errors.some((issue) => issue.code === 'UNPAIRED_CONNECTOR')).toBe(true);

    const mixedWithoutIncomingOnly = validateAndNormalizeSpec(spec({
      nodes: [
        { id: 'both', symbol: 'connector', label: 'A', identifier: 'A' },
        { id: 'out', symbol: 'connector', label: 'A', identifier: 'A' },
        { id: 'p', symbol: 'process', label: 'P' },
      ],
      edges: [{ source: 'p', target: 'both' }, { source: 'both', target: 'p' }, { source: 'out', target: 'p' }],
    }), { strict_iso: true });
    expect(mixedWithoutIncomingOnly.errors.some((issue) => issue.code === 'UNPAIRED_CONNECTOR')).toBe(true);

    const mixedWithoutOutgoingOnly = validateAndNormalizeSpec(spec({
      nodes: [
        { id: 'both', symbol: 'connector', label: 'A', identifier: 'A' },
        { id: 'in', symbol: 'connector', label: 'A', identifier: 'A' },
        { id: 'p', symbol: 'process', label: 'P' },
      ],
      edges: [{ source: 'p', target: 'both' }, { source: 'both', target: 'p' }, { source: 'p', target: 'in' }],
    }), { strict_iso: true });
    expect(mixedWithoutOutgoingOnly.errors.some((issue) => issue.code === 'UNPAIRED_CONNECTOR')).toBe(true);
  });

  it('extracts connected annotation nodes, rejects isolated ones, and aligns direction to swimlane orientation', () => {
    const result = validateAndNormalizeSpec(spec({
      direction: 'DOWN', swimlane_orientation: 'horizontal', swimlanes: [{ id: 'lane', title: 'Team' }],
      nodes: [{ id: 'p', symbol: 'process', label: 'Work' }, { id: 'note', symbol: 'annotation', label: 'Note' }],
      edges: [{ source: 'p', target: 'note' }],
    }));
    expect(result.normalizedSpec.nodes.map((node) => node.id)).toEqual(['p']);
    expect(result.normalizedSpec.annotations).toContainEqual({ id: 'note', text: 'Note', target_ids: ['p'] });
    expect(result.normalizedSpec.direction).toBe('RIGHT');
    expect(result.warnings.some((issue) => issue.code === 'DIRECTION_NORMALIZED')).toBe(true);
    const isolated = validateAndNormalizeSpec(spec({ nodes: [{ id: 'note', symbol: 'annotation', label: 'Note' }], edges: [] }));
    expect(isolated.errors.some((issue) => issue.code === 'ANNOTATION_WITHOUT_EDGE')).toBe(true);
  });

  it('warns for decision exits and missing ISO 9001 document control fields', () => {
    const result = validateAndNormalizeSpec(spec({ nodes: [{ id: 'd', symbol: 'decision', label: 'Choose' }], edges: [] }));
    expect(result.warnings.some((issue) => issue.code === 'DECISION_FEWER_THAN_TWO_EXITS')).toBe(true);
    expect(result.warnings.filter((issue) => issue.clause === '7.5')).toHaveLength(3);
  });

  it('warns or errors when data flow processes lack adjacent data symbols', () => {
    const input = spec({ chart_type: 'data_flowchart', nodes: [{ id: 'p', symbol: 'process', label: 'Transform' }], edges: [] });
    expect(validateAndNormalizeSpec(input).warnings.some((issue) => issue.code === 'DATA_FLOW_PROCESS_ADJACENCY')).toBe(true);
    expect(validateAndNormalizeSpec(input, { strict_iso: true }).errors.some((issue) => issue.code === 'DATA_FLOW_PROCESS_ADJACENCY')).toBe(true);
  });
});
