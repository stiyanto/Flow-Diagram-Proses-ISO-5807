import { readFile } from 'node:fs/promises';
import { expect, it } from 'vitest';
import { SequenceSpecSchema } from '../src/sequence/schema.js';
import { layoutSequence, renderSequence, verifySequenceLayout } from '../src/sequence/render.js';
import { resolveTheme } from '../src/themes/presets.js';
import { getFlowchartBrief } from '../src/workflow/brief.js';

const fixture=JSON.parse(await readFile(new URL('../examples/sequence-review/crm-proposal-sequence.json',import.meta.url),'utf8'));
it('accepts the CRM call trace and rejects wrong or unpaired replies',()=>{
 expect(SequenceSpecSchema.safeParse(fixture).success).toBe(true);
 for(const mutate of [
  (s:any)=>s.messages[2].reply_to='missing',
  (s:any)=>s.messages[2].target='db',
  (s:any)=>s.messages.pop(),
  (s:any)=>s.messages[2].id='submit',
  (s:any)=>s.participants[1].id='staff',
  (s:any)=>s.messages[0].target='missing',
  (s:any)=>s.messages[0].target='staff',
  (s:any)=>s.messages[0].kind='async',
 ]){const spec=structuredClone(fixture);mutate(spec);expect(SequenceSpecSchema.safeParse(spec).success).toBe(false);}
});

it('rejects a sender continuing while blocked by a synchronous call',()=>{
 const spec=structuredClone(fixture);
 spec.messages.splice(1,0,{id:'bad',source:'staff',target:'db',kind:'async',label:'Continue without reply'});
 expect(SequenceSpecSchema.safeParse(spec).success).toBe(false);
 const premature=structuredClone(fixture);
 premature.messages.splice(2,0,{id:'premature',source:'app',target:'staff',kind:'return',reply_to:'submit',label:'Return while child call is outstanding'});
 expect(SequenceSpecSchema.safeParse(premature).success).toBe(false);
});

it('renders ordered lifeline-attached messages, reply glyphs and safe text',()=>{
 const spec=SequenceSpecSchema.parse({...fixture,title:'CRM <script>alert(1)</script>'});
 const result=renderSequence(spec,resolveTheme('corporate'));
 expect(result.geometry).toEqual({ok:true,warnings:[]});
 expect(result.layout.messages).toHaveLength(8);
 expect(result.svg).toContain('sequence-key');
 expect(result.svg).toContain('data-kind="return"');
 expect(result.svg).toContain('stroke-dasharray="7 5"');
 expect(result.svg).not.toContain('<script>');
 expect(result.svg).not.toMatch(/<foreignObject|<marker|<filter/);
 for(let i=1;i<result.layout.messages.length;i++)expect(result.layout.messages[i]!.y).toBeGreaterThan(result.layout.messages[i-1]!.y);
});

it('supports async messages without manufacturing a reply',()=>{
 const spec=SequenceSpecSchema.parse({...fixture,messages:[{id:'signal',source:'staff',target:'app',kind:'async',label:'Signal'}]});
 const {svg,geometry}=renderSequence(spec,resolveTheme('iso-monochrome'));
 expect(geometry.ok).toBe(true);
 const message=svg.match(/<g id="message-c2lnbmFs"[\s\S]*?<g id="message-label/)!;
 expect(message[0]).toContain('data-kind="async"');
 expect(message[0]).not.toContain('<polygon');
});

it('detects a detached endpoint or text placed on an arrow',()=>{
 const layout=layoutSequence(SequenceSpecSchema.parse(fixture));
 layout.messages[0]!.x2+=5;
 layout.messages[0]!.labelBounds.y=layout.messages[0]!.y;
 expect(verifySequenceLayout(layout).warnings).toContain('Message detached from lifeline: submit');
 expect(verifySequenceLayout(layout).warnings).toContain('Message label collision: submit');
});

it('selects Sequence intake and the dedicated generator without ISO options',()=>{
 expect(getFlowchartBrief().questions[0]!.options.map(o=>o.value)).toEqual(['technical','business','architecture','sequence','erd']);
 const brief=getFlowchartBrief({chart_mode:'sequence',page_size:'A3-landscape',color_profile:'A'});
 expect(brief.preferences_complete).toBe(true);
 expect(brief.generation_tool).toBe('generate_sequence_diagram');
 expect(brief.generation_options.strict_iso).toBeUndefined();
 expect(brief.process_questions.join(' ')).toContain('lifeline');
});

it('keeps a two-participant diagram inside its frame with wrapped long text',()=>{
 const spec=SequenceSpecSchema.parse({...fixture,participants:fixture.participants.slice(0,2),messages:[{id:'signal',source:'staff',target:'app',kind:'async',label:'A long asynchronous signal label which must wrap above the message line'}]});
 const result=renderSequence(spec,resolveTheme('corporate'));
 expect(result.geometry.ok).toBe(true);
 expect(result.layout.messages[0]!.lines.length).toBeGreaterThan(1);
 expect(result.layout.messages[0]!.labelBounds.width).toBeLessThan(260);
});
