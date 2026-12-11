import { describe, expect, it } from 'vitest';
import { renderHtml } from '../src/renderer/html.js';
import { renderSvg } from '../src/renderer/svg.js';
import { resolvePageSize } from '../src/renderer/page-size.js';
import { FlowchartSpecSchema } from '../src/schema/flowchart.js';
import { resolveTheme } from '../src/themes/presets.js';

const page = resolvePageSize(800, 600, 'A4-landscape');
const minimalSpec = FlowchartSpecSchema.parse({
  chart_type: 'program_flowchart', title: 'Test', nodes: [], edges: [],
});
const emptyLayout = {
  width: 100, height: 100, nodes: [], lanes: [], annotations: [], direction: 'RIGHT' as const,
  edges: [{ id: 'transfer', source: 'a', target: 'b', line_style: 'control_transfer' as const, points: [{ x: 10, y: 20 }, { x: 80, y: 20 }] }],
};

describe('renderer and output safety', () => {
  it('renders control-transfer edges as open triangles and pulls back the line', () => {
    const svg = renderSvg(minimalSpec, emptyLayout, resolveTheme('corporate'));
    expect(svg).toContain('d="M 10 20 L 72 20"');
    expect(svg).toContain('points="72,25 80,20 72,15" fill="none"');
  });

  it('renders communication-link edges with the ISO zigzag glyph', () => {
    const layout = { ...emptyLayout, edges: [{ ...emptyLayout.edges[0]!, line_style: 'communication_link' as const }] };
    const svg = renderSvg(minimalSpec, layout, resolveTheme('corporate'));
    expect(svg).toContain('L 33 20 L 37.8 15 L 42.6 25 L 47.4 15 L 52.2 25 L 57 20');
  });

  it('encodes metadata in JavaScript context and rejects CSS injection as a theme color', () => {
    const docId = "SOP';globalThis.pwned=true;//</script><script>alert(2)</script>";
    const spec = FlowchartSpecSchema.parse({
      chart_type: 'business_process', title: 'Safe', nodes: [], edges: [], iso9001: { doc_id: docId },
    });
    const html = renderHtml(spec, '<svg/>', page, resolveTheme('corporate'));
    expect(html).not.toContain(`a.download='${docId}.svg'`);
    expect(html).toContain('a.download="SOP\';globalThis.pwned=true;//\\u003c/script\\u003e');
    expect(html).not.toContain('<script>alert(2)</script>');
    expect(() => resolveTheme('corporate', { background: '</style><script>alert(1)</script>' })).toThrow(/hex color/i);
  });

  it('keeps annotation groups separate from node groups and creates collision-free layer IDs', () => {
    const spec = FlowchartSpecSchema.parse({
      chart_type: 'system_flowchart', title: 'Layers', nodes: [], edges: [],
      annotations: [{ id: 'a/b', text: 'First', target_ids: [] }, { id: 'a_b', text: 'Second', target_ids: [] }],
    });
    const layout = { ...emptyLayout, edges: [], annotations: [
      { id: 'a/b', text: 'First', target_ids: [], x: 10, y: 10, width: 30, height: 20 },
      { id: 'a_b', text: 'Second', target_ids: [], x: 50, y: 10, width: 30, height: 20 },
    ] };
    const svg = renderSvg(spec, layout, resolveTheme('corporate'));
    expect(svg).toContain('<g id="layer-annotations">');
    expect(svg.match(/id="annotation-[^"]+"/g)).toHaveLength(2);
    expect(svg.indexOf('id="layer-annotations"')).toBeGreaterThan(svg.indexOf('id="layer-nodes"'));
  });
});
