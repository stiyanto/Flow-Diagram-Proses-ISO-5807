import { z } from 'zod';
import { DiagramText } from '../schema/text.js';
import { GenerateOptionsSchema } from '../schema/flowchart.js';

const id=DiagramText.trim().min(1).max(120);
export const ArchitectureSpecSchema=z.object({
 title:DiagramText.trim().min(1),level:z.enum(['context','container','component','deployment']),direction:z.enum(['RIGHT','DOWN']).default('RIGHT'),
 nodes:z.array(z.object({id,kind:z.enum(['person','system','container','component','datastore','instance','infrastructure']),name:DiagramText.trim().min(1),technology:DiagramText.optional(),description:DiagramText.optional(),external:z.boolean().default(false),deployed_on:id.optional(),instance_of:id.optional()}).strict()).min(1).max(100),
 relationships:z.array(z.object({id,source:id,target:id,label:DiagramText.trim().min(1),technology:DiagramText.optional()}).strict()).max(300),
 boundary:z.object({name:DiagramText.trim().min(1),node_ids:z.array(id).min(1)}).strict().optional(),
 environment:id.optional(),
 container_ref:id.optional(),container_technology:id.optional(),
 deployment_nodes:z.array(z.object({id,name:id,technology:id,parent:id.optional(),external:z.boolean().default(false)}).strict()).max(100).optional(),
}).strict().superRefine((spec,ctx)=>{
 const ids=new Set<string>();
 for(const [i,n] of spec.nodes.entries()){
  if(ids.has(n.id))ctx.addIssue({code:'custom',path:['nodes',i,'id'],message:'Duplicate node ID.'});ids.add(n.id);
  if(spec.level==='context'&&!['person','system'].includes(n.kind))ctx.addIssue({code:'custom',path:['nodes',i,'kind'],message:'Context uses person and system elements only.'});
 }
 const relationships=new Set<string>();
 for(const [i,e] of spec.relationships.entries()){
  if(relationships.has(e.id))ctx.addIssue({code:'custom',path:['relationships',i,'id'],message:'Duplicate relationship ID.'});relationships.add(e.id);
  if(!ids.has(e.source)||!ids.has(e.target))ctx.addIssue({code:'custom',path:['relationships',i],message:'Unknown relationship endpoint.'});
  if(e.source===e.target)ctx.addIssue({code:'custom',path:['relationships',i],message:'Show an internal operation in a detail view, not a self relationship.'});
 }
 const members=spec.boundary?.node_ids??[];
 if(new Set(members).size!==members.length)ctx.addIssue({code:'custom',path:['boundary'],message:'Duplicate boundary member.'});
 for(const member of members){const node=spec.nodes.find(n=>n.id===member);
  if(!node||node.external||node.kind==='person')ctx.addIssue({code:'custom',path:['boundary'],message:'Boundary must reference internal system/container/datastore elements.'});
 }
 if(spec.level==='container'&&!spec.boundary)ctx.addIssue({code:'custom',path:['boundary'],message:'Container view requires a system boundary.'});
 const issue=(message:string)=>ctx.addIssue({code:'custom',message});
 if(spec.level==='component'){
  if(!spec.container_ref||!spec.container_technology||!spec.boundary)issue('Component view requires one container_ref, container_technology and boundary.');
  const components=spec.nodes.filter(n=>n.kind==='component');
  if(!components.length)issue('Component view requires at least one component.');
  if(spec.nodes.some(n=>n.id===spec.container_ref))issue('The container in scope is represented by its boundary, not by a separate element.');
  for(const n of components){
   if(n.external||!members.includes(n.id))issue('Every component must belong to the single container boundary.');
   if(!n.technology?.trim()||!n.description?.trim())issue('Every component requires a technology and responsibility description.');
  }
  for(const n of spec.nodes.filter(n=>['container','datastore'].includes(n.kind)))if(!n.technology?.trim()||!n.description?.trim())issue('Supporting containers and stores require a technology and responsibility description.');
  if(members.some(member=>spec.nodes.find(n=>n.id===member)?.kind!=='component'))issue('Only components belong inside a component view boundary.');
  if(spec.relationships.some(r=>!r.technology?.trim()))issue('Component relationships require an in-process technology or network/storage protocol.');
 }else if(spec.container_ref||spec.container_technology||spec.nodes.some(n=>n.kind==='component'))issue('Component fields and elements require a component view.');
 if(spec.level!=='deployment'){
  if(spec.environment||spec.deployment_nodes||spec.nodes.some(n=>n.deployed_on||n.instance_of||['instance','infrastructure'].includes(n.kind)))issue('Deployment fields and runtime kinds require a deployment view.');
 }else{
  if(!spec.environment||!spec.deployment_nodes?.length)issue('Deployment requires an environment and deployment nodes.');
  if(spec.boundary)issue('Use deployment nodes, not a static system boundary, in a deployment view.');
  const hosts=new Map((spec.deployment_nodes??[]).map(n=>[n.id,n]));
  if(hosts.size!==spec.deployment_nodes?.length)issue('Duplicate deployment node ID.');
  if(![...hosts.values()].some(h=>!h.external))issue('Deployment requires an internal deployment node.');
  for(const host of hosts.values()){
   if(ids.has(host.id))issue('Element and deployment node IDs must be distinct.');
   if(host.parent&&!hosts.has(host.parent))issue('Unknown parent deployment node.');
   if(host.parent&&hosts.has(host.parent)&&hosts.get(host.parent)!.external!==host.external)issue('Nested deployment nodes must share external placement status.');
   const visited=new Set<string>();let at:string|undefined=host.id;
   while(at){if(visited.has(at)){issue('Deployment node parent cycle.');break;}visited.add(at);at=hosts.get(at)?.parent;}
  }
  for(const n of spec.nodes){
   if(['person','container'].includes(n.kind)||n.kind==='system'&&!n.external)issue('Deployment uses instances, datastores, infrastructure and opaque external systems.');
   if(!n.technology?.trim())issue('Every deployment element requires a technology.');
   if(!n.description?.trim())issue('Every deployment element requires a responsibility description.');
   if(['instance','datastore'].includes(n.kind)&&!n.instance_of)issue('Runtime and datastore instances require instance_of.');
   if(!n.deployed_on&&!(n.external&&n.kind==='system'))issue('Deployment elements require deployed_on; opaque external systems may remain unplaced.');
   if(n.deployed_on){const host=hosts.get(n.deployed_on);if(!host)issue('Unknown deployment placement.');else if(host.external!==n.external)issue('Element external status must match its deployment node.');}
  }
  if(spec.relationships.some(r=>!r.technology?.trim()))issue('Deployment relationships require a protocol or trigger technology.');
 }
});
export type ArchitectureSpec=z.infer<typeof ArchitectureSpecSchema>;
export const ArchitectureOptionsSchema=GenerateOptionsSchema.omit({strict_iso:true,show_iso_codes:true}).extend({page_size:GenerateOptionsSchema.shape.page_size.default('A3-landscape')});
