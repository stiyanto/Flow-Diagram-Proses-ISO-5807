import { expect, it } from 'vitest';
import { placeEdgeLabels, routeIntersectsBox } from '../src/layout/edge-labels.js';
import { verifyLayoutGeometry } from '../src/layout/verify-geometry.js';
import type { RoutedEdge } from '../src/layout/types.js';

it('keeps a long label clear of its own vertical route and a neighboring route',()=>{
 const edges:RoutedEdge[]=[{id:'yes',source:'a',target:'b',label:'Setuju dan tanda tangan',points:[{x:220,y:30},{x:220,y:240}]},{id:'no',source:'a',target:'c',label:'Menolak',points:[{x:245,y:30},{x:245,y:240}]}];
 placeEdgeLabels(edges,[],{x:0,y:0,width:600,height:300});
 for(const edge of edges)for(const route of edges)expect(routeIntersectsBox(route.points,edge.labelBounds!,5)).toBe(false);
});

it('rejects geometry with text crossing a route even when no node overlaps',()=>{
 const edges:RoutedEdge[]=[{id:'bad',source:'a',target:'b',label:'Menolak',points:[{x:100,y:20},{x:100,y:200}],labelBounds:{x:70,y:80,width:80,height:22}}];
 const check=verifyLayoutGeometry({width:300,height:300,nodes:[],lanes:[],annotations:[],direction:'DOWN',edges});
 expect(check.warnings).toContain('Label intersects route: bad, bad');
});

it('uses a single segment between aligned unobstructed swimlane ports',async()=>{
 const {FlowchartSpecSchema}=await import('../src/schema/flowchart.js');
 const {layoutSwimlaneGrid}=await import('../src/layout/swimlane-grid.js');
 const {routeSwimlaneEdges}=await import('../src/layout/channel-router.js');
 const spec=FlowchartSpecSchema.parse({chart_type:'business_process',title:'Straight',swimlanes:[{id:'one',title:'One'}],nodes:[{id:'a',symbol:'process',label:'A',swimlane:'one'},{id:'b',symbol:'process',label:'B',swimlane:'one'}],edges:[{source:'a',target:'b'}]});
 const result=routeSwimlaneEdges(await layoutSwimlaneGrid(spec));
 expect(result.edges[0]!.points).toHaveLength(2);
 expect(verifyLayoutGeometry(result).ok).toBe(true);
});
