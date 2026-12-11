import type { ChartType, IsoSymbolKey } from '../schema/flowchart.js';
import { ISO_SYMBOLS } from './symbols.js';

export const CLAUSE_11_MATRIX: Record<IsoSymbolKey, Record<ChartType, 'yes' | 'no' | 'warn'>> = Object.fromEntries(
  Object.entries(ISO_SYMBOLS).map(([key, symbol]) => [key, Object.fromEntries(
    (['business_process', 'data_flowchart', 'program_flowchart', 'system_flowchart', 'program_network', 'system_resources'] as ChartType[]).map((chart) => [
      chart,
      symbol.allowed_chart_types.includes(chart)
        ? (chart === 'business_process' && ['card', 'punched_tape', 'sequential_storage', 'loop_start', 'loop_end'].includes(key) ? 'warn' : 'yes')
        : 'no',
    ]),
  )]),
) as Record<IsoSymbolKey, Record<ChartType, 'yes' | 'no' | 'warn'>>;

export function isSymbolAllowed(symbol: IsoSymbolKey, chartType: ChartType): 'yes' | 'no' | 'warn' {
  return CLAUSE_11_MATRIX[symbol][chartType];
}
