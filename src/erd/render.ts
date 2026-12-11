import ELKModule from 'elkjs/lib/elk.bundled.js';
import type { ErdSpec } from './schema.js';
import type { ResolvedTheme } from '../themes/presets.js';
import type { LayoutResult, PositionedNode, RoutedEdge } from '../layout/types.js';
import { getSymbolPorts, wrapLabelLines, type Point } from '../iso/geometry.js';
import { verifyLayoutGeometry } from '../layout/verify-geometry.js';
import { placeEdgeLabels } from '../layout/edge-labels.js';
const ELK = (ELKModule as unknown as {
    default?: new () => {
        layout: (g: any) => Promise<any>;
    };
}).default ?? (ELKModule as unknown as new () => {
    layout: (g: any) => Promise<any>;
});
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
const safe = (s: string) => Buffer.from(s).toString('base64url');
export function crowFoot(point: Point, away: Point, cardinality: string, stroke: string, background: string) {
    const length = Math.hypot(away.x - point.x, away.y - point.y), ux = (away.x - point.x) / length, uy = (away.y - point.y) / length, nx = -uy, ny = ux;
    const at = (d: number, offset = 0) => `${point.x + ux * d + nx * offset},${point.y + uy * d + ny * offset}`;
    const bar = (d: number) => `<path d="M ${at(d, -6)} L ${at(d, 6)}" fill="none" stroke="${esc(stroke)}" stroke-width="1.75"/>`;
    const many = cardinality.endsWith('many');
    const tip = many ? `<path d="M ${at(2, -7)} L ${at(14)} L ${at(2, 7)} M ${at(14)} L ${at(2)}" fill="none" stroke="${esc(stroke)}" stroke-width="1.75"/>` : bar(7);
    const optional = cardinality.startsWith('zero');
    return tip + (optional ? `<circle cx="${point.x + ux * 24}" cy="${point.y + uy * 24}" r="5" fill="${esc(background)}" stroke="${esc(stroke)}" stroke-width="1.75"/>` : bar(many ? 24 : 15));
}
export async function renderErd(spec: ErdSpec, theme: ResolvedTheme) {
    // Shared keys use distinct attachment points. Try both deterministic port orders;
    // never return a diagram whose routes fail the geometry check.
    try {
        return await renderCandidate(spec, theme, true);
    }
    catch (error) {
        if (!(error instanceof Error) || !error.message.startsWith('ERD '))
            throw error;
        return renderCandidate(spec, theme, false);
    }
}
async function renderCandidate(spec: ErdSpec, theme: ResolvedTheme, reversePorts: boolean) {
    const tables = spec.entities.map((entity, i) => {
        const width = Math.min(520, Math.max(300, ...entity.columns.map(c => (c.name.length + c.type.length + 18) * 6.3 + 24)));
        const title = wrapLabelLines(entity.name, width - 24, 14), header = Math.max(42, title.length * 18 + 16);
        let cursor = header;
        const rows = entity.columns.map(c => {
            const flags = [c.primary_key ? 'PK' : '', c.references ? 'FK' : '', c.unique && !c.primary_key ? 'UK' : ''].filter(Boolean).join('/');
            const lines = wrapLabelLines(`${flags ? flags + ' | ' : ''}${c.name}: ${c.type} ${c.nullable ? 'NULL' : 'NOT NULL'}`, width - 24, 11), height = Math.max(lines.length * 14 + 14, spec.relationships.filter(r => r.parent.entity === entity.id && r.parent.column === c.name).length * 28);
            const row = { column: c.name, top: cursor, center: cursor + height / 2, height, lines };
            cursor += height;
            return row;
        });
        return { id: `table_${i}`, entity, width, height: cursor, header, title, rows };
    });
    const byId = new Map(tables.map(t => [t.entity.id, t]));
    const parentY = (r: ErdSpec['relationships'][number]) => { const t = byId.get(r.parent.entity)!, row = t.rows.find(row => row.column === r.parent.column)!, group = spec.relationships.filter(item => item.parent.entity === r.parent.entity && item.parent.column === r.parent.column); return row.top + row.height * ((reversePorts ? group.length - group.indexOf(r) - 1 : group.indexOf(r)) + .5) / group.length; };
    const ports = tables.map(t => spec.relationships.flatMap((r, i) => {
        const items: any[] = [];
        if (r.parent.entity === t.entity.id)
            items.push({ id: `s_${i}`, width: 0, height: 0, x: t.width, y: parentY(r), layoutOptions: { 'elk.port.side': 'EAST' } });
        if (r.child.entity === t.entity.id)
            items.push({ id: `t_${i}`, width: 0, height: 0, x: 0, y: t.rows.find(row => row.column === r.child.column)!.center, layoutOptions: { 'elk.port.side': 'WEST' } });
        return items;
    }));
    const graph = await new ELK().layout({ id: 'root', layoutOptions: { 'elk.algorithm': 'layered', 'elk.direction': 'RIGHT', 'elk.edgeRouting': 'ORTHOGONAL', 'elk.layered.spacing.nodeNodeBetweenLayers': '160', 'elk.spacing.nodeNode': '100', 'elk.spacing.edgeEdge': '24', 'elk.layered.spacing.edgeEdgeBetweenLayers': '24', 'elk.layered.spacing.edgeNodeBetweenLayers': '40', 'elk.padding': '[top=130,left=64,bottom=64,right=64]' }, children: tables.map((t, i) => ({ id: t.id, width: t.width, height: t.height, ports: ports[i], layoutOptions: { 'elk.portConstraints': 'FIXED_POS' } })), edges: spec.relationships.map((r, i) => ({ id: `r_${i}`, sources: [`s_${i}`], targets: [`t_${i}`] })) });
    const nodes: PositionedNode[] = tables.map(t => { const p = graph.children.find((p: any) => p.id === t.id); return { id: t.entity.id, symbol: 'process', label: '', x: p.x, y: p.y, width: t.width, height: t.height, laneId: 'erd', ports: getSymbolPorts('process', p.x, p.y, t.width, t.height), labelBounds: { x: p.x, y: p.y, width: t.width, height: t.height } }; });
    const edges: RoutedEdge[] = spec.relationships.map((r, i) => {
        const raw = graph.edges.find((e: any) => e.id === `r_${i}`), section = raw.sections?.[0];
        if (!section)
            throw new Error('ERD route could not be created.');
        const parent = nodes.find(n => n.id === r.parent.entity)!, child = nodes.find(n => n.id === r.child.entity)!;
        const start = { x: parent.x + parent.width, y: parent.y + parentY(r) }, end = { x: child.x, y: child.y + byId.get(child.id)!.rows.find(row => row.column === r.child.column)!.center };
        const points = [start, ...section.bendPoints ?? [], end];
        return { id: r.id, source: r.parent.entity, target: r.child.entity, points, source_side: 'E', target_side: 'W', sourcePort: start, targetPort: end, ...(r.label ? { label: r.label } : {}) };
    });
    const notes = spec.relationships.filter(r => r.constraint_note).flatMap(r => wrapLabelLines(`Aturan ${r.id}: ${r.constraint_note}`, Math.max(960, graph.width + 32) - 48, 11));
    const layout: LayoutResult = { width: Math.max(960, graph.width + 32), height: graph.height + 150 + notes.length * 16, nodes, edges, lanes: [], annotations: [], direction: 'RIGHT' };
    for (let i = 0; i < edges.length; i++) {
        const e = edges[i]!, a = e.points[0]!, b = e.points.at(-1)!;
        if (a.x < b.x && Math.abs(a.y - b.y) < .01) {
            const direct = { ...e, points: [a, b] };
            edges[i] = direct;
            if (!verifyLayoutGeometry(layout).ok)
                edges[i] = e;
        }
        const current = edges[i]!;
        if (Math.hypot(current.points[1]!.x - a.x, current.points[1]!.y - a.y) < 32 || Math.hypot(current.points.at(-2)!.x - b.x, current.points.at(-2)!.y - b.y) < 32) {
            let fixed = false;
            for (const f of [.5, .25, .75]) {
                const x = a.x + (b.x - a.x) * f;
                if (x < a.x + 32 || x > b.x - 32)
                    continue;
                edges[i] = { ...e, points: [a, { x, y: a.y }, { x, y: b.y }, b] };
                if (verifyLayoutGeometry(layout).ok) {
                    fixed = true;
                    break;
                }
            }
            if (!fixed) {
                edges[i] = current;
                throw new Error('ERD needs more terminal clearance for cardinality symbols; split or simplify the model.');
            }
        }
    }
    placeEdgeLabels(edges, nodes, { x: 20, y: 100, width: layout.width - 40, height: graph.height - 100 }, [], 140);
    const geometry = verifyLayoutGeometry(layout);
    if (!geometry.ok)
        throw new Error(`ERD geometry failed: ${geometry.warnings.join('; ')}`);
    const stroke = esc(theme.edgeStyle.stroke), font = esc(theme.fontFamily), text = esc(theme.edgeStyle.labelText);
    const relations = edges.map((e, i) => {
        const r = spec.relationships[i]!, p = e.points;
        return `<g id="relation-${safe(e.id)}"><path d="${p.map((q, k) => `${k ? 'L' : 'M'} ${q.x} ${q.y}`).join(' ')}" fill="none" stroke="${stroke}" stroke-width="1.75"/>${crowFoot(p[0]!, p[1]!, r.parent_cardinality, theme.edgeStyle.stroke, theme.background)}${crowFoot(p.at(-1)!, p.at(-2)!, r.child_cardinality, theme.edgeStyle.stroke, theme.background)}${e.labelBounds ? `<text x="${e.labelBounds.x + e.labelBounds.width / 2}" y="${e.labelBounds.y + 16}" text-anchor="middle" font-family="${font}" font-size="11" fill="${text}">${wrapLabelLines(e.label!, e.labelBounds.width, 11).map((line, j) => `<tspan x="${e.labelBounds!.x + e.labelBounds!.width / 2}" y="${e.labelBounds!.y + 14 + j * 13.75}">${esc(line)}</tspan>`).join('')}</text>` : ''}</g>`;
    }).join('');
    const entities = tables.map(t => { const n = nodes.find(n => n.id === t.entity.id)!, style = theme.nodeStyles.stored_data; return `<g id="entity-${safe(n.id)}"><rect x="${n.x}" y="${n.y}" width="${n.width}" height="${n.height}" fill="${esc(style.fill)}" stroke="${stroke}" stroke-width="1.75"/><rect x="${n.x}" y="${n.y}" width="${n.width}" height="${t.header}" fill="${esc(theme.header.fill)}" stroke="${stroke}"/>${t.title.map((line, i) => `<text x="${n.x + 12}" y="${n.y + 24 + i * 18}" font-family="${font}" font-size="14" font-weight="bold" fill="${text}">${esc(line)}</text>`).join('')}${t.rows.map(row => `<g id="field-${safe(n.id)}-${safe(row.column)}"><path d="M ${n.x} ${n.y + row.top} H ${n.x + n.width}" stroke="${stroke}" stroke-width=".5"/><text font-family="${font}" font-size="11" fill="${text}">${row.lines.map((line, i) => `<tspan x="${n.x + 12}" y="${n.y + row.top + row.height / 2 - (row.lines.length - 1) * 7 + 4 + i * 14}">${esc(line)}</tspan>`).join('')}</text></g>`).join('')}</g>`; }).join('');
    const key = ['one', 'zero_or_one', 'zero_or_many', 'one_or_many'].map((c, i) => { const x = 24 + i * 220, y = graph.height + 30; return `<g>${crowFoot({ x, y }, { x: x + 50, y }, c, theme.edgeStyle.stroke, theme.background)}<text x="${x + 42}" y="${y + 4}" font-family="${font}" font-size="11" fill="${text}">${['1', '0..1', '0..many', '1..many'][i]}</text></g>`; }).join('');
    const scope = wrapLabelLines(spec.scope, layout.width - 48, 11);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${layout.width}" height="${layout.height}" viewBox="0 0 ${layout.width} ${layout.height}"><rect width="100%" height="100%" fill="${esc(theme.background)}"/><g id="erd-title"><text x="24" y="30" font-family="${font}" font-size="18" fill="${text}">${esc(spec.title)}</text><text x="24" y="52" font-family="${font}" font-size="11" fill="${text}">ERD | Crow's Foot | Model konseptual terpilih</text>${scope.map((line, i) => `<text x="24" y="${74 + i * 14}" font-family="${font}" font-size="11" fill="${text}">${esc(line)}</text>`).join('')}</g><g id="erd-relations">${relations}</g><g id="erd-entities">${entities}</g><g id="erd-key">${key}<text x="24" y="${graph.height + 70}" font-family="${font}" font-size="11" fill="${text}">PK = primary key; FK = foreign key; UK = unique; NULL = opsional. Garis menghubungkan kolom, bukan alur proses.</text><text x="24" y="${graph.height + 90}" font-family="${font}" font-size="11" fill="${text}">Minimum anak 1 memerlukan aturan bisnis tambahan; FK saja tidak memaksakannya.</text>${notes.map((line, i) => `<text x="24" y="${graph.height + 116 + i * 16}" font-family="${font}" font-size="11" fill="${text}">${esc(line)}</text>`).join('')}</g></svg>`;
    return { svg, layout, geometry };
}
