import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { readFile } from 'node:fs/promises';
import { waitForChromeEndpoint } from '../scripts/chrome-startup.mjs';
vi.mock('node:fs/promises',()=>({readFile:vi.fn()}));
const page={type:'page',webSocketDebuggerUrl:'ws://127.0.0.1:9222/devtools/page/test'};
const child={exitCode:null,signalCode:null};
let fetchMock:ReturnType<typeof vi.fn>;
beforeEach(()=>{
 vi.useFakeTimers();vi.setSystemTime(0);vi.mocked(readFile).mockReset();
 fetchMock=vi.fn().mockResolvedValue({ok:true,json:async()=>[page]});vi.stubGlobal('fetch',fetchMock);
});
afterEach(()=>{vi.useRealTimers();vi.unstubAllGlobals();});
it('allows a cold Chrome startup that exceeds the former ten-second limit',async()=>{
 vi.mocked(readFile).mockImplementation(async()=>{if(Date.now()<12000)throw Object.assign(new Error('Not ready'),{code:'ENOENT'});return '9222\n/devtools/browser/test';});
 const outcome=waitForChromeEndpoint('profile',child).then(value=>({value}),error=>({error}));
 await vi.advanceTimersByTimeAsync(12500);
 expect(await outcome).toMatchObject({value:{port:9222,webSocketDebuggerUrl:page.webSocketDebuggerUrl,startupMs:12000}});
});
it('waits through a partial port file and an empty page list',async()=>{
 vi.mocked(readFile).mockResolvedValueOnce('').mockResolvedValue('9222\n/browser');
 fetchMock.mockResolvedValueOnce({ok:true,json:async()=>[]});
 const result=waitForChromeEndpoint('profile',child);
 await vi.advanceTimersByTimeAsync(300);
 expect(await result).toMatchObject({port:9222});expect(fetchMock).toHaveBeenCalledTimes(2);
});
it('retries a refused debugging connection before accepting the page',async()=>{
 vi.mocked(readFile).mockResolvedValue('9222\n/browser');fetchMock.mockRejectedValueOnce(new Error('Connection refused'));
 const result=waitForChromeEndpoint('profile',child);await vi.advanceTimersByTimeAsync(200);
 expect(await result).toMatchObject({port:9222});
});
it('waits through a busy readiness file',async()=>{
 vi.mocked(readFile).mockRejectedValueOnce(Object.assign(new Error('Busy'),{code:'EBUSY'})).mockResolvedValue('9222\n/browser');
 const result=waitForChromeEndpoint('profile',child);
 await vi.advanceTimersByTimeAsync(200);
 expect(await result).toMatchObject({port:9222});
});
it('fails within its deadline and includes process diagnostics',async()=>{
 vi.mocked(readFile).mockRejectedValue(Object.assign(new Error('Not ready'),{code:'ENOENT'}));
 const result=waitForChromeEndpoint('profile',child,{timeoutMs:500,stderr:()=> 'startup diagnostic'}).catch(error=>error);
 await vi.advanceTimersByTimeAsync(600);
 expect((await result).message).toMatch(/timed out after 500ms.*startup diagnostic/);
});
it.each([{exitCode:7,signalCode:null},{exitCode:null,signalCode:'SIGTERM'}])('fails immediately when Chrome exits: %j',async(processState)=>{
 await expect(waitForChromeEndpoint('profile',processState,{stderr:()=> 'failed initialization'})).rejects.toThrow(/exited before readiness.*failed initialization/);
 expect(readFile).not.toHaveBeenCalled();
});
it('reports spawn and filesystem errors instead of masking them as timeouts',async()=>{
 await expect(waitForChromeEndpoint('profile',child,{spawnError:()=>new Error('EACCES')})).rejects.toThrow('Chrome could not start: EACCES');
 vi.mocked(readFile).mockRejectedValue(Object.assign(new Error('Access denied'),{code:'EACCES'}));
 await expect(waitForChromeEndpoint('profile',child)).rejects.toThrow('Cannot read Chrome readiness file: Access denied');
});
