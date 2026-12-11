import { FlowchartSpecSchema } from '../dist/schema/flowchart.js';
import { layoutFlowchart } from '../dist/layout/index.js';
import { renderSvg } from '../dist/renderer/svg.js';
import { resolveTheme } from '../dist/themes/presets.js';
import { spawn } from 'node:child_process';
import { access, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const chrome=process.env.CHROME_PATH??'C:/Program Files/Google/Chrome/Application/chrome.exe';
await access(chrome);
const profile=await mkdtemp(path.join(tmpdir(),'iso-gallery-browser-'));
const child=spawn(chrome,['--headless','--disable-gpu','--no-first-run','--remote-debugging-port=0','--remote-debugging-address=127.0.0.1',`--user-data-dir=${profile}`,'about:blank'],{windowsHide:true,stdio:['ignore','ignore','pipe']});
let chromeStderr='',chromeSpawnError;
child.stderr.on('data',chunk=>{chromeStderr=(chromeStderr+chunk.toString()).slice(-6000);});
child.once('error',error=>{chromeSpawnError=error;});
let ws;const waits=new Map(),events=new Map();let nextId=0;
const delay=ms=>new Promise(r=>setTimeout(r,ms));
try{
 let port;
 for(let i=0;i<100;i++){
  if(chromeSpawnError)throw new Error(`Chrome could not start: ${chromeSpawnError.message}`);
  if(child.exitCode!==null&&child.exitCode!==0)throw new Error(`Chrome exited before readiness (code ${child.exitCode}): ${chromeStderr}`);
  try{const candidate=Number((await readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0]);if(Number.isInteger(candidate)&&candidate>0&&candidate<65536){port=candidate;break;}}catch{}
  await delay(100);
 }
 if(!port)throw new Error(`Headless Chrome did not expose a debugging endpoint after 10s (exit=${child.exitCode}, signal=${child.signalCode}). ${chromeStderr}`);
 const pages=await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
 ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);
 ws.addEventListener('message',e=>{const message=JSON.parse(e.data);if(message.id){const p=waits.get(message.id);if(p){clearTimeout(p.timer);waits.delete(message.id);message.error?p.reject(new Error(message.error.message)):p.resolve(message.result);}}else if(events.has(message.method)){events.get(message.method)();events.delete(message.method);}});
 await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',reject,{once:true});});
 const rpc=(method,params={})=>new Promise((resolve,reject)=>{const id=++nextId;const timer=setTimeout(()=>{waits.delete(id);reject(new Error(`CDP timeout: ${method}`));},15000);waits.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params}));});
 const evaluate=async expression=>{const r=await rpc('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw new Error(r.exceptionDetails.text);return r.result.value;};
 const navigate=async url=>{const loaded=new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('Page load timeout')),15000);events.set('Page.loadEventFired',()=>{clearTimeout(timer);resolve();});});await rpc('Page.navigate',{url});await loaded;};
 const viewport=async(width,height)=>rpc('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
 const screenshot=async(file,full=false)=>{const size=await evaluate('({width:innerWidth,height:document.documentElement.scrollHeight})');const image=await rpc('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,...(full?{clip:{x:0,y:0,width:size.width,height:size.height,scale:1}}:{})});await writeFile(path.join(root,file),Buffer.from(image.data,'base64'));};
 await rpc('Page.enable');await viewport(1600,1100);
 await navigate(pathToFileURL(path.join(root,'docs/gallery/index.html')).href);
 const imageState=await evaluate('(async()=>{await Promise.all([...document.images].map(i=>i.decode()));return [...document.images].every(i=>i.naturalWidth>0)})()');
 if(!imageState)throw new Error('Gallery has broken images.');
 let xmlCount=0;
 for(const folder of ['examples','docs/gallery'])for(const relative of await readdir(path.join(root,folder),{recursive:true})){
  if(!relative.endsWith('.svg'))continue;
  const source=await readFile(path.join(root,folder,relative),'utf8');
  const state=await evaluate(`(()=>{const xml=new DOMParser().parseFromString(${JSON.stringify(source)},'image/svg+xml');const ids=[...xml.querySelectorAll('[id]')].map(e=>e.id);return {valid:!xml.querySelector('parsererror'),unique:ids.length===new Set(ids).size,safe:!xml.querySelector('foreignObject,marker,filter,script')}})()`);
  if(!state.valid||!state.unique||!state.safe)throw new Error(`SVG XML/layer validation failed: ${folder}/${relative}`);
  xmlCount++;
 }
 const headerSpec=FlowchartSpecSchema.parse({chart_type:'business_process',title:'Header regression',direction:'DOWN',swimlane_orientation:'vertical',swimlanes:[{id:'owner',title:'Penanggung Jawab Komersial dan Administrasi Penawaran serta Kontrak Pelanggan',role:'Siapkan dan kirim'}],nodes:[{id:'work',symbol:'process',label:'Proses',swimlane:'owner'}],edges:[]});
 const headerLayout=await layoutFlowchart(headerSpec);
 if(!headerLayout.geometry_ok)throw new Error('Long lane header geometry failed.');
 const headerSvg=renderSvg(headerSpec,headerLayout,resolveTheme('corporate'));
 const headerCheck=await evaluate(`(()=>{const xml=new DOMParser().parseFromString(${JSON.stringify(headerSvg)},'image/svg+xml');const svg=document.importNode(xml.documentElement,true);document.body.appendChild(svg);try{const lane=svg.querySelector('[id^="lane-"]');const texts=lane.querySelectorAll('text'),title=texts[0].getBBox(),role=texts[1].getBBox();const header=lane.querySelectorAll('rect')[1].getBBox(),node=svg.querySelector('[id^="node-"]').getBBox();return {text_gap_px:role.y-title.y-title.height,node_header_gap_px:node.y-header.y-header.height}}finally{svg.remove()}})()`);
 if(headerCheck.text_gap_px<4||headerCheck.node_header_gap_px<4)throw new Error('Lane title/role/header overlap detected by Chrome.');
 const svgFiles=await evaluate('[...document.querySelectorAll(".diagram-card img")].map(i=>i.src)');
 const all=await evaluate('document.querySelectorAll(".diagram-card").length');if(all!==8)throw new Error('Expected eight gallery cards.');
 await evaluate('document.querySelector("[data-filter=architecture]").click()');
 if(await evaluate('[...document.querySelectorAll(".diagram-card")].filter(c=>!c.hidden).length')!==4)throw new Error('Architecture filter failed.');
 await evaluate('document.querySelector("[data-filter=all]").click();document.querySelector("[data-orientation=landscape]").click()');
 const dimensions=await evaluate('[...document.querySelectorAll(".paper-item span")].map(s=>s.textContent)');
 if(dimensions[0]!=='297 × 210 mm'||dimensions[1]!=='420 × 297 mm')throw new Error('Orientation dimensions are incorrect.');
 await evaluate('document.querySelector("[data-orientation=portrait]").click()');
 await screenshot('docs/gallery/gallery-full.png',true);
 await evaluate('document.body.classList.add("overview")');await viewport(1600,1030);await screenshot('docs/gallery/overview.png',true);
 await evaluate('document.body.classList.remove("overview")');await viewport(390,844);
 const mobile=await evaluate('({overflow:document.documentElement.scrollWidth>innerWidth,columns:getComputedStyle(document.querySelector(".grid")).gridTemplateColumns.split(" ").length})');
 if(mobile.overflow||mobile.columns!==1)throw new Error(`Mobile layout failed: ${JSON.stringify(mobile)}`);
 await screenshot('docs/gallery/mobile.png',true);
 for(const source of svgFiles){
  const file=fileURLToPath(source),relative=path.relative(root,file);
  if(!relative.startsWith(`examples${path.sep}`)||!relative.endsWith('.svg'))throw new Error('Unexpected gallery SVG path.');
  await navigate(source);
  const size=await evaluate('({width:document.documentElement.viewBox.baseVal.width,height:document.documentElement.viewBox.baseVal.height})');
  await viewport(Math.ceil(size.width),Math.ceil(size.height));
  await screenshot(relative.replace(/\.svg$/,'.png'));
 }
 await viewport(1600,1100);await navigate(pathToFileURL(path.join(root,'examples/erd-review/crm-commercial-erd.html')).href);
 const controls=await evaluate(`(()=>{let printed=false,download=false;window.print=()=>{printed=true};HTMLAnchorElement.prototype.click=function(){download=this.href.startsWith('data:image/svg+xml;base64,')&&this.download.endsWith('.svg')};document.getElementById('diagram-print').click();document.getElementById('svg-download').click();return {printed,download,csp:!!document.querySelector('meta[http-equiv="Content-Security-Policy"]')}})()`);
 if(!controls.printed||!controls.download||!controls.csp)throw new Error('Export controls/CSP failed.');
 const pdf=await rpc('Page.printToPDF',{preferCSSPageSize:true,printBackground:true});
 // Inspect only the PDF generated by this Chrome instance. Its page dictionaries
 // are emitted uncompressed; this is not a general-purpose external PDF parser.
 const pdfText=Buffer.from(pdf.data,'base64').toString('latin1');
 const pageCount=(pdfText.match(/\/Type\s*\/Page\b/g)??[]).length;
 const box=pdfText.match(/\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)\s*\]/);
 const printCheck={page_count:pageCount,width_mm:box?Math.round(Number(box[1])*25.4/72*10)/10:0,height_mm:box?Math.round(Number(box[2])*25.4/72*10)/10:0};
 if(pageCount!==1||Math.abs(printCheck.width_mm-420)>1||Math.abs(printCheck.height_mm-297)>1)throw new Error('Expected a single A3 landscape PDF page.');
 await mkdir(path.join(root,'docs/reviews'),{recursive:true});
 let usagePrint;
 const usagePath=path.join(root,'examples/usage-review/office-revised.html');
 await access(usagePath); // Required acceptance fixture: missing output must fail CI.
 {
  await navigate(pathToFileURL(usagePath).href);
  const state=await evaluate(`(()=>{const svg=document.querySelector('#diagram svg');const ids=[...svg.querySelectorAll('[id]')].map(e=>e.id);return {revision:document.body.textContent.includes('0.2'),revised_text:[...svg.querySelectorAll('tspan')].map(t=>t.textContent).join(' ').includes('catat waktu'),unique:ids.length===new Set(ids).size}})()`);
  if(!state.revision||!state.revised_text||!state.unique)throw new Error('Revised office diagram content/layers failed.');
  const printed=await rpc('Page.printToPDF',{preferCSSPageSize:true,printBackground:true});
  const text=Buffer.from(printed.data,'base64').toString('latin1');
  const pages=(text.match(/\/Type\s*\/Page\b/g)??[]).length;
  const media=text.match(/\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)\s*\]/);
  usagePrint={page_count:pages,width_mm:media?Math.round(Number(media[1])*25.4/72):0,height_mm:media?Math.round(Number(media[2])*25.4/72):0,...state};
  if(pages!==1||Math.abs(usagePrint.width_mm-297)>1||Math.abs(usagePrint.height_mm-420)>1)throw new Error('Office diagram should print on one A3 portrait page.');
  await navigate(pathToFileURL(path.join(root,'examples/usage-review/office-revised.svg')).href);
  const size=await evaluate('({width:document.documentElement.viewBox.baseVal.width,height:document.documentElement.viewBox.baseVal.height})');
  await viewport(Math.ceil(size.width),Math.ceil(size.height));await screenshot('examples/usage-review/office-revised.png');
 }
 const report={checked_at:new Date().toISOString(),browser:'Headless Chrome',cards:all,long_lane_header:headerCheck,images_loaded:true,architecture_filter_count:4,orientation_dimensions:dimensions,mobile,usage_workflow_print:usagePrint,print_pdf_generated:true,print_verification:printCheck,export_controls:controls,diagram_pngs:svgFiles.length,svg_xml_validated:xmlCount,unique_layer_ids:true,no_forbidden_svg_elements:true};
 await writeFile(path.join(root,'docs/reviews/gallery-verification.json'),JSON.stringify(report,null,2)+'\n');
 process.stdout.write('Gallery images, filters, orientation switch, mobile layout and print generation: PASS\n');
 await rpc('Browser.close').catch(()=>{});
}finally{
 if(ws)ws.close();child.kill();
 if(path.dirname(path.resolve(profile))!==path.resolve(tmpdir())||!path.basename(profile).startsWith('iso-gallery-browser-'))throw new Error('Refusing browser cleanup outside the owned directory.');
 await rm(profile,{recursive:true,force:true,maxRetries:10,retryDelay:100});
}
