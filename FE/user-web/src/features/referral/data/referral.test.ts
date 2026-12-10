import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createPreviewRuntime } from "@/mocks/create-preview-runtime";
import { createReferralSource } from "./referral-source";
import { writeReferralLink } from "./referral-clipboard";
import { referralUrl } from "../model/referral";
import { referralEntry } from "../model/referral-navigation";
// 기능 : 조회 지연만 가상 시계로 완료하고 오류를 즉시 수신한다.
async function finish<T>(promise: Promise<T>) { const outcome = promise.then(value => ({ value }), error => ({ error })); await vi.runAllTimersAsync(); const result = await outcome; if ('error' in result) throw result.error; return result.value; }
// 기능 : 사용자/작업공간 차수를 실제 runtime에서 읽어 독립 조회 신호를 만든다.
function setup() { const runtime = createPreviewRuntime(); runtime.setSession('preview-a'); const source = createReferralSource(runtime);
 // 기능 : 현재 대상 ID와 조회 차수를 읽는다.
 function scope() { const state = runtime.getSnapshot(); return { actorId: state.session!.id, workspaceId: state.workspaceId!, revision: state.revision }; }
 // 기능 : 독립 신호로 현재 추천을 조회한다.
 function read() { return source.read(scope(), new AbortController().signal); } return { runtime, source, scope, read }; }
beforeEach(()=>vi.useFakeTimers()); afterEach(()=>vi.useRealTimers());
// 기능 : 취소한 조회는 차수별 일회 실패를 소비하지 않고 반환 메타데이터도 다음 원본을 바꾸지 않는다.
it('preserves one-time failure after aborted read and isolates returned metadata', async()=>{
 const s=setup(); s.runtime.setScenario('read-error'); const controller=new AbortController();
 const cancelled=s.source.read(s.scope(),controller.signal).catch(error=>error); controller.abort();
 expect(await cancelled).toMatchObject({name:'AbortError'});
 await expect(finish(s.read())).rejects.toMatchObject({kind:'read'});
 const value=await finish(s.read()), code=value!.code; expect(code).toMatch(/^[a-f0-9]{32}$/); expect(code).not.toContain(s.scope().actorId); expect(code).not.toContain(s.scope().workspaceId); value!.code='changed'; value!.invitesSent=99;
 expect(await finish(s.read())).toMatchObject({code,invitesSent:0});
});
it('keeps stable distinct actor/workspace records and counts without mutating runtime',async()=>{
 const s=setup(), before=s.runtime.getSnapshot(), first=await finish(s.read());expect(await finish(s.read())).toEqual(first);expect(await finish(createReferralSource(s.runtime).read(s.scope(), new AbortController().signal))).toEqual(first);expect(s.runtime.getSnapshot()).toBe(before);expect(first).toMatchObject({invitesSent:0,successfulReferrals:0,freeMonths:0});
 s.runtime.setWorkspace(before.session!.workspaces[1]!.id);const other=await finish(s.read());expect(other!.id).not.toBe(first!.id);s.runtime.setSession('preview-b');expect((await finish(s.read()))!.code).not.toBe(first!.code);
 s.runtime.setSession('preview-a');expect(await finish(s.read())).toEqual(first);s.runtime.reset();s.runtime.setSession('preview-a');expect(await finish(s.read())).toEqual(first);
});
it('distinguishes missing, failed, denied and restricted invitation results',async()=>{
 const s=setup();s.runtime.setScenario('read-error');await expect(finish(s.read())).rejects.toThrow('Retry the same account');expect(await finish(s.read())).toMatchObject({invitesSent:0});s.runtime.setScenario('empty');expect(await finish(s.read())).toBeNull();s.runtime.setScenario('denied');await expect(s.read()).rejects.toMatchObject({kind:'denied'});
 const session=s.runtime.getSnapshot().session!;s.runtime.openSession({...session,role:'member',memberships:{'studio-a':{role:'member',invitation:{teamRowId:'invited',role:'Collaborator',projectIds:[],allProjects:false}}}});await expect(s.read()).rejects.toMatchObject({kind:'denied'});
});
it.each(['actor','workspace','scenario','abort'])('discards stale %s lookup without returning a previous record',async change=>{
 const s=setup();s.runtime.setScenario('slow');const controller=new AbortController(), pending=s.source.read(s.scope(),controller.signal);const result=pending.catch(error=>error);if(change==='actor')s.runtime.setSession('preview-b');if(change==='workspace')s.runtime.setWorkspace(s.runtime.getSnapshot().session!.workspaces[1]!.id);if(change==='scenario')s.runtime.setScenario('normal');if(change==='abort')controller.abort();await vi.runAllTimersAsync();expect(await result).toMatchObject({name:'AbortError'});
});
it('writes the exact displayed local URL only after explicit invocation and awaits completion',async()=>{
 const s=setup(), data=await finish(s.read()), url=referralUrl(data!.code,'http://localhost:5173');let resolve!:()=>void;const writer={writeText:vi.fn(()=>new Promise<void>(done=>{resolve=done;})),readText:vi.fn()};let done=false;const promise=writeReferralLink(url,writer).then(()=>{done=true;});expect(writer.writeText).toHaveBeenCalledExactlyOnceWith(url);expect(done).toBe(false);resolve();await promise;expect(done).toBe(true);expect(writer.readText).not.toHaveBeenCalled();expect(await finish(s.read())).toEqual(data);
});
it.each([['NotAllowedError','denied'],['SecurityError','denied'],['UnknownError','failed']])('separates %s copy failure',async(name,kind)=>{await expect(writeReferralLink('local',{writeText:()=>Promise.reject(new DOMException('failure',name))})).rejects.toMatchObject({kind});});
it('does not fake success for missing clipboard API or synchronous errors',async()=>{await expect(writeReferralLink('local',{} as Clipboard)).rejects.toMatchObject({kind:'unsupported'});await expect(writeReferralLink('local',{writeText(){throw new Error('failure');}})).rejects.toMatchObject({kind:'failed'});});
it('rejects foreign, circular and external return contexts while retaining local query/hash/state',()=>{const s=setup(), state=s.runtime.getSnapshot(), entry={actorId:state.session!.id,workspaceId:state.workspaceId!,pathname:'/app',search:'?keep=1',hash:'#place',state:{keep:true}};expect(referralEntry(entry,state)).toEqual(entry);for(const patch of [{actorId:'preview-b'},{workspaceId:'other'},{pathname:'/app/referral'},{pathname:'https://outside.test'},{pathname:'//outside.test'},{search:'bad'},{hash:'bad'}])expect(referralEntry({...entry,...patch},state)).toBeNull();});

