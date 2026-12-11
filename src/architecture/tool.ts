import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { writeDiagramOutputs } from '../renderer/export.js';
import { ArchitectureSpecSchema, ArchitectureOptionsSchema } from './schema.js';
import { generateArchitecture } from './generate.js';
import { resolveTheme } from '../themes/presets.js';
import { resolvePageSize } from '../renderer/page-size.js';
import { renderHtml } from '../renderer/html.js';

export function registerArchitectureTool(server:McpServer){
 server.tool('generate_system_architecture','Generate editable C4-inspired Context, Container, Component or Deployment architecture diagrams. Separate notation from ISO flowcharts. For new requests collect level, scope, elements, relationships, paper and color via get_flowchart_brief.',{spec:ArchitectureSpecSchema,options:ArchitectureOptionsSchema.optional()},async({spec,options})=>{
  try{
   const opts=ArchitectureOptionsSchema.parse(options??{}),theme=resolveTheme(opts.theme,opts.custom_theme);
   const result=await generateArchitecture(spec,theme),page=resolvePageSize(result.layout.width,result.layout.height,opts.page_size);
   const html=renderHtml(result.adapter,result.svg,page,theme);
   const outputs=await writeDiagramOutputs(opts,spec.title,result.svg,html);
   return {content:[{type:'text',text:JSON.stringify({valid:true,notation:'C4-inspired',level:spec.level,geometry_ok:result.geometry.ok,geometry_warnings:result.geometry.warnings,outputs,page_size:page,...(opts.return_inline?{svg:result.svg,html}:{})},null,2)}]};
  }catch(error){return {isError:true,content:[{type:'text',text:JSON.stringify({valid:false,error:error instanceof Error?error.message:'Architecture generation failed.'})}]};}
 });
}
