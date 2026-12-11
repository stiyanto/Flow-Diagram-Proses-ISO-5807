import type { CustomTheme, IsoSymbolKey, ThemeName } from '../schema/flowchart.js';
import type { NodeThemeStyle } from '../iso/geometry.js';

export interface ResolvedTheme {
  name: ThemeName;
  background: string;
  fontFamily: string;
  nodeStyles: Record<IsoSymbolKey, NodeThemeStyle>;
  edgeStyle: { stroke: string; strokeWidth: number; loop: string; exception: string; labelFill: string; labelStroke: string; labelText: string };
  swimlanes: { alternate: string; labelFill: string; stroke: string; text: string };
  header: NodeThemeStyle;
}

type Palette = { fill: string; stroke: string };
const symbolKeys: IsoSymbolKey[] = ['data','stored_data','internal_storage','sequential_storage','direct_storage','document','manual_input','card','punched_tape','display','process','predefined_process','manual_operation','preparation','decision','parallel_mode','loop_start','loop_end','line','control_transfer','communication_link','dashed','connector','terminator','annotation','ellipsis'];
const corporate: Record<string, Palette> = {
  default: { fill: '#FFFFFF', stroke: '#1E293B' }, terminator: { fill: '#F1F5F9', stroke: '#1E3A5F' },
};
const colorful: Record<string, Palette> = {
  default: { fill: '#EEF2FF', stroke: '#3B5BDB' }, terminator: { fill: '#E8F4FB', stroke: '#1A8DB5' },
  manual_operation: { fill: '#EAF5EE', stroke: '#2D8B57' }, decision: { fill: '#FDE9EC', stroke: '#C03A4A' },
  data: { fill: '#FEF7E8', stroke: '#C4891A' }, storage: { fill: '#EEE8F8', stroke: '#7B4FBF' },
};

export function resolveTheme(theme: ThemeName, custom?: CustomTheme): ResolvedTheme {
  for (const [name, value] of Object.entries(custom ?? {})) {
    if (['accent', 'stroke', 'text', 'background'].includes(name) && value !== undefined && !/^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(value)) {
      throw new Error(`Custom theme ${name} must be a 3- or 6-digit hex color.`);
    }
  }
  const mono = theme === 'iso-monochrome';
  const palette = mono ? { default: { fill: '#FFFFFF', stroke: '#000000' }, terminator: { fill: '#FFFFFF', stroke: '#000000' } } : theme === 'colorful' ? colorful : corporate;
  const nodeStyles = Object.fromEntries(symbolKeys.map((key) => {
    const group = ['stored_data','internal_storage','sequential_storage','direct_storage'].includes(key) ? 'storage' : ['data','document','manual_input','card','punched_tape','display'].includes(key) ? 'data' : key === 'terminator' ? 'terminator' : key === 'manual_operation' ? 'manual_operation' : key === 'decision' ? 'decision' : 'default';
    const selected = palette[group] ?? palette.default;
    const stroke = custom?.accent && key === 'terminator' ? custom.accent : custom?.stroke ?? selected.stroke;
    return [key, { fill: custom?.background && key === 'annotation' ? custom.background : selected.fill, stroke, text: custom?.text ?? (mono ? '#000000' : '#0F172A'), strokeWidth: 1.75, fontFamily: custom?.font_family ?? 'Arial, sans-serif' }];
  })) as Record<IsoSymbolKey, NodeThemeStyle>;
  const edgeStroke = mono ? '#000000' : '#334155';
  return {
    name: theme, background: custom?.background ?? '#FFFFFF', fontFamily: custom?.font_family ?? 'Arial, sans-serif', nodeStyles,
    edgeStyle: { stroke: custom?.stroke ?? edgeStroke, strokeWidth: 1.75, loop: mono ? '#000000' : '#1E3A5F', exception: mono ? '#000000' : '#64748B', labelFill: '#FFFFFF', labelStroke: mono ? '#000000' : '#94A3B8', labelText: custom?.text ?? (mono ? '#000000' : '#0F172A') },
    swimlanes: { alternate: mono ? '#FFFFFF' : '#F8FAFC', labelFill: mono ? '#F8FAFC' : '#EEF2F6', stroke: mono ? '#000000' : '#CBD5E1', text: mono ? '#000000' : '#1E293B' },
    header: { fill: mono ? '#F8FAFC' : '#F1F5F9', stroke: custom?.accent ?? (mono ? '#000000' : '#1E3A5F'), text: custom?.text ?? (mono ? '#000000' : '#0F172A'), strokeWidth: 1.75, fontFamily: custom?.font_family ?? 'Arial, sans-serif' },
  };
}
