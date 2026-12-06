import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { invitationAccess, usePreviewEnvironment, type PreviewScope } from "@/features/preview";
import { useSubscriptionStore } from "../data/subscription-context";
import { useSubscriptionEntry } from "./use-subscription-entry";
import type { BillingCycle, PaymentFixture, PlanId, SubscriptionIntent, SubscriptionRead } from "../model/subscription";

export type CheckoutStep = "closed" | "plans" | "checkout" | "verification" | "verifying" | "summary" | "saving" | "reloading" | "reload-error";
type Checkout = { step: CheckoutStep; plan: PlanId; cycle: BillingCycle; fixture: PaymentFixture; checked: boolean; error: string | null; success: string | null; epoch: number };
type CurrentRead = SubscriptionRead & { readVersion: number };
// 기능 : 실제 방문·현재 조회·최신 입력·최초 의도를 분리하고 확정 뒤에는 같은 결과만 재조회한다.
export function useSubscription(initialPlan: PlanId, initialCycle: BillingCycle) {
  const { runtime, state: preview } = usePreviewEnvironment(), { store } = useSubscriptionStore(), client = useQueryClient(), entry = useSubscriptionEntry();
  const scope: PreviewScope = { actorId: preview.session!.id, workspaceId: preview.workspaceId!, revision: preview.revision };
  const key = ["product-subscription", entry.key];
  // 기능 : 조회 요청을 실제 방문 신호와 결합하고 반환된 저장 버전을 함께 기록한다.
  async function readCurrent({ signal }: { signal: AbortSignal }) {
    const value = await store.read(scope, AbortSignal.any([signal, entry.signal()]));
    entry.signal().throwIfAborted(); return { ...value, readVersion: store.getSnapshot().version };
  }
  const query = useQuery({ queryKey: key, queryFn: readCurrent, networkMode: "always", retry: false, refetchOnWindowFocus: false, refetchOnReconnect: false, gcTime: 0 });
  const [view, render] = useState<Checkout>({ step: "closed", plan: initialPlan, cycle: initialCycle, fixture: "", checked: false, error: null, success: null, epoch: 0 });
  const visit = useRef(entry.key), latest = useRef(view), intent = useRef<SubscriptionIntent | null>(null), operation = useRef<AbortController | null>(null), committed = useRef<string | null>(null);
  // 기능 : 입력은 즉시 반영하고 단계 변경은 이전 단계 이벤트의 수명을 끝낸다.
  function update(value: Partial<Checkout>) { const next = { ...latest.current, ...value }; if (next.step !== latest.current.step) next.epoch++; latest.current = next; render(next); }
  // 기능 : 현재 렌더가 소유한 단계에서만 제어를 허용한다.
  function isCurrent() { return entry.isCurrent() && view.epoch === latest.current.epoch; }
  // 기능 : 같은 방문의 성공한 최신 조회만 새 명령의 입력으로 사용한다.
  function isReady() { const current = client.getQueryState<CurrentRead>(key); return entry.isCurrent() && current?.status === "success" && current.fetchStatus === "idle" && current.data?.readVersion === store.getSnapshot().version; }
  // 기능 : 쓰기 직전 현재 본인 권한과 조회를 다시 확인한다.
  function canWrite() { const current = runtime.getSnapshot(); return isReady() && current.session?.role === "owner" && !invitationAccess(current) && current.scenario !== "denied" && store.getSnapshot().scenario !== "denied"; }
  // 기능 : 방문/정리 시 진행 요청과 조회 캐시만 폐기하고 확정 저장을 보존한다.
  useEffect(function checkoutLifetime() {
    if (visit.current !== entry.key) {
      visit.current = entry.key; operation.current = null; intent.current = null; committed.current = null;
      const fresh: Checkout = { step: "closed", plan: initialPlan, cycle: initialCycle, fixture: "", checked: false, error: null, success: null, epoch: latest.current.epoch + 1 };
      latest.current = fresh; render(fresh);
    }
    // 기능 : 방문 변경 신호가 React 정리보다 먼저 미확정 의도와 요청을 취소한다.
    function dispose() { operation.current?.abort(); if (intent.current) store.cancel(intent.current.scope, intent.current.id); }
    const signal = entry.signal(); signal.addEventListener("abort", dispose);
    return function cleanup() { signal.removeEventListener("abort", dispose); dispose(); };
  }, [store, entry, initialPlan, initialCycle]);
  // 기능 : 새 입력 의도에서 이전 요청만 취소하고 가상 입력은 보존한다.
  function invalidateIntent() { operation.current?.abort(); operation.current = null; if (intent.current) store.cancel(intent.current.scope, intent.current.id); intent.current = null; committed.current = null; update({ checked: false, error: null, success: null }); }
  // 기능 : 현재 단계의 입력 잠금과 첫 확정 결과를 검사한다.
  function editable(...steps: CheckoutStep[]) { return isCurrent() && canWrite() && !operation.current && !committed.current && steps.includes(latest.current.step); }
  // 기능 : 같은 플랜은 보존하고 실제 변경만 기존 확인 의도를 폐기한다.
  function selectPlan(plan: PlanId) { if (!editable("plans") || plan === latest.current.plan) return; invalidateIntent(); update({ plan }); }
  // 기능 : 같은 주기는 보존하고 실제 변경은 최신 결제 초안으로 돌아간다.
  function selectCycle(cycle: BillingCycle) { if (!editable("checkout", "summary") || cycle === latest.current.cycle) return; invalidateIntent(); update({ cycle, step: "checkout" }); }
  // 기능 : 현재 가상 입력 변경만 이전 검증을 폐기한다.
  function selectFixture(fixture: PaymentFixture) { if (!editable("checkout") || fixture === latest.current.fixture) return; invalidateIntent(); update({ fixture }); }
  // 기능 : 조회 완료된 미가입 workspace에서만 새 모달을 연다.
  function open() { if (!editable("closed") || query.data?.subscription) return; invalidateIntent(); update({ fixture: "", plan: initialPlan, cycle: initialCycle, step: "plans" }); }
  // 기능 : 현재 모달 취소는 미확정 의도를 폐기하고 확정 후에는 조회만 이어간다.
  function close() { if (!isCurrent() || latest.current.step === "closed") return; const saved = committed.current; invalidateIntent(); update({ fixture: "", step: "closed" }); if (saved) void query.refetch(); }
  // 기능 : 최신 선택이 Starter일 때만 가상 입력 단계로 진행한다.
  function choose() { if (!editable("plans")) return; if (latest.current.plan !== "starter") { update({ error: "This preview supports Starter checkout only. No plan or account mode was changed.", success: null }); return; } update({ error: null, success: null, step: "checkout" }); }
  // 기능 : 최신 전체 입력을 최초 요청에 고정하고 추가 확인으로 이동한다.
  function begin() { if (!editable("checkout") || intent.current) return false; try { intent.current = store.begin(scope, latest.current.cycle, latest.current.fixture); update({ error: null, checked: false, success: null, step: "verification" }); return true; } catch (cause) { update({ error: (cause as Error).message }); return false; } }
  // 기능 : 추가 확인 취소는 요청/체크만 폐기하고 가상 입력을 유지한다.
  function cancelVerification() { if (!isCurrent() || !["verification", "verifying"].includes(latest.current.step)) return; invalidateIntent(); update({ step: "checkout" }); }
  // 기능 : 현재 확인창의 체크를 렌더 전에 반영한다.
  function setChecked(checked: boolean) { if (editable("verification")) update({ checked }); }
  // 기능 : 현재 요청과 방문이 모두 살아 있는 완료만 반영한다.
  function active(controller: AbortController) { return entry.isCurrent() && !controller.signal.aborted && operation.current === controller; }
  // 기능 : 최초 요청의 로컬 추가 확인만 재시도한다.
  async function verify() {
    if (!editable("verification") || !intent.current || !latest.current.checked) return;
    const pending = intent.current, controller = new AbortController(); operation.current = controller; update({ step: "verifying", error: null });
    try { await store.verify(pending.scope, pending.id, AbortSignal.any([controller.signal, entry.signal()])); if (active(controller)) update({ step: "summary" }); }
    catch (cause) { if (active(controller)) update({ error: (cause as Error).message, step: "verification" }); }
    finally { if (operation.current === controller) operation.current = null; }
  }
  // 기능 : 현재 문맥에서 검증한 저장본과 버전만 공통 조회 캐시에 반영한다.
  function acceptRead(value: SubscriptionRead) { if (entry.isCurrent()) client.setQueryData(key, { ...value, readVersion: store.getSnapshot().version }); }
  // 기능 : 확정 구독과 같은 요청의 영수증을 확인한 후 성공 안내를 표시한다.
  async function readSaved(controller: AbortController, savedId: string, requestId: string) {
    const result = await store.read(scope, AbortSignal.any([controller.signal, entry.signal()])); if (!active(controller)) return;
    if (result.subscription?.id !== savedId || result.subscription.requestId !== requestId || !result.receipts.some(receipt => receipt.subscriptionId === savedId && receipt.requestId === requestId)) throw new Error("Saved subscription and receipt could not be verified. Retry loading.");
    acceptRead(result); intent.current = null; committed.current = null; update({ success: savedId, fixture: "", step: "closed" });
  }
  // 기능 : 첫 의도를 한 번 확정하고 확정 후 실패에서는 저장 없이 같은 ID만 조회한다.
  async function commit() {
    if (!isCurrent() || !["summary", "reload-error"].includes(latest.current.step) || !intent.current || operation.current || (!committed.current && !canWrite())) return;
    const pending = intent.current, controller = new AbortController(); operation.current = controller; update({ error: null, success: null, step: committed.current ? "reloading" : "saving" });
    try {
      if (!committed.current) { const saved = await store.commit(pending.scope, pending.id, AbortSignal.any([controller.signal, entry.signal()])); if (!active(controller)) return; committed.current = saved.id; }
      update({ step: "reloading" }); await readSaved(controller, committed.current, pending.id);
    } catch (cause) { if (active(controller)) update({ error: (cause as Error).message, step: committed.current ? "reload-error" : "summary" }); }
    finally { if (operation.current === controller) operation.current = null; }
  }
  // 기능 : 플랜 복귀는 가상 입력을 보존하고 이전 확인 의도만 폐기한다.
  function backToPlans() { if (!editable("checkout", "summary")) return; invalidateIntent(); update({ step: "plans" }); }
  // 기능 : 확인 실패를 새 결제 입력으로 수정할 때만 요청을 취소한다.
  function editPayment() { if (!editable("summary", "checkout")) return; invalidateIntent(); update({ step: "checkout" }); }
  // 기능 : 현재 표시된 안내만 닫고 과거 안내 콜백을 차단한다.
  function setSuccess(value: null) { if (isCurrent() && view.success === latest.current.success) update({ success: value }); }
  // 기능 : 실제 실패한 현재 조회만 재시도하고 이전 Retry를 거부한다.
  function retry() { const current = client.getQueryState(key); if (!entry.isCurrent() || !query.error || current?.error !== query.error || current.fetchStatus !== "idle") return false; void query.refetch(); return true; }
  // 기능 : 확정 후 현재 방문의 저장본만 다시 읽는다.
  function refresh() { if (entry.isCurrent()) void query.refetch(); }
  return { ...view, entry, isCurrent, isReady, canWrite, acceptRead, query, retry, refresh, setChecked, setSuccess, intent: intent.current, open, close, selectPlan, selectCycle, selectFixture, choose, begin, verify, commit, cancelVerification, backToPlans, editPayment };
}
