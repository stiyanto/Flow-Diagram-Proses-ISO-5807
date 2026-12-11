import type { FlowchartEdge, FlowchartNode, FlowchartSpec } from '../schema/flowchart.js';
import type { Point } from '../iso/geometry.js';
export interface PositionedNode extends FlowchartNode { x:number;y:number;width:number;height:number;laneId:string;ports:Record<'N'|'S'|'E'|'W',Point>;labelBounds:{x:number;y:number;width:number;height:number} }
export interface RoutedEdge extends FlowchartEdge { id:string;points:Point[];labelBounds?:{x:number;y:number;width:number;height:number};sourcePort?:Point;targetPort?:Point }
export interface PositionedLane { headerHeight?:number;id:string;title:string;role?:string;x:number;y:number;width:number;height:number }
export interface PositionedAnnotation { id:string;text:string;target_ids:string[];x:number;y:number;width:number;height:number }
export interface LayoutResult { width:number;height:number;nodes:PositionedNode[];edges:RoutedEdge[];lanes:PositionedLane[];annotations:PositionedAnnotation[];direction:'RIGHT'|'DOWN' }
export interface SwimlaneGridResult { spec:FlowchartSpec;nodes:PositionedNode[];lanes:PositionedLane[];annotations:PositionedAnnotation[];direction:'RIGHT'|'DOWN';width:number;height:number;feedbackEdgeIds:string[] }
