import { expect, it } from 'vitest';
import { straightenArchitectureRoutes } from '../src/architecture/routes.js';
import { getSymbolPorts } from '../src/iso/geometry.js';
import { verifyLayoutGeometry } from '../src/layout/verify-geometry.js';
import type { LayoutResult, PositionedNode, RoutedEdge } from '../src/layout/types.js';

const node=(id:string,x:number,y:number,width=260,height=136):PositionedNode=>({id,x,y,width,height,symbol:'process',label:id,laneId:'a',labelBounds:{x,y,width,height},ports:getSymbolPorts('process',x,y,width,height)});
const layout=(nodes:PositionedNode[],edges:RoutedEdge[]):LayoutResult=>({nodes,edges,width:700,height:800,direction:'DOWN',lanes:[],annotations:[]});

it('removes a tiny dogleg by aligning automatic endpoints on the two faces',()=>{
 const result=layout([node('a',100,100),node('b',90,350)],[{id:'e',source:'a',target:'b',source_side:'S',target_side:'N',sourcePort:{x:240,y:236},targetPort:{x:220,y:350},points:[{x:240,y:236},{x:240,y:246},{x:220,y:246},{x:220,y:350}]}]);
 expect(verifyLayoutGeometry(result).ok).toBe(true);
 straightenArchitectureRoutes(result);
 expect(result.edges[0]!.points).toEqual([{x:230,y:236},{x:230,y:350}]);
 expect(verifyLayoutGeometry(result).ok).toBe(true);
});

it('preserves a necessary detour around a blocking component',()=>{
 const points=[{x:230,y:236},{x:230,y:260},{x:400,y:260},{x:400,y:480},{x:230,y:480},{x:230,y:500}];
 const result=layout([node('a',100,100),node('b',100,500),node('obstacle',90,300,280,80)],[{id:'e',source:'a',target:'b',source_side:'S',target_side:'N',points}]);
 expect(verifyLayoutGeometry(result).ok).toBe(true);
 straightenArchitectureRoutes(result);
 expect(result.edges[0]!.points).toEqual(points);
 expect(verifyLayoutGeometry(result).ok).toBe(true);
});

it('keeps a detour if aligning endpoints would cross another relationship',()=>{
 const points=[{x:230,y:236},{x:230,y:260},{x:520,y:260},{x:520,y:480},{x:230,y:480},{x:230,y:500}];
 const result=layout([node('a',100,100),node('b',100,500),node('left',0,314,80,72),node('right',400,314,80,72)],[{id:'e',source:'a',target:'b',source_side:'S',target_side:'N',points},{id:'cross',source:'left',target:'right',source_side:'E',target_side:'W',points:[{x:80,y:350},{x:400,y:350}]}]);
 expect(verifyLayoutGeometry(result).ok).toBe(true);
 straightenArchitectureRoutes(result);
 expect(result.edges[0]!.points).toEqual(points);
 expect(verifyLayoutGeometry(result).ok).toBe(true);
});

it('reduces a redundant multi-corridor route to two bends when faces do not overlap',()=>{
 const source=node('a',20,100,160,100),target=node('b',400,500,160,100);
 const points=[{x:100,y:200},{x:100,y:240},{x:600,y:240},{x:600,y:460},{x:480,y:460},{x:480,y:500}];
 const result=layout([source,target],[{id:'e',source:'a',target:'b',source_side:'S',target_side:'N',points}]);
 expect(verifyLayoutGeometry(result).ok).toBe(true);
 straightenArchitectureRoutes(result);
 expect(result.edges[0]!.points).toEqual([{x:100,y:200},{x:100,y:240},{x:480,y:240},{x:480,y:500}]);
 expect(verifyLayoutGeometry(result).ok).toBe(true);
});
