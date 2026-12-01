import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { usePreviewEnvironment, type PreviewScope } from "@/features/preview";
import { useSubscriptionStore } from "../data/subscription-context";
import type { BillingCycle, PaymentFixture, PlanId, SubscriptionIntent, SubscriptionRead } from "../model/subscription";

export type CheckoutStep = "closed" | "plans" | "checkout" | "verification" | "verifying" | "summary" | "saving" | "reloading" | "reload-error";
// 기능 : 조회·가상 입력·추가 확인·저장·재조회 수명을 분리하고 취소된 완료를 화면에 반영하지 않는다.
export function useSubscription(initialPlan: PlanId, initialCycle: BillingCycle) {
  const { state: preview } = usePreviewEnvironment(), { store, state } = useSubscriptionStore(), client = useQueryClient();
  const scope: PreviewScope = { actorId: preview.session!.id, workspaceId: preview.workspaceId!, revision: preview.revision };
  const key = ["product-subscription", scope.actorId, scope.workspaceId, scope.revision, state.scenario];
  const query = useQuery({ queryKey: key, queryFn: ({ signal }) => store.read(scope, signal), networkMode: "always", retry: false, refetchOnWindowFocus: false, refetchOnReconnect: false });
  const [step, setStep] = useState<CheckoutStep>("closed"), [plan, setPlan] = useState(initialPlan), [cycle, setCycle] = useState(initialCycle);
  const [fixture, setFixture] = useState<PaymentFixture>(""), [checked, setChecked] = useState(false), [error, setError] = useState<string | null>(null), [success, setSuccess] = useState<string | null>(null);
  const intent = useRef<SubscriptionIntent | null>(null), operation = useRef<AbortController | null>(null), committed = useRef<string | null>(null);
  // 기능 : 화면/문맥 종료 시 가상 입력과 진행 중 요청을 폐기하며 확정 저장은 유지한다.
  useEffect(function checkoutLifetime() { return function cleanup() { operation.current?.abort(); const pending = intent.current; if (pending) store.cancel(pending.scope, pending.id); }; }, [store]);
  // 기능 : 선택·입력 변경은 완료 안내와 이전 요청만 폐기하고 다른 초안을 보존한다.
  function invalidateIntent() { operation.current?.abort(); operation.current = null; if (intent.current) store.cancel(intent.current.scope, intent.current.id); intent.current = null; committed.current = null; setChecked(false); setError(null); setSuccess(null); }
  // 기능 : 같은 플랜 재선택은 주기와 가상 입력을 유지한다.
  function selectPlan(value: PlanId) { if (value === plan) return; invalidateIntent(); setPlan(value); }
  // 기능 : 같은 주기 재선택은 현재 요청과 입력을 유지한다.
  function selectCycle(value: BillingCycle) { if (value === cycle) return; invalidateIntent(); setCycle(value); }
  // 기능 : 가상 카드 변경 때만 이전 검증을 폐기한다.
  function selectFixture(value: PaymentFixture) { if (value === fixture) return; invalidateIntent(); setFixture(value); }
  // 기능 : 새 가입 화면은 기존 저장 플랜을 수정하지 않고 독립 초안을 연다.
  function open() { invalidateIntent(); setFixture(""); setPlan(initialPlan); setCycle(initialCycle); setStep("plans"); }
  // 기능 : 취소는 확인 초안과 조합 입력 수명을 끝내고 저장 후에는 저장본만 다시 조회한다.
  function close() { const saved = committed.current; invalidateIntent(); setFixture(""); setStep("closed"); if (saved) void query.refetch(); }
  // 기능 : 미수록 플랜 결제는 실행하지 않고 Starter 선택만 다음 단계로 넘긴다.
  function choose() { setSuccess(null); if (plan !== "starter") { setError("This preview supports Starter checkout only. No plan or account mode was changed."); return; } setError(null); setStep("checkout"); }
  // 기능 : 결제 초안을 검증해 고정 요청을 만들고 추가 확인 단계로 이동한다.
  function begin() { if (intent.current || operation.current) return false; setSuccess(null); try { intent.current = store.begin(scope, cycle, fixture); setError(null); setChecked(false); setStep("verification"); return true; } catch (cause) { setError((cause as Error).message); return false; } }
  // 기능 : 추가 확인 취소는 저장 없이 같은 결제 초안으로 돌아간다.
  function cancelVerification() { invalidateIntent(); setStep("checkout"); }
  // 기능 : 같은 요청의 추가 확인만 재시도하며 실패를 결제 성공으로 표시하지 않는다.
  async function verify() {
    if (!intent.current || !checked || operation.current) return;
    const pending = intent.current, controller = new AbortController(); operation.current = controller; setStep("verifying"); setError(null);
    try { await store.verify(pending.scope, pending.id, controller.signal); if (!controller.signal.aborted) setStep("summary"); }
    catch (cause) { if (!controller.signal.aborted) { setError((cause as Error).message); setStep("verification"); } }
    finally { if (operation.current === controller) operation.current = null; }
  }
  // 기능 : 저장된 구독·영수증 ID를 실제 재조회한 뒤에만 성공 안내를 표시한다.
  async function readSaved(controller: AbortController, savedId: string) {
    const result = await store.read(scope, controller.signal); controller.signal.throwIfAborted();
    if (result.subscription?.id !== savedId || !result.receipts.some(receipt => receipt.subscriptionId === savedId)) throw new Error("Saved subscription and receipt could not be verified. Retry loading.");
    client.setQueryData(key, result); setSuccess(savedId); intent.current = null; committed.current = null; setFixture(""); setStep("closed");
  }
  // 기능 : 재시도는 최초 요청을 사용하고 저장 성공 뒤 재조회 오류에서는 재결제하지 않는다.
  async function commit() {
    // 1. 중복 실행을 막고 최초 요청과 이번 처리의 취소 신호를 고정한다.
    if (!intent.current || operation.current) return;
    const pending = intent.current, controller = new AbortController(); operation.current = controller; setError(null); setSuccess(null); setStep(committed.current ? "reloading" : "saving");
    try {
      // 2. 이미 확정한 저장은 다시 실행하지 않고 구독·영수증 재조회만 재시도한다.
      if (!committed.current) { const saved = await store.commit(pending.scope, pending.id, controller.signal); controller.signal.throwIfAborted(); committed.current = saved.id; }
      setStep("reloading"); await readSaved(controller, committed.current);
    // 3. 오류가 발생한 경계를 보존해 저장 실패와 저장 후 재조회 실패를 구분한다.
    } catch (cause) { if (!controller.signal.aborted) { setError((cause as Error).message); setStep(committed.current ? "reload-error" : "summary"); } }
    finally { if (operation.current === controller) operation.current = null; }
  }
  // 기능 : 플랜 선택으로 돌아갈 때 확인 의도만 취소하고 가상 입력을 유지한다.
  function backToPlans() { invalidateIntent(); setStep("plans"); }
  // 기능 : 실패한 확인을 새 입력으로 수정할 때만 이전 요청을 취소한다.
  function editPayment() { invalidateIntent(); setStep("checkout"); }
  // 기능 : 같은 접근 문맥에서 예약/응답 재조회가 확인한 저장본만 공통 구독 캐시에 반영한다.
  function acceptRead(value: SubscriptionRead) { client.setQueryData(key, value); }
  return { acceptRead, query, step, plan, cycle, fixture, checked, setChecked, error, success, setSuccess, intent: intent.current, open, close, selectPlan, selectCycle, selectFixture, choose, begin, verify, commit, cancelVerification, backToPlans, editPayment };
}
