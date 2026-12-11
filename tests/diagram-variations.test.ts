import { expect, it } from 'vitest';
import { FlowchartSpecSchema } from '../src/schema/flowchart.js';
import { validateAndNormalizeSpec } from '../src/validator/validate.js';
import { layoutFlowchart } from '../src/layout/index.js';
import { renderSvg } from '../src/renderer/svg.js';
import { renderHtml } from '../src/renderer/html.js';
import { resolveTheme } from '../src/themes/presets.js';
import { resolvePageSize } from '../src/renderer/page-size.js';
import { COLOR_PROFILES } from '../src/workflow/brief.js';

const base={chart_type:'system_flowchart',title:'Variation',nodes:[{id:'a',symbol:'process',label:'Read request'},{id:'b',symbol:'process',label:'Process request'}],edges:[{source:'a',target:'b'}]};
it('rejects invalid XML controls but accepts well-formed emoji and multiline labels',()=>{
 expect(FlowchartSpecSchema.safeParse({...base,title:'Bad\u0001'}).success).toBe(false);
 expect(FlowchartSpecSchema.safeParse({...base,title:'Bad\uD800'}).success).toBe(false);
 expect(FlowchartSpecSchema.safeParse({...base,title:'Review ✅ 😀'}).success).toBe(true);
});
it('rejects oversized graph collections and unreadably long node labels',()=>{
 expect(FlowchartSpecSchema.safeParse({...base,nodes:Array.from({length:201},(_,i)=>({id:String(i),symbol:'process',label:'P'}))}).success).toBe(false);
 const spec=FlowchartSpecSchema.parse({...base,nodes:[{id:'a',symbol:'process',label:'A long label '.repeat(30)}],edges:[]});
 expect(validateAndNormalizeSpec(spec).errors.map(e=>e.code)).toContain('LABEL_EXCEEDS_SYMBOL');
});
it('handles bounded multiline labels, metadata clearance and all four profiles',async()=>{
 const spec=FlowchartSpecSchema.parse({...base,iso9001:{doc_id:'VAR-01'},nodes:[{id:'a',symbol:'process',label:'Validasi permintaan\ndan data pendukung',width:240,height:110},base.nodes[1]]});
 expect(validateAndNormalizeSpec(spec).valid).toBe(true);
 const layout=await layoutFlowchart(spec);expect(layout.geometry_ok).toBe(true);
 expect(Math.min(...layout.nodes.map(n=>n.y))).toBeGreaterThan(58);
 for(const p of Object.values(COLOR_PROFILES)){
  const svg=renderSvg(spec,layout,resolveTheme(p.options.theme!,p.options.custom_theme));expect(svg).toContain('data pendukung');expect(svg).not.toContain('<foreignObject');
 }
});
it('honors print margins and avoids inline event handlers with a nonce policy',()=>{
 const spec=FlowchartSpecSchema.parse(base),theme=resolveTheme('corporate'),page=resolvePageSize(800,600,'A3-landscape');
 const html=renderHtml(spec,'<svg/>',page,theme);
 expect(html).toContain('Content-Security-Policy');expect(html).toMatch(/<script nonce="[^"]+">/);
 expect(html).not.toContain('onclick="');expect(html).toContain('@media print');expect(html).toContain('width:404mm;height:281mm');
 expect(page.scale_factor).toBeCloseTo(Math.min(404*96/25.4/800,281*96/25.4/600));
});
it('selects A3 automatically for dense diagrams and warns when even A3 is too small',()=>{
 expect(resolvePageSize(2000,1100,'auto').page_size).toBe('A3-landscape');
 expect(resolvePageSize(1000,5000,'auto').page_size).toBe('A3-portrait');
 expect(resolvePageSize(1000,5000,'auto').density_warning).toBeDefined();
});
