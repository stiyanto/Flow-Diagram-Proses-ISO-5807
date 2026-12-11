import type { ChartType, IsoSymbolKey } from '../schema/flowchart.js';

export interface IsoSymbolDef { key: IsoSymbolKey; clause: string; name: string; category: 'Data' | 'Process' | 'Line' | 'Special'; description: string; allowed_chart_types: ChartType[] }
const all: ChartType[] = ['data_flowchart', 'program_flowchart', 'system_flowchart', 'program_network', 'system_resources', 'business_process'];
const dataCharts: ChartType[] = ['data_flowchart', 'system_flowchart', 'program_network', 'system_resources'];
const programCharts: ChartType[] = ['program_flowchart', 'system_flowchart', 'program_network'];
const resourceProcess: ChartType[] = ['data_flowchart', 'program_flowchart', 'system_flowchart', 'program_network', 'business_process'];
const processCharts: ChartType[] = ['data_flowchart', 'program_flowchart', 'system_flowchart', 'program_network', 'system_resources', 'business_process'];
const def = (key: IsoSymbolKey, clause: string, name: string, category: IsoSymbolDef['category'], description: string, allowed_chart_types = all): IsoSymbolDef => ({ key, clause, name, category, description, allowed_chart_types });

export const ISO_SYMBOLS: Record<IsoSymbolKey, IsoSymbolDef> = {
  data: def('data','9.1.1.1','Data (Basic)','Data','Data input or output.', [...dataCharts, 'business_process']),
  stored_data: def('stored_data','9.1.1.2','Stored data (Basic)','Data','Data stored in a general form.', [...dataCharts, 'business_process']),
  internal_storage: def('internal_storage','9.1.2.1','Internal storage','Data','Data held in internal storage.', dataCharts),
  sequential_storage: def('sequential_storage','9.1.2.2','Sequential access storage','Data','Sequential access storage medium.', [...dataCharts, 'business_process']),
  direct_storage: def('direct_storage','9.1.2.3','Direct access storage','Data','Direct access storage medium.', [...dataCharts, 'business_process']),
  document: def('document','9.1.2.4','Document','Data','Document or report.', [...dataCharts, 'business_process']),
  manual_input: def('manual_input','9.1.2.5','Manual input','Data','Data entered manually.', [...dataCharts, 'business_process']),
  card: def('card','9.1.2.6','Card','Data','Punched card medium.', [...dataCharts, 'business_process']),
  punched_tape: def('punched_tape','9.1.2.7','Punched tape','Data','Punched tape medium.', [...dataCharts, 'business_process']),
  display: def('display','9.1.2.8','Display','Data','Information displayed to a user.', [...dataCharts, 'business_process']),
  process: def('process','9.2.1','Process (Basic)','Process','Defined processing operation.', processCharts),
  predefined_process: def('predefined_process','9.2.2.1','Predefined process','Process','Process defined elsewhere.', resourceProcess),
  manual_operation: def('manual_operation','9.2.2.2','Manual operation','Process','Operation performed manually.', resourceProcess),
  preparation: def('preparation','9.2.2.3','Preparation','Process','Preparation or setup operation.', programCharts.concat('business_process')),
  decision: def('decision','9.2.2.4','Decision','Process','Conditional choice or branching.', programCharts.concat('business_process')),
  parallel_mode: def('parallel_mode','9.2.2.5','Parallel mode','Process','Synchronization of parallel operations.', resourceProcess),
  loop_start: def('loop_start','9.2.2.6','Loop limit (start)','Process','Beginning boundary of a loop.', ['program_flowchart','business_process']),
  loop_end: def('loop_end','9.2.2.6','Loop limit (end)','Process','Ending boundary of a loop.', ['program_flowchart','business_process']),
  line: def('line','9.3.1','Line (Basic)','Line','Flow direction line.'),
  control_transfer: def('control_transfer','9.3.2.1','Control transfer','Line','Control transfer line.', ['program_flowchart','system_flowchart','program_network','system_resources','business_process']),
  communication_link: def('communication_link','9.3.2.2','Communication link','Line','Communication link between system elements.', ['data_flowchart','system_flowchart','program_network','system_resources','business_process']),
  dashed: def('dashed','9.3.2.3','Dashed line','Line','Dashed connection line.'),
  connector: def('connector','9.4.1','Connector','Special','Continuation connector.'),
  terminator: def('terminator','9.4.2','Terminator','Special','Beginning or end of a process.'),
  annotation: def('annotation','9.4.3','Annotation','Special','Explanatory annotation linked to a flowchart element.'),
  ellipsis: def('ellipsis','9.4.4','Ellipsis','Special','Omitted or repeated sequence.'),
};

export function listIsoSymbols(chartType?: ChartType): IsoSymbolDef[] {
  return Object.values(ISO_SYMBOLS).filter((symbol) => !chartType || symbol.allowed_chart_types.includes(chartType));
}
