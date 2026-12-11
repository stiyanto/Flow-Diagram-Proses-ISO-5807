import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { ErdSpecSchema, ErdOptionsSchema } from './schema.js';
import { renderErd } from './render.js';
import { resolveTheme } from '../themes/presets.js';
import { resolvePageSize } from '../renderer/page-size.js';
import { renderHtml } from '../renderer/html.js';
import { writeDiagramOutputs } from '../renderer/export.js';
import { FlowchartSpecSchema } from '../schema/flowchart.js';
export function registerErdTool(server: McpServer) {
    server.tool('generate_erd', 'Generate editable Crow\'s Foot ERD with table columns, PK/FK/UK, nullability and validated cardinality. Supports single-column keys; many-to-many uses an explicit junction entity. Start intake with get_flowchart_brief.', { spec: ErdSpecSchema, options: ErdOptionsSchema.optional() }, async ({ spec, options }) => {
        try {
            const opts = ErdOptionsSchema.parse(options ?? {}), theme = resolveTheme(opts.theme, opts.custom_theme), result = await renderErd(spec, theme);
            const page = resolvePageSize(result.layout.width, result.layout.height, opts.page_size), adapter = FlowchartSpecSchema.parse({ chart_type: 'data_flowchart', title: spec.title, nodes: [], edges: [] });
            const html = renderHtml(adapter, result.svg, page, theme), outputs = await writeDiagramOutputs(opts, spec.title, result.svg, html);
            return { content: [{ type: 'text', text: JSON.stringify({ valid: true, notation: 'Crow\'s Foot ERD', geometry_ok: result.geometry.ok, geometry_warnings: result.geometry.warnings, outputs, page_size: page, ...(opts.return_inline ? { svg: result.svg, html } : {}) }, null, 2) }] };
        }
        catch (error) {
            return { isError: true, content: [{ type: 'text', text: JSON.stringify({ valid: false, error: error instanceof Error ? error.message : 'ERD generation failed.' }) }] };
        }
    });
}
