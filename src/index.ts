#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { FlowchartSpecSchema, GenerateOptionsSchema, TemplateNameSchema } from './schema/flowchart.js';
import { listIsoSymbols } from './iso/symbols.js';
import { validateAndNormalizeSpec } from './validator/validate.js';
import { layoutFlowchart } from './layout/index.js';
import { resolveTheme } from './themes/presets.js';
import { renderSvg } from './renderer/svg.js';
import { renderHtml } from './renderer/html.js';
import { resolvePageSize } from './renderer/page-size.js';
import { getFlowchartTemplate } from './templates/presets.js';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const server=new McpServer({name:'iso-flowchart',version:'0.1.0'});
server.tool('list_iso_symbols','List ISO 5807 symbols and their chart compatibility.',{chart_type:z.enum(['business_process','data_flowchart','program_flowchart','system_flowchart','program_network','system_resources']).optional()},async({chart_type})=>({content:[{type:'text',text:JSON.stringify(listIsoSymbols(chart_type),null,2)}]}));
server.tool('validate_flowchart','Validate a process or technical flowchart against structural and ISO guidance.',{spec:FlowchartSpecSchema,strict_iso:z.boolean().optional()},async({spec,strict_iso})=>({content:[{type:'text',text:JSON.stringify(validateAndNormalizeSpec(spec,{strict_iso}),null,2)}]}));
server.tool('get_flowchart_template','Get a starter template for a flowchart.',{name:TemplateNameSchema},async({name})=>({content:[{type:'text',text:JSON.stringify(getFlowchartTemplate(name),null,2)}]}));
server.tool('generate_flowchart','Validate, lay out, and export an editable SVG and/or printable HTML flowchart.',{spec:FlowchartSpecSchema,options:GenerateOptionsSchema.optional()},async({spec,options})=>{
 const opts=GenerateOptionsSchema.parse(options??{}),validation=validateAndNormalizeSpec(spec,{strict_iso:opts.strict_iso});
 if(!validation.valid)return{isError:true,content:[{type:'text',text:JSON.stringify(validation,null,2)}]};
 const normalized=validation.normalizedSpec,layout=await layoutFlowchart(normalized),theme=resolveTheme(opts.theme,opts.custom_theme),page=resolvePageSize(layout.width,layout.height,opts.page_size),svg=renderSvg(normalized,layout,theme,{show_iso_codes:opts.show_iso_codes}),html=renderHtml(normalized,svg,page,theme);
 const dir=path.resolve(opts.output_dir??process.cwd()),base=(opts.filename??normalized.iso9001?.doc_id??'flowchart').replace(/[<>:"/\\|?*\u0000-\u001f]/g,'_').replace(/\.+$/,'').trim()||'flowchart';await mkdir(dir,{recursive:true});const outputs:string[]=[];
 if(opts.output_format!=='html'){const file=path.join(dir,`${base}.svg`);await writeFile(file,svg,'utf8');outputs.push(file)}
 if(opts.output_format!=='svg'){const file=path.join(dir,`${base}.html`);await writeFile(file,html,'utf8');outputs.push(file)}
 return{content:[{type:'text',text:JSON.stringify({valid:true,outputs,page_size:page,geometry_ok:layout.geometry_ok,geometry_warnings:layout.geometry_warnings,validation_warnings:validation.warnings, ...(opts.return_inline?{svg,html}:{})},null,2)}]};
});
const transport=new StdioServerTransport();await server.connect(transport);
