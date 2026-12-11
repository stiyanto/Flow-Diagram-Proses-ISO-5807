import { readFile } from 'node:fs/promises';
import path from 'node:path';
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));

/** Wait for both a valid Chrome port file and a usable page target. */
export async function waitForChromeEndpoint(profile,child,{timeoutMs=45000,intervalMs=100,stderr=()=>'',spawnError=()=>undefined}={}){
 const start=Date.now();let lastState='port file not available';
 while(Date.now()-start<timeoutMs){
  const error=spawnError();
  if(error)throw new Error(`Chrome could not start: ${error.message}`);
  if(child.exitCode!==null&&child.exitCode!==0||child.signalCode)throw new Error(`Chrome exited before readiness (code=${child.exitCode}, signal=${child.signalCode}). ${stderr()}`);
  let port;
  try{
   const raw=await readFile(path.join(profile,'DevToolsActivePort'),'utf8');
   const candidate=Number(raw.split('\n')[0]);
   if(Number.isInteger(candidate)&&candidate>0&&candidate<65536)port=candidate;
   else lastState='port file incomplete or invalid';
  }catch(error){if(error.code!=='ENOENT'&&error.code!=='EBUSY')throw new Error(`Cannot read Chrome readiness file: ${error.message}`);}
  if(port){
   try{
    const response=await fetch(`http://127.0.0.1:${port}/json/list`,{signal:AbortSignal.timeout(Math.max(1,Math.min(1000,timeoutMs-(Date.now()-start))))});
    if(!response.ok)throw new Error(`HTTP ${response.status}`);
    const targets=await response.json();
    const page=Array.isArray(targets)?targets.find(p=>p.type==='page'&&typeof p.webSocketDebuggerUrl==='string'):undefined;
    if(page)return {port,webSocketDebuggerUrl:page.webSocketDebuggerUrl,startupMs:Date.now()-start};
    lastState='debugging server has no page target yet';
   }catch(error){lastState=`debugging server not ready: ${error.message}`;}
  }
  await sleep(Math.min(intervalMs,Math.max(1,timeoutMs-(Date.now()-start))));
 }
 throw new Error(`Chrome startup timed out after ${timeoutMs}ms (${lastState}; exit=${child.exitCode}, signal=${child.signalCode}). ${stderr()}`);
}
