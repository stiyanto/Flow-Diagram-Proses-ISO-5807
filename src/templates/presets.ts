import type { FlowchartSpec, TemplateName } from '../schema/flowchart.js';

export function getFlowchartTemplate(name:TemplateName):FlowchartSpec {
 const lane=name==='iso9001_sop_swimlane';
 const chart_type=lane?'business_process':name;
 const nodes=lane?[
  {id:'start',symbol:'terminator' as const,label:'Mulai',swimlane:'requester'},
  {id:'submit',symbol:'process' as const,label:'Ajukan permintaan',swimlane:'requester'},
  {id:'review',symbol:'decision' as const,label:'Disetujui?',swimlane:'approver'},
  {id:'revise',symbol:'manual_operation' as const,label:'Perbaiki pengajuan',swimlane:'requester'},
  {id:'end',symbol:'terminator' as const,label:'Selesai',swimlane:'approver'},
 ]:[
  {id:'start',symbol:'terminator' as const,label:'Start'},
  {id:'input',symbol:name==='data_flowchart'?'data' as const:'process' as const,label:'Receive input'},
  {id:'work',symbol:'process' as const,label:'Process'},
  ...(name==='data_flowchart'?[{id:'output',symbol:'data' as const,label:'Output data'}]:[]),
  {id:'end',symbol:'terminator' as const,label:'End'},
 ];
 const edges=lane?[
  {id:'e1',source:'start',target:'submit'},{id:'e2',source:'submit',target:'review'},
  {id:'e3',source:'review',target:'end',label:'Ya',kind:'yes' as const},
  {id:'e4',source:'review',target:'revise',label:'Tidak',kind:'no' as const},{id:'e5',source:'revise',target:'submit',kind:'loop' as const},
 ]:name==='data_flowchart'?[{id:'e1',source:'start',target:'input'},{id:'e2',source:'input',target:'work'},{id:'e3',source:'work',target:'output'},{id:'e4',source:'output',target:'end'}]:[{id:'e1',source:'start',target:'input'},{id:'e2',source:'input',target:'work'},{id:'e3',source:'work',target:'end'}];
 return {
  chart_type,title:lane?'Prosedur Operasional — Template':`${name.replaceAll('_',' ')} — Template`,direction:'RIGHT',swimlane_orientation:'horizontal',
  ...(lane?{swimlanes:[{id:'requester',title:'Pemohon'},{id:'approver',title:'Approver'}],iso9001:{doc_id:'SOP-XXX',revision:'00',process_owner:'Pemilik Proses',approved_by:'Approver'}}:{}),
  nodes,edges,
 } as FlowchartSpec;
}
