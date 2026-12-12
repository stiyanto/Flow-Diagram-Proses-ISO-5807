#!/usr/bin/env node
import { readFileSync } from 'node:fs';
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
import { writeDiagramOutputs } from './renderer/export.js';
import { FLOWCHART_INSTRUCTIONS, getFlowchartBrief } from './workflow/brief.js';
import { CustomThemeSchema, PageSizeSchema } from './schema/flowchart.js';
import { registerArchitectureTool } from './architecture/tool.js';
import { registerSequenceTool } from './sequence/tool.js';
import { registerErdTool } from './erd/tool.js';

const pkg=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')) as {version:string};
if(process.argv.includes('--version')){process.stdout.write(`${pkg.version}\n`);process.exit(0);}
const server=new McpServer({name:'office-diagram',version:pkg.version},{instructions:FLOWCHART_INSTRUCTIONS});
registerArchitectureTool(server);
registerSequenceTool(server);
registerErdTool(server);
server.tool('get_flowchart_brief','Start a new flowchart request with an interview. Pass known choices; ask the user only returned missing questions before generation. Returns chart, paper and color mappings A–D.',{chart_mode:z.enum(['technical','business','architecture','sequence','erd']).optional(),architecture_level:z.enum(['context','container','component','deployment']).optional(),page_size:PageSizeSchema.optional(),color_profile:z.enum(['A','B','C','D']).optional(),custom_theme:CustomThemeSchema.optional()},async choices=>({content:[{type:'text',text:JSON.stringify(getFlowchartBrief(choices),null,2)}]}));
server.tool('list_iso_symbols','List ISO 5807 symbols and their chart compatibility.',{chart_type:z.enum(['business_process','data_flowchart','program_flowchart','system_flowchart','program_network','system_resources']).optional()},async({chart_type})=>({content:[{type:'text',text:JSON.stringify(listIsoSymbols(chart_type),null,2)}]}));
server.tool('validate_flowchart','Validate a process or technical flowchart against structural and ISO guidance.',{spec:FlowchartSpecSchema,strict_iso:z.boolean().optional()},async({spec,strict_iso})=>({content:[{type:'text',text:JSON.stringify(validateAndNormalizeSpec(spec,{strict_iso}),null,2)}]}));
server.tool('get_flowchart_template','Get a starter template for a flowchart.',{name:TemplateNameSchema},async({name})=>({content:[{type:'text',text:JSON.stringify(getFlowchartTemplate(name),null,2)}]}));
server.tool('generate_flowchart','Validate, lay out, and export editable SVG and printable HTML. For new conversational requests, call get_flowchart_brief first and collect missing user choices.',{spec:FlowchartSpecSchema,options:GenerateOptionsSchema.optional()},async({spec,options})=>{
 const opts=GenerateOptionsSchema.parse(options??{}),validation=validateAndNormalizeSpec(spec,{strict_iso:opts.strict_iso});
 if(!validation.valid)return{isError:true,content:[{type:'text',text:JSON.stringify(validation,null,2)}]};
 const normalized=validation.normalizedSpec,layout=await layoutFlowchart(normalized);
 if(opts.strict_iso&&!layout.geometry_ok)return{isError:true,content:[{type:'text',text:JSON.stringify({valid:false,errors:[{code:'LAYOUT_GEOMETRY_FAILED',severity:'error',message:'Layout geometry checks failed.',details:layout.geometry_warnings}],warnings:validation.warnings},null,2)}]};
 const theme=resolveTheme(opts.theme,opts.custom_theme),page=resolvePageSize(layout.width,layout.height,opts.page_size),svg=renderSvg(normalized,layout,theme,{show_iso_codes:opts.show_iso_codes}),html=renderHtml(normalized,svg,page,theme);
 const outputs=await writeDiagramOutputs(opts,opts.filename??normalized.iso9001?.doc_id??normalized.title,svg,html);
 return{content:[{type:'text',text:JSON.stringify({valid:true,outputs,page_size:page,geometry_ok:layout.geometry_ok,geometry_warnings:layout.geometry_warnings,validation_warnings:validation.warnings, ...(opts.return_inline?{svg,html}:{})},null,2)}]};
});
const transport=new StdioServerTransport();await server.connect(transport);
