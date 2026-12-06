import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createPreviewRuntime } from "@/mocks/create-preview-runtime";
import { createSubscriptionStore } from "./create-subscription-store";
import type { BillingCycle } from "../model/subscription";
import type { CancellationReason } from "../model/cancellation";
// 기능 : 목 지연만 진행하고 거절된 비동기 결과를 즉시 수신한다.
async function finish<T>(promise: Promise<T>) { const handled = promise.then(value => ({ value }), error => ({ error })); await vi.runAllTimersAsync(); const result = await handled; if ("error" in result) throw result.error; return result.value; }
// 기능 : 모든 검증 구독을 G79 실제 목 생성·확인·저장 경로로 만든다.
async function setup(cycle: BillingCycle = "monthly", time = "2024-01-31T23:59:59Z") {
  const runtime = createPreviewRuntime(); runtime.setSession("preview-a"); let clock = time;
  const store = createSubscriptionStore(runtime, () => clock), stop = store.connect();
  // 기능 : 변경된 사용자/작업공간의 현재 접근 차수를 조회한다.
  function scope() { const s = runtime.getSnapshot(); return { actorId: s.session!.id, workspaceId: s.workspaceId!, revision: s.revision }; }
  const intent = store.begin(scope(), cycle, "virtual-valid"); await finish(store.verify(scope(), intent.id, signal())); await finish(store.commit(scope(), intent.id, signal()));
  const before = await finish(store.read(scope(), signal()));
  return { runtime, store, scope, stop, before, changeClock: (value: string) => { clock = value; } };
}
// 기능 : 각 명령에 별도 취소 신호를 만든다.
function signal() { return new AbortController().signal; }
beforeEach(() => vi.useFakeTimers()); afterEach(() => vi.useRealTimers());
// 기능 : 요청일을 바꾸어도 기존 월말/윤년 기간 끝과 구독·영수증은 보존된다.
it.each(["monthly", "yearly"] as const)("schedules %s once using the persisted period, not the cancellation date", async cycle => {
 const s = await setup(cycle, cycle === "yearly" ? "2024-02-29T12:00:00Z" : undefined); try {
  const original = s.before.subscription!, runtime = s.runtime.getSnapshot(); s.changeClock("2024-02-29T23:59:59-05:00");
  const i = s.store.beginCancellation(s.scope(), original.id, "inactive-business"); const id = i.id; i.reason = "no-work"; i.subscription.periodEnd = "2099-01-01";
  const [a,b] = await finish(Promise.all([s.store.commitCancellation(s.scope(),id,signal()),s.store.commitCancellation(s.scope(),id,signal())]));
  expect(a).toEqual(b); expect(a).toMatchObject({requestId:id,subscriptionId:original.id,reason:"inactive-business",endsAt:original.periodEnd,requestedAt:"2024-03-01T04:59:59.000Z",status:"mock-scheduled",subscriptionSnapshot:original});
  expect(a.endsAt).toBe(cycle === "yearly" ? "2025-02-28" : "2024-02-29");
  s.store.abandonCancellationRequest(s.scope(),id); expect(await finish(s.store.commitCancellation(s.scope(),id,signal()))).toEqual(a);
  const read=await finish(s.store.read(s.scope(),signal()));expect(read.subscription).toEqual(original);expect(read.receipts).toEqual(s.before.receipts);expect(read.feedback).toBeNull();expect(s.runtime.getSnapshot()).toBe(runtime);
  read.cancellation!.subscriptionSnapshot.totalMinor=1;expect((await finish(s.store.read(s.scope(),signal()))).cancellation?.subscriptionSnapshot).toEqual(original);
  expect(()=>s.store.beginCancellation(s.scope(),original.id,"no-work")).toThrow("already scheduled");
 }finally{s.stop();}
});
// 기능 : 잘못된 대상·사유와 저장 전 취소는 구독이나 예약을 변경하지 않는다.
it("rejects missing IDs and unknown reasons, and separates cancellation from a new intent",async()=>{
 const s=await setup();try{
  expect(()=>s.store.beginCancellation(s.scope(),"other","no-work")).toThrow("unavailable");expect(()=>s.store.beginCancellation(s.scope(),s.before.subscription!.id,"" as CancellationReason)).toThrow("reason");
  const first=s.store.beginCancellation(s.scope(),s.before.subscription!.id,"no-work");s.store.abandonCancellationRequest(s.scope(),first.id);await expect(finish(s.store.commitCancellation(s.scope(),first.id,signal()))).rejects.toThrow("no longer");
  expect(await finish(s.store.read(s.scope(),signal()))).toEqual(s.before);
  const a=s.store.beginCancellation(s.scope(),s.before.subscription!.id,"too-expensive"),b=s.store.beginCancellation(s.scope(),s.before.subscription!.id,"forgot-trial");expect(a.id).not.toBe(first.id);
  await finish(s.store.commitCancellation(s.scope(),a.id,signal()));await expect(finish(s.store.commitCancellation(s.scope(),b.id,signal()))).rejects.toThrow("already scheduled");
 }finally{s.stop();}
});
// 기능 : 예약 실패/확정 후 조회 실패 재시도가 최초 요청·사유·종료일을 유지한다.
it.each(["cancel-error","cancel-read-error"] as const)("retries %s with stable cancellation identity",async scenario=>{
 const s=await setup();try{s.store.setScenario(scenario);const i=s.store.beginCancellation(s.scope(),s.before.subscription!.id,"hard-to-use");
  if(scenario==="cancel-error") {await expect(finish(s.store.commitCancellation(s.scope(),i.id,signal()))).rejects.toThrow("Unable");expect((await finish(s.store.read(s.scope(),signal()))).cancellation).toBeNull();}
  const saved=await finish(s.store.commitCancellation(s.scope(),i.id,signal()));if(scenario==="cancel-read-error")await expect(finish(s.store.read(s.scope(),signal()))).rejects.toThrow("was saved");
  expect((await finish(s.store.read(s.scope(),signal()))).cancellation).toEqual(saved);expect(saved.requestId).toBe(i.id);expect((await finish(s.store.read(s.scope(),signal()))).receipts).toEqual(s.before.receipts);
 }finally{s.stop();}
});
// 기능 : 늦은 예약 완료는 취소·사용자·작업공간·권한·시나리오 변경 후 저장할 수 없다.
it.each(["abort","user","workspace","denied","scenario","logout","member"])("rejects late cancellation after %s",async change=>{
 const s=await setup();try{s.store.setScenario("slow");const scope=s.scope(),i=s.store.beginCancellation(scope,s.before.subscription!.id,"missing-features"),controller=new AbortController();const pending=s.store.commitCancellation(scope,i.id,controller.signal);
 if(change==="abort")controller.abort();else if(change==="user")s.runtime.setSession("preview-b");else if(change==="workspace")s.runtime.setWorkspace("studio-a-two");else if(change==="denied")s.runtime.setScenario("denied");else if(change==="scenario")s.store.setScenario("normal");else if(change==="member")s.runtime.openSession({...s.runtime.getSnapshot().session!,role:"member"});else s.runtime.setSession(null);
 await expect(finish(pending)).rejects.toThrow();s.runtime.setSession("preview-a");s.runtime.setScenario("normal");s.store.setScenario("normal");expect(await finish(s.store.read(s.scope(),signal()))).toEqual(s.before);
 }finally{s.stop();}
});
// 기능 : 설문 필수/길이 오류·취소·중복 저장은 이미 예약된 해지에 영향을 주지 않는다.
it("keeps scheduled cancellation independent of feedback validation, cancellation and duplicates",async()=>{
 const s=await setup();try{const c=s.store.beginCancellation(s.scope(),s.before.subscription!.id,"inactive-business"),saved=await finish(s.store.commitCancellation(s.scope(),c.id,signal()));
 for(const answer of ["","   \n ","가".repeat(2001)])expect(()=>s.store.beginFeedback(s.scope(),saved.id,answer)).toThrow();expect(()=>s.store.beginFeedback(s.scope(),"other","No")).toThrow("unavailable");
 const abandoned=s.store.beginFeedback(s.scope(),saved.id,"old");s.store.abandonCancellationRequest(s.scope(),abandoned.id);await expect(finish(s.store.commitFeedback(s.scope(),abandoned.id,signal()))).rejects.toThrow();
 const i=s.store.beginFeedback(s.scope(),saved.id,'  한글\n"No" <script>  '),another=s.store.beginFeedback(s.scope(),saved.id,"another");i.answer="changed";
 const [a,b]=await finish(Promise.all([s.store.commitFeedback(s.scope(),i.id,signal()),s.store.commitFeedback(s.scope(),i.id,signal())]));expect(a).toEqual(b);expect(a.answer).toBe('한글\n"No" <script>');expect(a.cancellationId).toBe(saved.id);expect(a.requestId).toBe(i.id);
 await expect(finish(s.store.commitFeedback(s.scope(),another.id,signal()))).rejects.toThrow("already saved");const read=await finish(s.store.read(s.scope(),signal()));expect(read.cancellation).toEqual(saved);expect(read.subscription).toEqual(s.before.subscription);expect(read.receipts).toEqual(s.before.receipts);
 }finally{s.stop();}
});
// 기능 : 응답 실패와 저장 후 조회 실패는 같은 응답 요청으로 재시도하고 예약을 보존한다.
it.each(["feedback-error","feedback-read-error"] as const)("isolates %s from cancellation",async scenario=>{
 const s=await setup();try{const c=s.store.beginCancellation(s.scope(),s.before.subscription!.id,"inactive-business"),saved=await finish(s.store.commitCancellation(s.scope(),c.id,signal()));s.store.setScenario(scenario);
 const i=s.store.beginFeedback(s.scope(),saved.id,"No");if(scenario==="feedback-error")await expect(finish(s.store.commitFeedback(s.scope(),i.id,signal()))).rejects.toThrow("Unable");const response=await finish(s.store.commitFeedback(s.scope(),i.id,signal()));if(scenario==="feedback-read-error")await expect(finish(s.store.read(s.scope(),signal()))).rejects.toThrow("was saved");
 s.store.abandonCancellationRequest(s.scope(),i.id);expect(await finish(s.store.commitFeedback(s.scope(),i.id,signal()))).toEqual(response);const read=await finish(s.store.read(s.scope(),signal()));expect(read.feedback?.requestId).toBe(i.id);expect(read.cancellation).toEqual(saved);
 }finally{s.stop();}
});
// 기능 : 조회/멤버/타인·초대 접근과 로그아웃/Reset 수명을 구분한다.
it("isolates workspace reads and owner writes while preserving records through logout",async()=>{
 const s=await setup();try{const original=s.runtime.getSnapshot().session!,id=s.before.subscription!.id;
 s.runtime.openSession({...original,role:"member"});expect((await finish(s.store.read(s.scope(),signal()))).subscription?.id).toBe(id);expect(()=>s.store.beginCancellation(s.scope(),id,"no-work")).toThrow("cannot");
 s.runtime.openSession({...original,memberships:{"studio-a":{role:"member",invitation:{teamRowId:"local",role:"Collaborator",projectIds:[],allProjects:false}}}});await expect(finish(s.store.read(s.scope(),signal()))).rejects.toThrow("cannot");
 s.runtime.setSession("preview-a");const i=s.store.beginCancellation(s.scope(),id,"no-work");const saved=await finish(s.store.commitCancellation(s.scope(),i.id,signal()));s.runtime.setWorkspace("studio-a-two");expect((await finish(s.store.read(s.scope(),signal()))).cancellation).toBeNull();expect(()=>s.store.beginFeedback(s.scope(),saved.id,"No")).toThrow("unavailable");
 s.runtime.setSession(null);s.runtime.setSession("preview-a");expect((await finish(s.store.read(s.scope(),signal()))).cancellation).toEqual(saved);s.runtime.reset();s.runtime.setSession("preview-a");expect((await finish(s.store.read(s.scope(),signal()))).cancellation).toBeNull();
 }finally{s.stop();}
});
// 기능 : 응답 처리 중 취소·권한 변경은 응답만 차단하고 이전 예약·구독·영수증을 유지한다.
it.each(['abort','workspace','member','scenario'])('rejects late feedback after %s without undoing cancellation',async change=>{
 const s=await setup();try{const i=s.store.beginCancellation(s.scope(),s.before.subscription!.id,'inactive-business'),saved=await finish(s.store.commitCancellation(s.scope(),i.id,signal()));s.store.setScenario('slow');const scope=s.scope(),f=s.store.beginFeedback(scope,saved.id,'answer'),c=new AbortController(),pending=s.store.commitFeedback(scope,f.id,c.signal);
 if(change==='abort')c.abort();else if(change==='workspace')s.runtime.setWorkspace('studio-a-two');else if(change==='member')s.runtime.openSession({...s.runtime.getSnapshot().session!,role:'member'});else s.store.setScenario('normal');await expect(finish(pending)).rejects.toThrow();s.runtime.setSession('preview-a');s.store.setScenario('normal');const read=await finish(s.store.read(s.scope(),signal()));expect(read.cancellation).toEqual(saved);expect(read.feedback).toBeNull();expect(read.subscription).toEqual(s.before.subscription);expect(read.receipts).toEqual(s.before.receipts);
 }finally{s.stop();}
});

