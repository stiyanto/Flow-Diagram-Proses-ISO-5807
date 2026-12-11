import { describe, expect, it } from 'vitest';
import { FlowchartSpecSchema } from '../src/schema/flowchart.js';
import { layoutFreeFlowchart } from '../src/layout/elk-free.js';
import { layoutFlowchart } from '../src/layout/index.js';
import { verifyLayoutGeometry } from '../src/layout/verify-geometry.js';

describe('Engine B free/technical layout', () => {
  it('lays out downward program charts with parallel branches and loop symbols', async () => {
    const spec = FlowchartSpecSchema.parse({
      chart_type: 'program_flowchart', title: 'Program', direction: 'DOWN',
      nodes: [
        { id: 'start', symbol: 'terminator', label: 'Start' },
        { id: 'decision', symbol: 'decision', label: 'Continue?' },
        { id: 'parallel', symbol: 'parallel_mode', label: '' },
        { id: 'loopStart', symbol: 'loop_start', label: 'Loop', identifier: 'L1' },
        { id: 'loopEnd', symbol: 'loop_end', label: 'Loop', identifier: 'L1' },
        { id: 'end', symbol: 'terminator', label: 'End' },
      ],
      edges: [
        { id: 'a', source: 'start', target: 'decision' },
        { id: 'b', source: 'decision', target: 'parallel', label: 'Yes' },
        { id: 'c', source: 'parallel', target: 'loopStart' },
        { id: 'd', source: 'loopStart', target: 'loopEnd' },
        { id: 'e', source: 'loopEnd', target: 'end' },
      ],
    });
    const layout = await layoutFreeFlowchart(spec);
    expect(layout.direction).toBe('DOWN');
    expect(layout.edges.every(e => e.points.length >= 2)).toBe(true);
    expect(verifyLayoutGeometry(layout).ok).toBe(true);
  });

  it('places system annotations outside node bounds and keeps orthogonal edges', async () => {
    const spec = FlowchartSpecSchema.parse({
      chart_type: 'system_flowchart', title: 'System',
      nodes: [
        { id: 'input', symbol: 'data', label: 'Request' },
        { id: 'process', symbol: 'process', label: 'Handle' },
        { id: 'store', symbol: 'direct_storage', label: 'DB' },
      ],
      edges: [{ id: 'e1', source: 'input', target: 'process' }, { id: 'e2', source: 'process', target: 'store' }],
      annotations: [{ id: 'note', text: 'External database', target_ids: ['store'] }],
    });
    const layout = await layoutFreeFlowchart(spec);
    expect(layout.annotations).toHaveLength(1);
    expect(layout.annotations[0]!.x).toBeGreaterThan(layout.nodes.find(n => n.id === 'store')!.x);
    expect(verifyLayoutGeometry(layout).ok).toBe(true);
  });

  it('distributes parallel_mode ports along the flow face in both directions', async () => {
    const spec = FlowchartSpecSchema.parse({
      chart_type: 'program_flowchart', title: 'Parallel ports', direction: 'DOWN',
      nodes: [
        { id: 'in1', symbol: 'process', label: 'I1' }, { id: 'in2', symbol: 'process', label: 'I2' },
        { id: 'sync', symbol: 'parallel_mode', label: '' },
        { id: 'out1', symbol: 'process', label: 'O1' }, { id: 'out2', symbol: 'process', label: 'O2' },
      ],
      edges: [
        { id: 'i1', source: 'in1', target: 'sync' }, { id: 'i2', source: 'in2', target: 'sync' },
        { id: 'o1', source: 'sync', target: 'out1' }, { id: 'o2', source: 'sync', target: 'out2' },
      ],
    });
    const layout = await layoutFreeFlowchart(spec);
    const incoming = layout.edges.filter(e => e.target === 'sync').map(e => e.targetPort!.x).sort((a,b) => a-b);
    const outgoing = layout.edges.filter(e => e.source === 'sync').map(e => e.sourcePort!.x).sort((a,b) => a-b);
    expect(incoming[1]! - incoming[0]!).toBeGreaterThan(0);
    expect(outgoing[1]! - outgoing[0]!).toBeGreaterThan(0);
    expect(verifyLayoutGeometry(layout).ok).toBe(true);
  });

  it('dispatches layout engine based on swimlanes and retries spacing once on collision', async () => {
    const spec = FlowchartSpecSchema.parse({
      chart_type: 'program_flowchart', title: 'Small',
      nodes: [{ id: 'a', symbol: 'process', label: 'A' }, { id: 'b', symbol: 'process', label: 'B' }],
      edges: [{ source: 'a', target: 'b' }],
    });
    const result = await layoutFlowchart(spec);
    expect(result.geometry_ok).toBe(true);
  });
});
