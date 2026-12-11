import { z } from 'zod';

export const IsoSymbolKeySchema = z.enum([
  'data', 'stored_data', 'internal_storage', 'sequential_storage', 'direct_storage', 'document', 'manual_input', 'card', 'punched_tape', 'display',
  'process', 'predefined_process', 'manual_operation', 'preparation', 'decision', 'parallel_mode', 'loop_start', 'loop_end',
  'line', 'control_transfer', 'communication_link', 'dashed',
  'connector', 'terminator', 'annotation', 'ellipsis',
]);
export type IsoSymbolKey = z.infer<typeof IsoSymbolKeySchema>;
export const ChartTypeSchema = z.enum(['business_process', 'data_flowchart', 'program_flowchart', 'system_flowchart', 'program_network', 'system_resources']);
export type ChartType = z.infer<typeof ChartTypeSchema>;
export const PageSizeSchema = z.enum(['auto', 'A4-landscape', 'A4-portrait', 'A3-landscape', 'A3-portrait', 'F4-landscape', 'F4-portrait']);
export type PageSize = z.infer<typeof PageSizeSchema>;
export const ThemeNameSchema = z.enum(['corporate', 'iso-monochrome', 'colorful']);
export type ThemeName = z.infer<typeof ThemeNameSchema>;
export const TemplateNameSchema = z.enum(['iso9001_sop_swimlane', 'program_flowchart', 'system_flowchart', 'data_flowchart', 'program_network', 'system_resources']);
export type TemplateName = z.infer<typeof TemplateNameSchema>;
export const CustomThemeSchema = z.object({ accent: z.string().optional(), stroke: z.string().optional(), text: z.string().optional(), background: z.string().optional(), font_family: z.string().optional() }).strict();
export type CustomTheme = z.infer<typeof CustomThemeSchema>;

const NodeSchema = z.object({
  id: z.string().min(1), symbol: IsoSymbolKeySchema, label: z.string(), sublabel: z.string().optional(), swimlane: z.string().optional(),
  identifier: z.string().optional(), descriptor: z.string().optional(), media_role: z.enum(['input', 'output']).optional(), detailed_ref: z.string().optional(),
  repetitive: z.boolean().optional(), overlay_labels: z.array(z.string()).optional(), width: z.number().positive().optional(), height: z.number().positive().optional(),
});
const EdgeSchema = z.object({ id: z.string().optional(), source: z.string().min(1), target: z.string().min(1), label: z.string().optional(),
  line_style: z.enum(['solid', 'control_transfer', 'communication_link', 'dashed']).optional(), kind: z.enum(['normal', 'yes', 'no', 'loop', 'exception']).optional(),
  source_side: z.enum(['N', 'S', 'E', 'W']).optional(), target_side: z.enum(['N', 'S', 'E', 'W']).optional(),
});
const Iso9001Schema = z.object({ doc_id: z.string().optional(), title: z.string().optional(), subtitle: z.string().optional(), revision: z.string().optional(), effective_date: z.string().optional(), process_owner: z.string().optional(), department: z.string().optional(), prepared_by: z.string().optional(), reviewed_by: z.string().optional(), approved_by: z.string().optional(), inputs: z.array(z.string()).optional(), outputs: z.array(z.string()).optional(), prerequisites: z.array(z.string()).optional(), kpis: z.array(z.string()).optional(), risks: z.array(z.string()).optional(), references: z.array(z.string()).optional() });
export const FlowchartSpecSchema = z.object({
  chart_type: ChartTypeSchema, title: z.string(), direction: z.enum(['RIGHT', 'DOWN']).default('RIGHT'),
  swimlanes: z.array(z.object({ id: z.string(), title: z.string(), role: z.string().optional() })).optional(),
  swimlane_orientation: z.enum(['horizontal', 'vertical']).default('horizontal'), iso9001: Iso9001Schema.optional(),
  nodes: z.array(NodeSchema), edges: z.array(EdgeSchema), annotations: z.array(z.object({ id: z.string(), text: z.string(), target_ids: z.array(z.string()) })).optional(),
}).strict();
export type FlowchartSpec = z.infer<typeof FlowchartSpecSchema>;
export type FlowchartNode = FlowchartSpec['nodes'][number];
export type FlowchartEdge = FlowchartSpec['edges'][number];

export const GenerateOptionsSchema = z.object({
  theme: ThemeNameSchema.default('corporate'), custom_theme: CustomThemeSchema.optional(),
  output_format: z.enum(['both', 'svg', 'html']).default('both'), page_size: PageSizeSchema.default('auto'),
  output_dir: z.string().optional(), filename: z.string().optional(), return_inline: z.boolean().optional(), strict_iso: z.boolean().default(false), show_iso_codes: z.boolean().optional(),
});
export type GenerateOptions = z.infer<typeof GenerateOptionsSchema>;