// 기능 : 취소된 예약/응답 요청이 일회 실패를 소비하지 않고 같은 요청의 다음 실행에서 실패하게 한다.
it.each(["cancel-error", "feedback-error"] as const)("does not consume %s on abort", async scenario => {
 const s = await setup(); try {
  let id: string; s.store.setScenario(scenario);
  if (scenario === "cancel-error") id = s.store.beginCancellation(s.scope(), s.before.subscription!.id, "no-work").id;
  else { const cancel = s.store.beginCancellation(s.scope(), s.before.subscription!.id, "no-work"); const saved = await finish(s.store.commitCancellation(s.scope(), cancel.id, signal())); id = s.store.beginFeedback(s.scope(), saved.id, "🙂".repeat(1000)).id; }
  const commit: (...args: Parameters<typeof s.store.commitCancellation>) => Promise<{ requestId: string }> = scenario === "cancel-error" ? s.store.commitCancellation : s.store.commitFeedback;
  const controller = new AbortController(), pending = commit(s.scope(), id, controller.signal); controller.abort();
  await expect(finish(pending)).rejects.toThrow(); await expect(finish(commit(s.scope(), id, signal()))).rejects.toThrow("Unable");
  const result = await finish(commit(s.scope(), id, signal())); expect(result.requestId).toBe(id);
  const read = await finish(s.store.read(s.scope(), signal())); expect(read.receipts).toEqual(s.before.receipts); expect(read.subscription).toEqual(s.before.subscription);
  if (scenario === "feedback-error") expect(read.feedback?.answer.length).toBe(2000);
 } finally { s.stop(); }
});
