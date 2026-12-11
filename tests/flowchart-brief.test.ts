import { expect, it } from 'vitest';
import { getFlowchartBrief } from '../src/workflow/brief.js';
import { GenerateOptionsSchema, FlowchartSpecSchema } from '../src/schema/flowchart.js';
import { resolveTheme } from '../src/themes/presets.js';

it('asks three missing preferences without silently selecting a recommendation',()=>{
 const brief=getFlowchartBrief();
 expect(brief.questions.map(q=>q.id)).toEqual(['chart_mode','page_size','color_profile']);
 expect(brief.preferences_complete).toBe(false);
 expect(brief.generation_options.theme).toBeUndefined();
 expect(brief.questions[2]!.options.map(o=>o.value)).toEqual(['A','B','C','D']);
});

it('asks only unanswered choices and maps business to a vertical swimlane',()=>{
 const brief=getFlowchartBrief({chart_mode:'business',color_profile:'B'});
 expect(brief.questions.map(q=>q.id)).toEqual(['page_size']);
 expect(brief.spec_settings).toMatchObject({chart_type:'business_process',swimlane_orientation:'vertical',direction:'DOWN'});
 expect(brief.generation_options.theme).toBe('iso-monochrome');
});

it('maps all offered palettes to valid generation options and renderable colors',()=>{
 for(const color_profile of ['A','B','C','D'] as const){
  const brief=getFlowchartBrief({chart_mode:'technical',page_size:'A3-portrait',color_profile});
  expect(brief.preferences_complete).toBe(true);
  const opts=GenerateOptionsSchema.parse(brief.generation_options);
  expect(opts.strict_iso).toBe(true);
  expect(FlowchartSpecSchema.parse({...brief.spec_settings,title:'Test',nodes:[],edges:[]}).chart_type).toBe('system_flowchart');
  const theme=resolveTheme(opts.theme,opts.custom_theme);
  if(color_profile==='C')expect(theme.edgeStyle.stroke).toBe('#52745A');
  if(color_profile==='D')expect(opts.theme).toBe('colorful');
 }
});

it('accepts supplied brand colors without asking the color question again',()=>{
 const brief=getFlowchartBrief({chart_mode:'business',page_size:'A4-landscape',custom_theme:{stroke:'#123456'}});
 expect(brief.questions).toEqual([]);
 expect(brief.generation_options.custom_theme?.stroke).toBe('#123456');
});
