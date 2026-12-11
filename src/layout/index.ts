import type { FlowchartSpec } from '../schema/flowchart.js';
import { layoutSwimlaneGrid } from './swimlane-grid.js';
import { routeSwimlaneEdges } from './channel-router.js';
import { layoutFreeFlowchart } from './elk-free.js';
import { verifyLayoutGeometry } from './verify-geometry.js';
import type { LayoutResult } from './types.js';

export interface CheckedLayout extends LayoutResult { geometry_ok:boolean; geometry_warnings:string[] }
export async function layoutFlowchart(spec:FlowchartSpec):Promise<CheckedLayout>{
 const swimlane=Boolean(spec.swimlanes?.length);
 const first=swimlane?routeSwimlaneEdges(await layoutSwimlaneGrid(spec)):await layoutFreeFlowchart(spec);
 let check=verifyLayoutGeometry(first);
 if(!check.ok){
  const retry=swimlane?routeSwimlaneEdges(await layoutSwimlaneGrid(spec,1.35)):await layoutFreeFlowchart(spec,1.35);
  const retryCheck=verifyLayoutGeometry(retry);
  if(retryCheck.ok)return{...retry,geometry_ok:true,geometry_warnings:[]};
  return{...retry,geometry_ok:false,geometry_warnings:[...new Set([...check.warnings,...retryCheck.warnings])]};
 }
 return{...first,geometry_ok:true,geometry_warnings:[]};
}
