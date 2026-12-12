import { describe, expect, it } from 'vitest';
import { FlowchartSpecSchema } from '../src/schema/flowchart.js';
import { layoutSwimlaneGrid } from '../src/layout/swimlane-grid.js';
import { routeSwimlaneEdges } from '../src/layout/channel-router.js';
import { verifyLayoutGeometry } from '../src/layout/verify-geometry.js';
import { layoutFlowchart } from '../src/layout/index.js';
import { getFlowchartTemplate } from '../src/templates/presets.js';
import { validateAndNormalizeSpec } from '../src/validator/validate.js';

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
    expect(verifyLayoutGeometry(layout)).toEqual({ ok: true, warnings: [] });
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
    expect(verifyLayoutGeometry(layout)).toEqual({ ok: true, warnings: [] });
    const laneGapTop = layout.lanes[0]!.y + layout.lanes[0]!.height; const laneGapBottom = layout.lanes[1]!.y; const xs = layout.edges.filter(e => e.id.startsWith('cross')).flatMap(e => e.points.slice(1).filter((p, i) => p.x === e.points[i]!.x && Math.min(p.y, e.points[i]!.y) <= laneGapTop && Math.max(p.y, e.points[i]!.y) >= laneGapBottom).map(p => p.x));
    const unique = [...new Set(xs)].sort((a, b) => a - b);
    expect(unique.length).toBeGreaterThanOrEqual(3);
    for (let i = 1; i < unique.length; i++) expect(unique[i] - unique[i - 1]).toBeGreaterThanOrEqual(14);
  });
});

  it('rejects unknown lane IDs and preserves oversized node extents in lane bounds', async () => {
    const unknown = FlowchartSpecSchema.parse({
      chart_type: 'business_process', title: 'Unknown', swimlanes: [{ id: 'a', title: 'A' }],
      nodes: [{ id: 'bad', symbol: 'process', label: 'Bad', swimlane: 'missing' }], edges: [],
    });
    await expect(layoutSwimlaneGrid(unknown)).rejects.toThrow(/unknown swimlane/i);
    const sized = FlowchartSpecSchema.parse({
      chart_type: 'business_process', title: 'Extent', swimlanes: [{ id: 'a', title: 'A' }],
      nodes: [{ id: 'big', symbol: 'process', label: 'Big', width: 420, height: 230, swimlane: 'a' }], edges: [],
    });
    const layout = routeSwimlaneEdges(await layoutSwimlaneGrid(sized));
    const node = layout.nodes[0]!, lane = layout.lanes[0]!;
    expect(lane.x).toBeLessThanOrEqual(node.x);
    expect(lane.y).toBeLessThanOrEqual(node.y);
    expect(lane.x + lane.width).toBeGreaterThanOrEqual(node.x + node.width);
    expect(lane.y + lane.height).toBeGreaterThanOrEqual(node.y + node.height);
  });

  it('honors arbitrary requested port sides with outward stubs and obstacle avoidance', async () => {
    const spec = FlowchartSpecSchema.parse({
      chart_type: 'business_process', title: 'Obstacles',
      swimlanes: [{ id: 'a', title: 'A' }],
      nodes: [
        { id: 's', symbol: 'process', label: 'Source', swimlane: 'a' },
        { id: 'block', symbol: 'process', label: 'Obstacle', swimlane: 'a' },
        { id: 't', symbol: 'process', label: 'Target', swimlane: 'a' },
      ],
      edges: [{ id: 'route', source: 's', target: 't', source_side: 'N', target_side: 'S' }],
    });
    const layout = routeSwimlaneEdges(await layoutSwimlaneGrid(spec));
    const edge = layout.edges[0]!, source = layout.nodes.find(n => n.id === 's')!, target = layout.nodes.find(n => n.id === 't')!;
    expect(edge.points[0]).toEqual(source.ports.N);
    expect(edge.points[1]!.y).toBeLessThan(edge.points[0]!.y);
    expect(edge.points.at(-1)).toEqual(target.ports.S);
    expect(edge.points.at(-2)!.y).toBeGreaterThan(edge.points.at(-1)!.y);
    expect(verifyLayoutGeometry(layout)).toEqual({ ok: true, warnings: [] });
  });

  it('assigns successive ranks through a feedback cycle and expands dimensions for return corridors', async () => {
    const spec = FlowchartSpecSchema.parse({
      chart_type: 'business_process', title: 'Cycle', swimlanes: [{ id: 'a', title: 'A' }],
      nodes: ['a', 'b', 'c'].map(id => ({ id, symbol: 'process' as const, label: id, swimlane: 'a' })),
      edges: [{ id: 'ab', source: 'a', target: 'b' }, { id: 'bc', source: 'b', target: 'c' }, { id: 'ca', source: 'c', target: 'a' }],
    });
    const layout = routeSwimlaneEdges(await layoutSwimlaneGrid(spec));
    expect(new Set(layout.nodes.map(n => n.x)).size).toBe(3);
    expect(layout.width).toBeGreaterThan(Math.max(...layout.nodes.map(n => n.x + n.width)));
    expect(verifyLayoutGeometry(layout)).toEqual({ ok: true, warnings: [] });
  });

  it('places multiple edge labels without node or label collisions and rejects a route through an obstacle', async () => {
    const spec = FlowchartSpecSchema.parse({
      chart_type: 'business_process', title: 'Labels', swimlanes: [{ id: 'a', title: 'A' }],
      nodes: [
        { id: 's', symbol: 'process', label: 'S', swimlane: 'a' },
        { id: 't1', symbol: 'process', label: 'T1', swimlane: 'a' },
        { id: 't2', symbol: 'process', label: 'T2', swimlane: 'a' },
      ],
      edges: [{ id: 'e1', source: 's', target: 't1', label: 'First long label' }, { id: 'e2', source: 's', target: 't2', label: 'Second long label' }],
    });
    const layout = routeSwimlaneEdges(await layoutSwimlaneGrid(spec));
    const labels = layout.edges.flatMap(e => e.labelBounds ? [e.labelBounds] : []);
    expect(labels).toHaveLength(2);
    expect(verifyLayoutGeometry(layout)).toEqual({ ok: true, warnings: [] });
    const obstacle = { ...layout.nodes[0]!, id: 'obstacle', x: layout.nodes[0]!.x + 30, y: layout.nodes[0]!.y - 24, width: 70, height: 48 };
    const corrupted = { ...layout, nodes: [...layout.nodes, obstacle], edges: [{ ...layout.edges[0]!, points: [layout.edges[0]!.points[0]!, { x: obstacle.x + 10, y: layout.edges[0]!.points[0]!.y }, { x: obstacle.x + 10, y: obstacle.y + 10 }, ...layout.edges[0]!.points.slice(1)] }, ...layout.edges.slice(1)] };
    expect(verifyLayoutGeometry(corrupted).ok).toBe(false);
  });

  it('keeps routes at least 8px from non-port box edges on the ISO 9001 SOP template', async () => {
    const validation = validateAndNormalizeSpec(getFlowchartTemplate('iso9001_sop_swimlane'), {});
    const layout = await layoutFlowchart(validation.normalizedSpec);
    const clearance = (a: { x: number; y: number }, b: { x: number; y: number }, r: { x: number; y: number; width: number; height: number }) => {
      const dx = Math.max(r.x - Math.max(a.x, b.x), Math.min(a.x, b.x) - (r.x + r.width), 0);
      const dy = Math.max(r.y - Math.max(a.y, b.y), Math.min(a.y, b.y) - (r.y + r.height), 0);
      return Math.hypot(dx, dy);
    };
    let min = Infinity;
    for (const edge of layout.edges) for (const node of layout.nodes) for (let i = 1; i < edge.points.length; i++) {
      if (node.id === edge.source && i === 1 || node.id === edge.target && i === edge.points.length - 1) continue;
      min = Math.min(min, clearance(edge.points[i - 1]!, edge.points[i]!, node));
    }
    expect(min).toBeGreaterThanOrEqual(8);
    expect(verifyLayoutGeometry(layout).ok).toBe(true);
  });

  it('warns when an edge segment is closer than 8px to a box', async () => {
    const validation = validateAndNormalizeSpec(getFlowchartTemplate('iso9001_sop_swimlane'), {});
    const layout = await layoutFlowchart(validation.normalizedSpec);
    const node = layout.nodes.find(n => n.id === 'submit')!;
    const bad = {
      ...layout,
      edges: [...layout.edges, { ...layout.edges[0]!, id: 'too-close', source: 'revise', target: 'submit', points: [{ x: node.x - 20, y: node.y + node.height / 2 }, { x: node.x - 20, y: node.y - 7.6 }, { x: node.x + node.width + 20, y: node.y - 7.6 }, { x: node.x + node.width + 20, y: node.y + node.height / 2 }] }],
    };
    expect(verifyLayoutGeometry(bad).warnings.some(w => w.includes('runs too close to node submit'))).toBe(true);
  });

