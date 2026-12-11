import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { writeDiagramOutputs } from '../renderer/export.js';
import { SequenceSpecSchema, SequenceOptionsSchema } from './schema.js';
import { renderSequence } from './render.js';
import { resolveTheme } from '../themes/presets.js';
import { resolvePageSize } from '../renderer/page-size.js';
import { renderHtml } from '../renderer/html.js';
import { FlowchartSpecSchema } from '../schema/flowchart.js';

export function registerSequenceTool(server:McpServer){
 server.tool('generate_sequence_diagram','Generate an editable basic UML-inspired Sequence diagram. Participant order defines columns; message order defines chronology. Supports call, explicit return (reply_to), async. Self messages and combined fragments are not supported. Start a new request via get_flowchart_brief.',{spec:SequenceSpecSchema,options:SequenceOptionsSchema.optional()},async({spec,options})=>{
  try{
   const opts=SequenceOptionsSchema.parse(options??{}),theme=resolveTheme(opts.theme,opts.custom_theme),result=renderSequence(spec,theme);
   const page=resolvePageSize(result.layout.width,result.layout.height,opts.page_size);
   const adapter=FlowchartSpecSchema.parse({chart_type:'program_flowchart',title:spec.title,nodes:[],edges:[]});
   const html=renderHtml(adapter,result.svg,page,theme);
   const outputs=await writeDiagramOutputs(opts,spec.title,result.svg,html);
   return {content:[{type:'text',text:JSON.stringify({valid:true,notation:'UML-inspired Sequence (basic subset)',geometry_ok:result.geometry.ok,geometry_warnings:result.geometry.warnings,page_size:page,outputs,...(opts.return_inline?{svg:result.svg,html}:{})},null,2)}]};
  }catch(error){return {isError:true,content:[{type:'text',text:JSON.stringify({valid:false,error:error instanceof Error?error.message:'Sequence generation failed.'})}]};}
 });
}
