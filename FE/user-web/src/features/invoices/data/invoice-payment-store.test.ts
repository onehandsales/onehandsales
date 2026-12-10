import { expect, it } from "vitest";
import { createPreviewRuntime } from "@/mocks/create-preview-runtime";
import { createInvoicePaymentStore } from "./create-invoice-payment-store";
import type { PreviewScope } from "@/features/preview";
import type { InvoicePaymentStore } from "../model/payment-types";
// 기능 : 고정 시계와 실제 실행 문맥을 가진 가상 연결 저장소를 만든다.
function setup() { const runtime = createPreviewRuntime(); let time = Date.UTC(2024, 1, 7, 12); const store = createInvoicePaymentStore(runtime, () => time); store.connect(); runtime.setSession("preview-a"); const state = runtime.getSnapshot(); return { runtime, store, scope: { actorId: state.session!.id, workspaceId: state.workspaceId!, revision: state.revision }, advance(ms: number) { time += ms; } }; }
// 기능 : 독립 취소 신호를 만든다.
function signal() { return new AbortController().signal; }
// 기능 : 제공된 두 가상 코드만 통과하여 반환 직전 시도를 준비한다.
async function verified(store: InvoicePaymentStore, scope: PreviewScope, id: string) { await store.begin(scope, id, "stripe-demo-a", signal()); await store.verify(scope, id, "bonsai", "123456", signal()); await store.verify(scope, id, "stripe", "654321", signal()); }
// 기능 : 두 인증 단계·동일 콜백·카드 상태·재연결이 독립적인지 확인한다.
it("G56 creates one connection per workspace and keeps card Off through reconnection", async () => {
  const { store, scope } = setup(); expect(await store.read(scope, signal())).toBeNull(); await store.begin(scope, "one", "stripe-demo-a", signal()); await expect(store.complete(scope, "one", signal())).rejects.toThrow("both"); await store.verify(scope, "one", "bonsai", "123456", signal()); expect(await store.read(scope, signal())).toBeNull(); await store.verify(scope, "one", "stripe", "654321", signal());
  const [first, replay] = await Promise.all([store.complete(scope, "one", signal()), store.complete(scope, "one", signal())]); expect(first).toEqual(replay); expect(first).toMatchObject({ cardPayments: true, accountId: "stripe-demo-a", revision: 0, connectedAt: Date.UTC(2024, 1, 7, 12) });
  const [off, offReplay] = await Promise.all([store.toggle(scope, first.id, first.revision, false, "off", signal()), store.toggle(scope, first.id, first.revision, false, "off", signal())]); expect(off).toEqual(offReplay); expect(off.revision).toBe(1); expect((await store.read(scope, signal()))?.id).toBe(first.id);
  await store.begin(scope, "two", "stripe-demo-b", signal()); await store.verify(scope, "two", "bonsai", "123456", signal()); await store.verify(scope, "two", "stripe", "654321", signal()); const second = await store.complete(scope, "two", signal()); expect(second.id).toBe(first.id); expect(second.accountId).toBe("stripe-demo-b"); expect(second.cardPayments).toBe(false);
  const on = await store.toggle(scope, second.id, second.revision, true, "on", signal()); expect(on.id).toBe(first.id); expect(on.cardPayments).toBe(true);
});
// 기능 : 최초 가상 계정 고정·코드 오류·콜백 재시도와 토글 실패 복구를 확인한다.
it("G56 retains original attempt targets and saved state on recoverable failures", async () => {
  const { store, scope } = setup(); store.setScenario("connect-error"); await expect(store.begin(scope, "fixed", "stripe-demo-b", signal())).rejects.toThrow("Unable to start the connection"); await expect(store.begin(scope, "fixed", "stripe-demo-a", signal())).rejects.toThrow("target"); expect((await store.begin(scope, "fixed", "stripe-demo-b", signal())).accountId).toBe("stripe-demo-b"); await expect(store.verify(scope, "fixed", "bonsai", "000000", signal())).rejects.toThrow("Incorrect verification code"); expect(await store.read(scope, signal())).toBeNull();
  store.setScenario("callback-error"); await verified(store, scope, "retry"); await expect(store.complete(scope, "retry", signal())).rejects.toThrow("Unable to finish the connection"); expect(await store.read(scope, signal())).toBeNull(); const saved = await store.complete(scope, "retry", signal()); store.setScenario("toggle-error"); await expect(store.toggle(scope, saved.id, saved.revision, false, "off", signal())).rejects.toThrow("unchanged"); expect((await store.read(scope, signal()))?.cardPayments).toBe(true); const off = await store.toggle(scope, saved.id, saved.revision, false, "off", signal()); expect(off.cardPayments).toBe(false);
});
// 기능 : 만료 경계·재전송 대기·갱신은 주입 시계로 재현한다.
it("G56 validates exact expiry and renewal boundaries without sending codes", async () => {
  const { store, scope, advance } = setup(); await store.begin(scope, "clock", "stripe-demo-a", signal()); await expect(store.resend(scope, "clock", signal())).rejects.toThrow("Please wait"); advance(600_000); await expect(store.verify(scope, "clock", "bonsai", "123456", signal())).rejects.toThrow("expired"); await store.resend(scope, "clock", signal()); await store.verify(scope, "clock", "bonsai", "123456", signal()); advance(600_000); await expect(store.verify(scope, "clock", "stripe", "654321", signal())).rejects.toThrow("expired"); expect(await store.read(scope, signal())).toBeNull();
});
// 기능 : 취소·새 시도·workspace 변경은 이전 콜백을 막고 다른 workspace 연결을 노출하지 않는다.
it("G56 cancels stale callbacks and isolates workspaces and permissions", async () => {
  const { store, scope, runtime } = setup(); await verified(store, scope, "old"); const completing = store.complete(scope, "old", signal()); const rejected = expect(completing).rejects.toMatchObject({ name: "AbortError" }); store.cancel(scope, "old"); await rejected; expect(await store.read(scope, signal())).toBeNull();
  await verified(store, scope, "replaced"); await store.begin(scope, "new", "stripe-demo-b", signal()); await expect(store.complete(scope, "replaced", signal())).rejects.toMatchObject({ name: "AbortError" });
  store.setScenario("slow"); const starting = store.begin(scope, "scope", "stripe-demo-a", signal()); const scopeRejection = expect(starting).rejects.toMatchObject({ name: "AbortError" }); runtime.setWorkspace("studio-a-two"); await scopeRejection; let current = runtime.getSnapshot(); expect(await store.read({ actorId: current.session!.id, workspaceId: current.workspaceId!, revision: current.revision }, signal())).toBeNull();
  runtime.setSession("preview-b"); current = runtime.getSnapshot(); await expect(store.begin({ actorId: current.session!.id, workspaceId: current.workspaceId!, revision: current.revision }, "member", "stripe-demo-a", signal())).rejects.toThrow("owner");
});
// 기능 : 취소는 일회 실패를 소비하지 않고 완료 메타데이터·세션 보존과 Reset 초기화를 분리한다.
it('G56 preserves confirmed metadata across session changes and consumes no cancelled failure', async () => {
  const { store, scope, runtime } = setup(); store.setScenario('connect-error'); const controller = new AbortController(); const cancelled = store.begin(scope,'cancel','stripe-demo-a',controller.signal); controller.abort(); store.cancel(scope,'cancel'); await expect(cancelled).rejects.toMatchObject({name:'AbortError'});
  await expect(store.begin(scope,'retry','stripe-demo-b',signal())).rejects.toThrow('Unable to start the connection'); await store.begin(scope,'retry','stripe-demo-b',signal()); await store.verify(scope,'retry','bonsai','123456',signal()); await store.verify(scope,'retry','stripe','654321',signal()); const original = await store.complete(scope,'retry',signal()); const returned = await store.read(scope,signal()); returned!.email='changed'; returned!.cardPayments=false; expect(await store.read(scope,signal())).toEqual(original);
  runtime.setSession(null); runtime.setSession('preview-a'); let current = runtime.getSnapshot(); const next={...scope,revision:current.revision}; expect(await store.read(next,signal())).toEqual(original);
  runtime.setSession('preview-b'); current=runtime.getSnapshot(); const member={actorId:current.session!.id,workspaceId:current.workspaceId!,revision:current.revision}; await expect(store.toggle(member,original.id,original.revision,false,'denied',signal())).rejects.toThrow('owner');
  runtime.reset(); runtime.setSession('preview-a'); current=runtime.getSnapshot(); expect(await store.read({...scope,revision:current.revision},signal())).toBeNull();
});
