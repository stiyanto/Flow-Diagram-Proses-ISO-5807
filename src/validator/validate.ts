import type { ChartType, FlowchartEdge, FlowchartNode, FlowchartSpec } from '../schema/flowchart.js';
import { isSymbolAllowed } from '../iso/matrix.js';
import { getDefaultSize, symbolLabelWidth, wrapLabelLines } from '../iso/geometry.js';

export interface ValidationIssue {
  code: string;
  severity: 'error' | 'warning';
  clause?: string;
  message: string;
  target_id?: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  summary: { node_count: number; edge_count: number; swimlane_count: number; chart_type: ChartType };
}

const normalizedKey = (value: string | undefined): string => value?.trim().toLocaleLowerCase() ?? '';

export function validateAndNormalizeSpec(
  spec: FlowchartSpec,
  options: { strict_iso?: boolean } = {},
): ValidationResult & { normalizedSpec: FlowchartSpec } {
  const strict = options.strict_iso ?? false;
  const normalizedSpec: FlowchartSpec = {
    ...spec,
    nodes: [...spec.nodes],
    edges: spec.edges.map((edge, index) => ({ ...edge, id: edge.id || `edge-${index + 1}` })),
    annotations: [...(spec.annotations ?? [])],
  };
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];
  const add = (issue: ValidationIssue, strictOnly = false) => {
    if (strictOnly && !strict) warnings.push({ ...issue, severity: 'warning' });
    else (issue.severity === 'error' ? errors : warnings).push(issue);
  };

  if (normalizedSpec.swimlanes?.length) {
    const expected = normalizedSpec.swimlane_orientation === 'vertical' ? 'DOWN' : 'RIGHT';
    if (normalizedSpec.direction !== expected) {
      warnings.push({ code: 'DIRECTION_NORMALIZED', severity: 'warning', clause: 'layout', message: `Direction ${normalizedSpec.direction} conflicts with swimlane orientation; normalized to ${expected}.` });
      normalizedSpec.direction = expected;
    }
  }

  const ids = new Set<string>();
  for (const node of normalizedSpec.nodes) {
    if (ids.has(node.id)) add({ code: 'DUPLICATE_NODE_ID', severity: 'error', message: `Duplicate node id "${node.id}".`, target_id: node.id });
    ids.add(node.id);
    if(node.repetitive||node.overlay_labels?.length)add({code:'UNSUPPORTED_REPETITIVE_REPRESENTATION',severity:'error',clause:'10.3.2',message:'Repetitive stacked symbols and copy labels are not supported yet. Use explicit document nodes and labels instead.',target_id:node.id});
    if(node.label&&!['parallel_mode','line','dashed','communication_link','control_transfer','ellipsis'].includes(node.symbol)){
      const size=getDefaultSize(node.symbol,normalizedSpec.direction),width=node.width??size.width,height=node.height??size.height;
      if(wrapLabelLines(node.label,symbolLabelWidth(node.symbol,width),12).length*12>height*.72){
        add({code:'LABEL_EXCEEDS_SYMBOL',severity:'error',message:'Label would become unreadable inside the symbol. Shorten it or explicitly enlarge the node.',target_id:node.id});
      }
    }
  }
  const edges = normalizedSpec.edges;
  for(const annotation of normalizedSpec.annotations??[]){
    if(wrapLabelLines(annotation.text,148,11).length>2)add({code:'ANNOTATION_EXCEEDS_BOX',severity:'error',message:'Annotation is too long for its box. Shorten it or split it into separate notes.',target_id:annotation.id});
  }
  const edgeIds = new Set<string>();
  for (const edge of edges) {
    if (edgeIds.has(edge.id!)) add({ code: 'DUPLICATE_EDGE_ID', severity: 'error', message: `Duplicate edge id "${edge.id}".`, target_id: edge.id });
    edgeIds.add(edge.id!);
    if (!ids.has(edge.source)) add({ code: 'DANGLING_EDGE_SOURCE', severity: 'error', message: `Edge source "${edge.source}" does not exist.`, target_id: edge.id });
    if (!ids.has(edge.target)) add({ code: 'DANGLING_EDGE_TARGET', severity: 'error', message: `Edge target "${edge.target}" does not exist.`, target_id: edge.id });
  }
  const laneIds = new Set<string>();
  for (const lane of normalizedSpec.swimlanes ?? []) {
    if (laneIds.has(lane.id)) add({ code: 'DUPLICATE_SWIMLANE_ID', severity: 'error', message: `Duplicate swimlane id "${lane.id}".`, target_id: lane.id });
    laneIds.add(lane.id);
  }
  const nodesById = new Map(normalizedSpec.nodes.map((node) => [node.id, node]));
  for (const lane of normalizedSpec.nodes) {
    if (lane.swimlane && !normalizedSpec.swimlanes?.some((item) => item.id === lane.swimlane)) {
      add({ code: 'UNKNOWN_SWIMLANE', severity: 'error', message: `Swimlane "${lane.swimlane}" does not exist.`, target_id: lane.id });
    }
    const allowed = isSymbolAllowed(lane.symbol, normalizedSpec.chart_type);
    if (allowed === 'no') add({ code: 'CLAUSE_11_SYMBOL_INCOMPATIBLE', severity: 'error', clause: '11', message: `Symbol "${lane.symbol}" is not listed for chart type "${normalizedSpec.chart_type}".`, target_id: lane.id }, true);
    if (allowed === 'warn') warnings.push({ code: 'CLAUSE_11_SYMBOL_ADVISORY', severity: 'warning', clause: '11', message: `Symbol "${lane.symbol}" is discouraged for chart type "${normalizedSpec.chart_type}".`, target_id: lane.id });
  }

  const annotationNodes = normalizedSpec.nodes.filter((node) => node.symbol === 'annotation');
  for (const annotation of annotationNodes) {
    const incident = edges.filter((edge) => edge.source === annotation.id || edge.target === annotation.id);
    if (!incident.length) {
      add({ code: 'ANNOTATION_WITHOUT_EDGE', severity: 'error', clause: '9.4.3', message: 'An annotation node must connect to at least one flowchart node.', target_id: annotation.id });
      continue;
    }
    const targets = [...new Set(incident.flatMap((edge) => [edge.source, edge.target]).filter((id) => id !== annotation.id))];
    normalizedSpec.annotations!.push({ id: annotation.id, text: annotation.label, target_ids: targets });
    normalizedSpec.nodes = normalizedSpec.nodes.filter((node) => node.id !== annotation.id);
    normalizedSpec.edges = normalizedSpec.edges.filter((edge) => edge.source !== annotation.id && edge.target !== annotation.id);
    ids.delete(annotation.id);
  }
  const annotationIds = new Set<string>();
  for (const annotation of normalizedSpec.annotations ?? []) {
    if (ids.has(annotation.id) || annotationIds.has(annotation.id)) add({ code: 'DUPLICATE_ANNOTATION_ID', severity: 'error', clause: '9.4.3', message: `Duplicate annotation id "${annotation.id}".`, target_id: annotation.id });
    annotationIds.add(annotation.id);
    for (const target of annotation.target_ids) if (!ids.has(target)) add({ code: 'DANGLING_ANNOTATION_TARGET', severity: 'error', clause: '9.4.3', message: `Annotation target "${target}" does not exist.`, target_id: annotation.id });
  }

  const keyFor = (node: FlowchartNode) => normalizedKey(node.identifier) || normalizedKey(node.label);
  for (const start of normalizedSpec.nodes.filter((node) => node.symbol === 'loop_start')) {
    const key = keyFor(start);
    if (!key || !normalizedSpec.nodes.some((node) => node.symbol === 'loop_end' && keyFor(node) === key)) add({ code: 'UNPAIRED_LOOP_START', severity: 'error', clause: '9.2.2.6', message: 'Loop start has no matching loop end by a non-empty identifier or label.', target_id: start.id });
  }
  for (const end of normalizedSpec.nodes.filter((node) => node.symbol === 'loop_end')) {
    const key = keyFor(end);
    if (!key || !normalizedSpec.nodes.some((node) => node.symbol === 'loop_start' && keyFor(node) === key)) add({ code: 'UNPAIRED_LOOP_END', severity: 'error', clause: '9.2.2.6', message: 'Loop end has no matching loop start by a non-empty identifier or label.', target_id: end.id });
  }

  const connectors = normalizedSpec.nodes.filter((node) => node.symbol === 'connector');
  const connectorGroups = new Map<string, FlowchartNode[]>();
  for (const node of connectors) {
    const key = keyFor(node);
    connectorGroups.set(key, [...(connectorGroups.get(key) ?? []), node]);
  }
  for (const [key, group] of connectorGroups) {
    const degrees = group.map((node) => ({
      node,
      inDegree: edges.filter((edge) => edge.target === node.id).length,
      outDegree: edges.filter((edge) => edge.source === node.id).length,
    }));
    const hasOutgoingOnly = degrees.some(({ inDegree, outDegree }) => inDegree === 0 && outDegree > 0);
    const hasIncomingOnly = degrees.some(({ inDegree, outDegree }) => inDegree > 0 && outDegree === 0);
    if (!key || !hasOutgoingOnly || !hasIncomingOnly) {
      for (const node of group) add({ code: 'UNPAIRED_CONNECTOR', severity: 'error', clause: '9.4.1', message: 'Connector must have a matching identifier or label and pair in the opposite flow direction.', target_id: node.id }, true);
    }
  }

  for (const node of normalizedSpec.nodes.filter((item) => item.symbol === 'decision')) {
    const exits = edges.filter((edge) => edge.source === node.id);
    if (exits.length < 2) warnings.push({ code: 'DECISION_FEWER_THAN_TWO_EXITS', severity: 'warning', clause: '10.3.1.2', message: 'A decision should have at least two outgoing exits.', target_id: node.id });
    if (exits.some((edge) => !edge.label?.trim() && !edge.kind)) warnings.push({ code: 'DECISION_UNLABELED_EXIT', severity: 'warning', clause: '10.3.1.2', message: 'Decision exits should be labeled.', target_id: node.id });
  }

  if (normalizedSpec.chart_type === 'data_flowchart') {
    for (const node of normalizedSpec.nodes.filter((item) => ['process', 'predefined_process', 'manual_operation', 'preparation'].includes(item.symbol))) {
      const incoming = edges.filter((edge) => edge.target === node.id).map((edge) => nodesById.get(edge.source));
      const outgoing = edges.filter((edge) => edge.source === node.id).map((edge) => nodesById.get(edge.target));
      const isData = (candidate: FlowchartNode | undefined) => !!candidate && ['data', 'stored_data', 'internal_storage', 'sequential_storage', 'direct_storage', 'document', 'manual_input', 'card', 'punched_tape', 'display'].includes(candidate.symbol);
      if (!incoming.some(isData) || !outgoing.some(isData)) add({ code: 'DATA_FLOW_PROCESS_ADJACENCY', severity: 'error', clause: '4', message: 'A process in a data flowchart should have an adjacent data symbol before and after it.', target_id: node.id }, true);
    }
  }

  if (normalizedSpec.chart_type === 'business_process') {
    for (const field of ['doc_id', 'process_owner', 'approved_by'] as const) {
      if (!normalizedSpec.iso9001?.[field]?.trim()) warnings.push({ code: `ISO9001_MISSING_${field.toUpperCase()}`, severity: 'warning', clause: '7.5', message: `ISO 9001 document control field "${field}" is missing.` });
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    summary: { node_count: normalizedSpec.nodes.length, edge_count: normalizedSpec.edges.length, swimlane_count: normalizedSpec.swimlanes?.length ?? 0, chart_type: normalizedSpec.chart_type },
    normalizedSpec,
  };
}
