import { z } from 'zod';
import { DiagramText } from '../schema/text.js';
import { GenerateOptionsSchema } from '../schema/flowchart.js';

const id=DiagramText.trim().min(1);
export const SequenceSpecSchema=z.object({
 title:id,scope:id,preconditions:z.array(id).max(4).default([]),
 participants:z.array(z.object({id,name:id,kind:z.enum(['actor','component','datastore','system']),technology:DiagramText.trim().min(1).optional()}).strict()).min(2).max(10),
 messages:z.array(z.object({id,source:id,target:id,label:id,kind:z.enum(['call','return','async']),reply_to:id.optional()}).strict()).min(1).max(100),
}).strict().superRefine((spec,ctx)=>{
 const issue=(message:string,path:(string|number)[]=[])=>ctx.addIssue({code:'custom',message,path});
 const people=new Set<string>();
 for(const [i,p] of spec.participants.entries()){
  if(people.has(p.id))issue('Duplicate participant ID.',['participants',i,'id']);people.add(p.id);
  if(p.kind!=='actor'&&!p.technology)issue('Software participants require technology.',['participants',i,'technology']);
 }
 const ids=new Set<string>(),pending=new Map<string,typeof spec.messages[number]>(),stacks=new Map<string,string[]>(),blocked=new Set<string>();
 for(const [i,m] of spec.messages.entries()){
  if(ids.has(m.id))issue('Duplicate message ID.',['messages',i,'id']);ids.add(m.id);
  if(!people.has(m.source)||!people.has(m.target))issue('Unknown participant.',['messages',i]);
  if(m.source===m.target)issue('Self messages are not supported in this basic sequence subset.',['messages',i]);
  if(m.kind==='return'){
   const call=m.reply_to?pending.get(m.reply_to):undefined;
   if(!call||call.source!==m.target||call.target!==m.source)issue('Reply must reverse an earlier unanswered synchronous call.',['messages',i]);
   else{
    const stack=stacks.get(m.source)??[];
    if(stack.at(-1)!==m.reply_to||blocked.has(m.source))issue('Reply is out of call order.',['messages',i]);
    stack.pop();pending.delete(m.reply_to!);blocked.delete(m.target);
   }
  }else{
   if(m.reply_to)issue('Only a return message may use reply_to.',['messages',i]);
   if(blocked.has(m.source))issue('A synchronous caller must wait for its reply.',['messages',i]);
   if(m.kind==='call'){
    pending.set(m.id,m);blocked.add(m.source);
    const stack=stacks.get(m.target)??[];stack.push(m.id);stacks.set(m.target,stack);
   }
  }
 }
 if(pending.size)issue('Every synchronous call in this explicit trace requires a reply.');
});
export type SequenceSpec=z.infer<typeof SequenceSpecSchema>;
export const SequenceOptionsSchema=GenerateOptionsSchema.omit({strict_iso:true,show_iso_codes:true}).extend({page_size:GenerateOptionsSchema.shape.page_size.default('A3-landscape')});