// 기능 : 동명 표시명은 추천 식별에 쓰지 않으며 긴 가상 코드는 URL 문자열로 안전하게 인코딩한다.
it('does not merge identical display names or interpret URL code content',async()=>{
 const s=setup(), first=await finish(s.read()), original=s.runtime.getSnapshot().session!;s.runtime.openSession({...original,id:'preview-user-999'});expect((await finish(s.read()))!.id).not.toBe(first!.id);const code='mock-'+ 'a'.repeat(160)+'<script>/#?';const url=new URL(referralUrl(code,'http://localhost:5173'));expect(decodeURIComponent(url.pathname.slice('/referral/'.length))).toBe(code);expect(url.search).toBe('');expect(url.hash).toBe('');
});

// 기능 : 끝 슬래시/대소문자만 다른 자기 참조 복귀 주소도 반복 닫기 대상으로 허용하지 않는다.
it.each(['/app/referral/','/app/pending/referral/','/APP/REFERRAL'])('review: rejects circular return alias %s',pathname=>{
 const s=setup(),state=s.runtime.getSnapshot();expect(referralEntry({actorId:state.session!.id,workspaceId:state.workspaceId,pathname,search:'?keep=1',hash:'#ref',state:null},state)).toBeNull();
});
// 기능 : 브라우저 객체 getter의 거부도 쓰기 Promise의 거부와 같은 오류 계약으로 분류한다.
it.each(['NotAllowedError','SecurityError'])('review: classifies clipboard getter %s',async name=>{
 const descriptor=Object.getOwnPropertyDescriptor(navigator,'clipboard');Object.defineProperty(navigator,'clipboard',{configurable:true,get(){throw new DOMException('Denied',name);}});
 try{await expect(writeReferralLink('http://localhost/referral/mock-test')).rejects.toMatchObject({kind:'denied'});}finally{if(descriptor)Object.defineProperty(navigator,'clipboard',descriptor);else Reflect.deleteProperty(navigator,'clipboard');}
});
