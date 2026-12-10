import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createPreviewRuntime } from "@/mocks/create-preview-runtime";
import { createSubscriptionStore } from "./create-subscription-store";
import { subscriptionPeriod, subscriptionQuote } from "../model/subscription";
// 기능 : 오류를 즉시 수신한 뒤 메모리 지연을 진행한다.
async function finish<T>(promise: Promise<T>) { const handled = promise.then(value => ({ value }), error => ({ error })); await vi.runAllTimersAsync(); const result = await handled; if ("error" in result) throw result.error; return result.value; }
// 기능 : 테스트마다 새 가상 소유자와 제품 구독 저장소를 만든다.
function setup(now?: () => string) { const runtime = createPreviewRuntime(); runtime.setSession("preview-a"); const store = createSubscriptionStore(runtime, now), stop = store.connect(); return { runtime, store, stop, scope: () => { const value = runtime.getSnapshot(); return { actorId: value.session!.id, workspaceId: value.workspaceId!, revision: value.revision }; } }; }
// 기능 : 각 작업에 독립된 취소 신호를 제공한다.
function signal() { return new AbortController().signal; }
beforeEach(() => vi.useFakeTimers()); afterEach(() => vi.useRealTimers());
// 기능 : 원본 주기 합계와 UTC 월말·윤일의 명시적 목 계산을 검증한다.
it("separates monthly equivalents and actual totals, with clamped UTC periods", () => {
 expect(subscriptionQuote("yearly")).toMatchObject({ totalMinor:25200, monthlyMinor:2100, currency:"USD" }); expect(subscriptionQuote("monthly")).toMatchObject({totalMinor:2500,monthlyMinor:2500});
 expect(subscriptionPeriod("2024-01-31T23:59:59Z", "monthly")).toEqual({periodStart:"2024-01-31",periodEnd:"2024-02-29"});
 expect(subscriptionPeriod("2024-02-29T23:30:00-02:00", "yearly")).toEqual({periodStart:"2024-03-01",periodEnd:"2025-03-01"});
 expect(subscriptionPeriod("2024-02-29T12:00:00Z", "yearly").periodEnd).toBe("2025-02-28"); expect(() => subscriptionPeriod("wrong", "monthly")).toThrow("clock");
});
// 기능 : 가상 입력 오류는 요청이나 저장 레코드로 승격되지 않는다.
it("rejects missing, invalid and expired virtual inputs before creating a request", async () => { const s=setup(); try { for(const fixture of ["", "virtual-invalid", "virtual-expired"] as const) expect(() => s.store.begin(s.scope(),"monthly",fixture)).toThrow(); expect(await finish(s.store.read(s.scope(),signal()))).toEqual({subscription:null,receipts:[],cancellation:null,feedback:null}); }finally{s.stop();} });
// 기능 : 동일 요청을 동시에 확정해도 하나의 구독·영수증만 생성하고 반환값 변조를 차단한다.
it.each(["monthly", "yearly"] as const)("saves and reloads one %s subscription and receipt without retaining card input", async cycle => {
 const s=setup(); try { const before=s.runtime.getSnapshot(), intent=s.store.begin(s.scope(),cycle,"virtual-valid"); const id=intent.id; intent.totalMinor=1;
 await expect(finish(s.store.commit(s.scope(),id,signal()))).rejects.toThrow("Complete verification first."); await finish(s.store.verify(s.scope(),id,signal()));
 const [one,two]=await finish(Promise.all([s.store.commit(s.scope(),id,signal()),s.store.commit(s.scope(),id,signal())])); expect(one).toEqual(two); expect(one.totalMinor).toBe(cycle==="yearly"?25200:2500);
 const read=await finish(s.store.read(s.scope(),signal())); expect(read.subscription?.id).toBe(one.id); expect(read.receipts).toHaveLength(1); expect(read.receipts[0]).toMatchObject({requestId:id,subscriptionId:one.id,totalMinor:one.totalMinor,status:"mock-recorded"});
 expect(JSON.stringify(read)).not.toMatch(/virtual-valid|CVC|cardNumber|token/); expect(s.runtime.getSnapshot()).toBe(before);
 read.receipts[0]!.totalMinor=999; expect((await finish(s.store.read(s.scope(),signal()))).receipts[0]!.totalMinor).toBe(one.totalMinor);
 expect(()=>s.store.begin(s.scope(),cycle,"virtual-valid")).toThrow("already");
 }finally{s.stop();}
});
// 기능 : 확인 실패·저장 실패·저장 후 재조회 실패가 서로 다른 단계이며 재시도 ID를 보존한다.
it.each(["verification-error","save-error","after-save-read-error"] as const)("retries %s without duplicate subscriptions or receipts",async scenario=>{
 const s=setup();try{s.store.setScenario(scenario); const i=s.store.begin(s.scope(),"monthly","virtual-valid");
 if(scenario==="verification-error")await expect(finish(s.store.verify(s.scope(),i.id,signal()))).rejects.toThrow("Verification failed");
 await finish(s.store.verify(s.scope(),i.id,signal())); if(scenario==="save-error")await expect(finish(s.store.commit(s.scope(),i.id,signal()))).rejects.toThrow("Unable to save");
 const done=await finish(s.store.commit(s.scope(),i.id,signal())); if(scenario==="after-save-read-error")await expect(finish(s.store.read(s.scope(),signal()))).rejects.toThrow("was saved");
 s.store.cancel(s.scope(),i.id); expect(await finish(s.store.commit(s.scope(),i.id,signal()))).toEqual(done); const read=await finish(s.store.read(s.scope(),signal()));expect(read.receipts).toHaveLength(1);expect(read.subscription?.requestId).toBe(i.id);
 }finally{s.stop();}
});
// 기능 : 저장 전 취소와 의도적인 새 요청을 구분하고 경쟁하는 두 요청을 중복 구독으로 만들지 않는다.
it("cancels before commit, permits a new intent and rejects a competing completed request",async()=>{
 const s=setup();try{const first=s.store.begin(s.scope(),"monthly","virtual-valid");await finish(s.store.verify(s.scope(),first.id,signal()));s.store.cancel(s.scope(),first.id);await expect(finish(s.store.commit(s.scope(),first.id,signal()))).rejects.toThrow("no longer");
 const a=s.store.begin(s.scope(),"yearly","virtual-valid"), b=s.store.begin(s.scope(),"monthly","virtual-valid");expect(a.id).not.toBe(first.id);await finish(Promise.all([s.store.verify(s.scope(),a.id,signal()),s.store.verify(s.scope(),b.id,signal())]));
 await finish(s.store.commit(s.scope(),a.id,signal()));await expect(finish(s.store.commit(s.scope(),b.id,signal()))).rejects.toThrow("Another request");expect((await finish(s.store.read(s.scope(),signal()))).receipts).toHaveLength(1);
 }finally{s.stop();}
});
// 기능 : 작업공간·사용자·권한·취소·시나리오 전환 후 늦은 저장을 거부한다.
it.each(["abort","user","workspace","access","scenario","logout"])("rejects late commit after %s",async action=>{
 const s=setup();try{s.store.setScenario("slow");const scope=s.scope(), i=s.store.begin(scope,"monthly","virtual-valid");await finish(s.store.verify(scope,i.id,signal()));const c=new AbortController(), pending=s.store.commit(scope,i.id,c.signal);
 if(action==="abort")c.abort();else if(action==="user")s.runtime.setSession("preview-b");else if(action==="workspace")s.runtime.setWorkspace("studio-a-two");else if(action==="access")s.runtime.setScenario("denied");else if(action==="scenario")s.store.setScenario("normal");else s.runtime.setSession(null);
 await expect(finish(pending)).rejects.toThrow();s.runtime.setSession("preview-a");expect((await finish(s.store.read(s.scope(),signal()))).subscription).toBeNull();
 }finally{s.stop();}
});
// 기능 : workspace별 저장과 member 읽기/owner 쓰기, 로그아웃 보존·Reset 초기화를 검증한다.
it("preserves workspace ownership across sessions and resets only on Reset",async()=>{
 const s=setup();try{const i=s.store.begin(s.scope(),"monthly","virtual-valid");await finish(s.store.verify(s.scope(),i.id,signal()));const saved=await finish(s.store.commit(s.scope(),i.id,signal()));
 const original=s.runtime.getSnapshot().session!;s.runtime.openSession({...original,role:"member"});expect((await finish(s.store.read(s.scope(),signal()))).subscription?.id).toBe(saved.id);expect(()=>s.store.begin(s.scope(),"monthly","virtual-valid")).toThrow("cannot");
 s.runtime.openSession({...original,memberships:{"studio-a":{role:"member",invitation:{teamRowId:"local-invite",role:"Collaborator",projectIds:[],allProjects:false}}}});await expect(finish(s.store.read(s.scope(),signal()))).rejects.toThrow("cannot");
 s.runtime.setSession("preview-a");s.runtime.setWorkspace("studio-a-two");expect((await finish(s.store.read(s.scope(),signal()))).subscription).toBeNull();s.runtime.setSession(null);s.runtime.setSession("preview-a");expect((await finish(s.store.read(s.scope(),signal()))).subscription?.id).toBe(saved.id);
 s.runtime.reset();s.runtime.setSession("preview-a");expect((await finish(s.store.read(s.scope(),signal()))).receipts).toHaveLength(0);
 }finally{s.stop();}
});
