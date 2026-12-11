import { describe, expect, it } from 'vitest';
import { FlowchartSpecSchema } from '../src/schema/flowchart.js';
import { layoutSwimlaneGrid } from '../src/layout/swimlane-grid.js';
import { routeSwimlaneEdges } from '../src/layout/channel-router.js';
import { verifyLayoutGeometry } from '../src/layout/verify-geometry.js';

describe('Engine A swimlane layout', () => {
  it('routes horizontal two lane flows with orthogonal, port-snapped edges', async () => {
    const spec = FlowchartSpecSchema.parse({
      chart_type: 'business_process', title: 'SOP', swimlane_orientation: 'horizontal',
      swimlanes: [{ id: 'requester', title: 'Pemohon' }, { id: 'approver', title: 'Approver' }],
      nodes: [
        { id: 'start', symbol: 'terminator', label: 'Mulai', swimlane: 'requester' },
        { id: 'send', symbol: 'process', label: 'Kirim', swimlane: 'requester' },
        { id: 'check', symbol: 'decision', label: 'Sesuai?', swimlane: 'approver' },
        { id: 'revise', symbol: 'process', label: 'Revisi', swimlane: 'requester' },
        { id: 'resend', symbol: 'process', label: 'Kirim Ulang', swimlane: 'requester' },
        { id: 'end', symbol: 'terminator', label: 'Selesai', swimlane: 'approver' },
      ],
      edges: [
        { id: 'e1', source: 'start', target: 'send' }, { id: 'e2', source: 'send', target: 'check' },
        { id: 'e3', source: 'check', target: 'end', kind: 'yes', label: 'Ya' },
        { id: 'e4', source: 'check', target: 'revise', kind: 'no', label: 'Tidak' },
        { id: 'e5', source: 'revise', target: 'resend' }, { id: 'e6', source: 'resend', target: 'check', kind: 'loop' },
      ],
    });
    const layout = routeSwimlaneEdges(await layoutSwimlaneGrid(spec));
    expect(verifyLayoutGeometry(layout)).toEqual({ ok: true, warnings: [] });
    for (const edge of layout.edges) {
      expect(edge.points.length).toBeGreaterThanOrEqual(2);
      for (let i = 1; i < edge.points.length; i++) {
        expect(edge.points[i].x === edge.points[i - 1].x || edge.points[i].y === edge.points[i - 1].y).toBe(true);
      }
    }
  });

  it('stacks vertical swimlanes side by side with aligned node rows', async () => {
    const spec = FlowchartSpecSchema.parse({
      chart_type: 'business_process', title: 'Vertical', swimlane_orientation: 'vertical', direction: 'DOWN',
      swimlanes: [{ id: 'a', title: 'A' }, { id: 'b', title: 'B' }],
      nodes: [{ id: 'a1', symbol: 'process', label: 'A1', swimlane: 'a' }, { id: 'b1', symbol: 'process', label: 'B1', swimlane: 'b' }],
      edges: [],
    });
    const layout = routeSwimlaneEdges(await layoutSwimlaneGrid(spec));
    expect(layout.lanes[0].x + layout.lanes[0].width).toBeLessThanOrEqual(layout.lanes[1].x);
    expect(layout.nodes.find(n => n.id === 'a1')?.y).toBe(layout.nodes.find(n => n.id === 'b1')?.y);
    expect(verifyLayoutGeometry(layout).ok).toBe(true);
  });

  it('separates shared cross-lane corridor tracks by at least 14px in dense cells', async () => {
    const nodes = [
      ...['a', 'b'].flatMap(lane => ['1', '2', '3'].map(i => ({ id: `${lane}${i}`, symbol: 'process' as const, label: `${lane}${i}`, swimlane: lane }))),
    ];
    const edges = ['1', '2', '3'].map((i, index) => ({ id: `cross${i}`, source: `a${i}`, target: `b${i}`, kind: 'normal' as const }));
    const spec = FlowchartSpecSchema.parse({
      chart_type: 'business_process', title: 'Dense', swimlane_orientation: 'horizontal',
      swimlanes: [{ id: 'a', title: 'A' }, { id: 'b', title: 'B' }], nodes, edges,
    });
    const layout = routeSwimlaneEdges(await layoutSwimlaneGrid(spec));
    expect(verifyLayoutGeometry(layout).ok).toBe(true);
    const xs = layout.edges.filter(e => e.id.startsWith('cross')).flatMap(e => e.points.filter((p, i) => i > 0 && p.x === e.points[i - 1].x).map(p => p.x));
    const unique = [...new Set(xs)].sort((a, b) => a - b);
    expect(unique.length).toBeGreaterThanOrEqual(3);
    for (let i = 1; i < unique.length; i++) expect(unique[i] - unique[i - 1]).toBeGreaterThanOrEqual(14);
  });
});
