import { z } from 'zod';
import { DiagramText } from './text.js';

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
const HexColorSchema = DiagramText.regex(/^#(?:[\da-f]{3}|[\da-f]{6})$/i, 'Use a 3- or 6-digit hex color.');
export const CustomThemeSchema = z.object({ accent: HexColorSchema.optional(), stroke: HexColorSchema.optional(), text: HexColorSchema.optional(), background: HexColorSchema.optional(), font_family: DiagramText.optional() }).strict();
export type CustomTheme = z.infer<typeof CustomThemeSchema>;
const IdSchema = DiagramText.min(1).max(120).refine((value) => value.trim().length > 0, 'ID must contain a non-whitespace character.');

const NodeSchema = z.object({
  id: IdSchema, symbol: IsoSymbolKeySchema, label: DiagramText, sublabel: DiagramText.optional(), swimlane: IdSchema.optional(),
  identifier: DiagramText.optional(), descriptor: DiagramText.optional(), media_role: z.enum(['input', 'output']).optional(), detailed_ref: DiagramText.optional(),
  repetitive: z.boolean().optional(), overlay_labels: z.array(DiagramText).optional(), width: z.number().positive().optional(), height: z.number().positive().optional(),
});
const EdgeSchema = z.object({ id: IdSchema.optional(), source: IdSchema, target: IdSchema, label: DiagramText.optional(),
  line_style: z.enum(['solid', 'control_transfer', 'communication_link', 'dashed']).optional(), kind: z.enum(['normal', 'yes', 'no', 'loop', 'exception']).optional(),
  source_side: z.enum(['N', 'S', 'E', 'W']).optional(), target_side: z.enum(['N', 'S', 'E', 'W']).optional(),
});
const Iso9001Schema = z.object({ doc_id: DiagramText.optional(), title: DiagramText.optional(), subtitle: DiagramText.optional(), revision: DiagramText.optional(), effective_date: DiagramText.optional(), process_owner: DiagramText.optional(), department: DiagramText.optional(), prepared_by: DiagramText.optional(), reviewed_by: DiagramText.optional(), approved_by: DiagramText.optional(), inputs: z.array(DiagramText).optional(), outputs: z.array(DiagramText).optional(), prerequisites: z.array(DiagramText).optional(), kpis: z.array(DiagramText).optional(), risks: z.array(DiagramText).optional(), references: z.array(DiagramText).optional() });
export const FlowchartSpecSchema = z.object({
  chart_type: ChartTypeSchema, title: DiagramText, direction: z.enum(['RIGHT', 'DOWN']).default('RIGHT'),
  swimlanes: z.array(z.object({ id: IdSchema, title: DiagramText, role: DiagramText.optional() })).optional(),
  swimlane_orientation: z.enum(['horizontal', 'vertical']).default('horizontal'), iso9001: Iso9001Schema.optional(),
  nodes: z.array(NodeSchema).max(200), edges: z.array(EdgeSchema).max(600), annotations: z.array(z.object({ id: IdSchema, text: DiagramText, target_ids: z.array(IdSchema) })).optional(),
}).strict();
export type FlowchartSpec = z.infer<typeof FlowchartSpecSchema>;
export type FlowchartNode = FlowchartSpec['nodes'][number];
export type FlowchartEdge = FlowchartSpec['edges'][number];

export const GenerateOptionsSchema = z.object({
  theme: ThemeNameSchema.default('corporate'), custom_theme: CustomThemeSchema.optional(),
  output_format: z.enum(['both', 'svg', 'html']).default('both'), page_size: PageSizeSchema.default('auto'),
  output_dir: DiagramText.optional(), filename: DiagramText.optional(), return_inline: z.boolean().optional(), strict_iso: z.boolean().default(false), show_iso_codes: z.boolean().optional(),
});
export type GenerateOptions = z.infer<typeof GenerateOptionsSchema>;
