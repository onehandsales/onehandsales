import { useEffect, useReducer, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { usePaymentConnection } from "./use-payment-connection";
import { usePreviewEnvironment, type PreviewScope } from "@/features/preview";
import { abortableDelay } from "@/lib/abortable-delay";
import { useInvoicePaymentStore } from "../data/payment-context";
import type { MockStripeAccount, PaymentAttempt, PaymentConnection } from "../model/payment-types";
import { useInvoiceMutation } from "./use-invoice-mutation";

export type PaymentScreen = "methods" | "bonsai" | "connecting" | "stripe" | "returning";
// 기능 : 열기·단계·요청·확정 연결을 분리하고 최신 입력과 첫 의도를 보존한다.
export function usePaymentFlow(scope: PreviewScope, onClose: () => void) {
  const { store } = useInvoicePaymentStore(); const { actorId, workspaceId, revision } = scope; const { runtime } = usePreviewEnvironment(); const query = usePaymentConnection(scope); const mutation = useInvoiceMutation(query.entry);
  const [screen, setScreen] = useState<PaymentScreen>("methods"); const stage = useRef<PaymentScreen>("methods"); const epoch = useRef(0); const phase = epoch.current; const [, refreshPhase] = useReducer((value: number) => value + 1, 0);
  const [account, setAccount] = useState<MockStripeAccount>("stripe-demo-a"); const accountRef = useRef(account); const accountEdited = useRef(false);
  const [challenge, setChallenge] = useState<PaymentAttempt | null>(null); const [code, setCode] = useState(""); const codeRef = useRef("");
  const [notice, setNotice] = useState<{ text: string } | null>(null); const noticeRef = useRef(notice); const [clock, setClock] = useState(store.now());
  const attemptId = useRef(crypto.randomUUID()); const started = useRef(false); const composing = useRef(false); const endGuard = useRef(false); const imeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toggle = useRef<{ id: string; revision: number; enabled: boolean; intent: string } | null>(null);
  const restoreTarget = useRef<string | null>(null); const root = useRef<HTMLDivElement>(null); const focusOrigin = useRef<Element | null>(null);
  // 기능 : 현재 열기와 단계에 속한 제어만 허용한다.
  function current() { return mutation.current() && phase === epoch.current; }
  // 기능 : 실제 권한과 동기 요청 잠금을 UI 비활성 여부와 별도로 검사한다.
  function writable() { return current() && runtime.getSnapshot().session?.role === 'owner' && !mutation.locked() && !composing.current && !endGuard.current; }
  // 기능 : 진행 중 단계 전환 뒤에도 같은 요청의 완료만 허용한다.
  function alive(id: string) { return mutation.current() && attemptId.current === id; }
  // 기능 : 새 단계는 이전 단계의 이벤트를 동기적으로 폐기한다.
  function move(next: PaymentScreen) { epoch.current++; refreshPhase(); stage.current = next; setScreen(next); }
  // 기능 : 코드 표시와 제출 참조를 함께 갱신한다.
  function updateCode(value: string) { codeRef.current = value; setCode(value); }
  // 기능 : 같은 문구의 연속 성공도 서로 다른 안내 수명으로 구분한다.
  function tell(text: string) { const value = text ? { text } : null; noticeRef.current = value; setNotice(value); }
  // 기능 : 요청을 시작한 초점을 기록해 외부로 옮긴 초점은 보존한다.
  function ownFocus(selector?: string) {
    const active = document.activeElement;
    if (active !== document.body && !root.current?.closest('dialog')?.contains(active)) { focusOrigin.current = null; return; }
    if (selector) root.current?.querySelector<HTMLElement>(selector)?.focus();
    focusOrigin.current = document.activeElement;
  }
  // 기능 : 현재 요청이 소유한 초점만 렌더 후 복귀 대상으로 이동한다.
  function canFocus() { return mutation.current() && focusOrigin.current !== null && (document.activeElement === focusOrigin.current || document.activeElement === document.body); }
  // 기능 : 단계/오류의 소유 초점 이동을 다음 비동기 전환까지 이어주고 외부 이동은 제외한다.
  function focus(selector: string) {
    if (!canFocus()) return;
    const target = root.current?.querySelector<HTMLElement>(selector) ?? root.current?.closest('dialog')?.querySelector<HTMLElement>('[data-dialog-heading]');
    target?.focus(); focusOrigin.current = target ?? null;
  }
  // 기능 : 현재 저장 계정을 재연결 기본값으로 사용하되 편집한 선택은 유지한다.
  useEffect(function initialAccount() { if (query.data && !accountEdited.current && !started.current && query.isCurrent()) { accountRef.current = query.data.accountId; setAccount(query.data.accountId); } }, [query]);
  // 기능 : 타이머·현재 시도·IME 예약은 방문 또는 결제 범위 종료 때 즉시 정리한다.
  useEffect(function lifetime() {
    const capturedScope = { actorId, workspaceId, revision }; const signal = query.entry.lifetime.controller.signal; const timer = setInterval(() => { if (query.entry.isCurrent()) setClock(store.now()); }, 1000);
    // 기능 : 닫힌 방문의 진행 의도만 폐기하고 저장 연결은 유지한다.
    function dispose() { clearInterval(timer); if (imeTimer.current) clearTimeout(imeTimer.current); store.cancel(capturedScope, attemptId.current); }
    signal.addEventListener('abort', dispose); return function cleanup() { signal.removeEventListener('abort', dispose); dispose(); };
  }, [store, actorId, workspaceId, revision, query.entry]);
  // 기능 : 최초 계정 선택과 시도 ID를 고정하고 실패 재시도에도 유지한다.
  async function start() {
    if (!writable() || stage.current !== 'methods' || !query.isSuccess || !query.isCurrent()) return;
    const id = attemptId.current; const target = accountRef.current; started.current = true; toggle.current = null; tell(""); ownFocus();
    const result = await mutation.run(signal => store.begin(scope, id, target, signal));
    if (result && alive(id)) { setChallenge(result); updateCode(""); move("bonsai"); }
  }
  // 기능 : 확정 연결은 후속 조회와 분리하고 같은 시도를 다시 실행하지 않는다.
  function connected(result: PaymentConnection) {
    accountRef.current = result.accountId; setAccount(result.accountId); tell("You've successfully connected your demo Stripe account. Local preview only.");
    move("methods"); updateCode(""); setChallenge(null); store.cancel(scope, attemptId.current); started.current = false; attemptId.current = crypto.randomUUID();
  }
  // 기능 : 같은 렌더의 선택 직후 제출도 최신 제공 데모 코드만 사용한다.
  function chooseCode(value: string) { if (!writable() || !['bonsai','stripe'].includes(stage.current)) return; if (["", "123456", "654321", "000000"].includes(value)) { mutation.cancel(); updateCode(value); tell(""); } }
  // 기능 : 현재 단계의 첫 코드 snapshot으로 두 확인과 반환을 순차 실행한다.
  async function submit(event: FormEvent) {
    event.preventDefault(); if (!writable()) return; const id = attemptId.current; const selected = codeRef.current; const step = stage.current; if (step !== 'bonsai' && step !== 'stripe') return;
    tell(""); ownFocus();
    if (step === "bonsai") {
      const result = await mutation.run(async function verifyBonsai(signal) {
        const next = await store.verify(scope, id, "bonsai", selected, signal); signal.throwIfAborted(); if (alive(id)) move("connecting"); await abortableDelay(300, signal); return next;
      });
      if (result && alive(id)) { setChallenge(result); updateCode(""); move("stripe"); }
    } else {
      const result = await mutation.run(async function verifyStripe(signal) {
        await store.verify(scope, id, "stripe", selected, signal); signal.throwIfAborted(); if (alive(id)) move("returning"); return store.complete(scope, id, signal);
      }); if (result && alive(id)) connected(result);
    }
  }
  // 기능 : 실패한 반환만 같은 시도 ID로 재실행하며 확정 후에는 조회만 복구한다.
  async function retryReturn() { if (!writable() || stage.current !== 'returning' || !mutation.error) return; const id = attemptId.current; ownFocus('.payment-returning'); const result = await mutation.run(signal => store.complete(scope, id, signal)); if (result && alive(id)) connected(result); }
  // 기능 : 현재 Bonsai 단계의 재전송만 로컬 시간으로 처리한다.
  async function renew() { if (!writable() || stage.current !== 'bonsai') return; const id = attemptId.current; ownFocus(); const result = await mutation.run(signal => store.resend(scope, id, signal)); if (result && alive(id)) { setChallenge(result); updateCode(""); setClock(store.now()); tell("Demo code renewed locally. No email was sent."); } }
  // 기능 : 현재 시도만 취소하고 다음 의도를 새 ID와 단계 수명으로 연다.
  function cancelAttempt() { if (!current()) return; ownFocus(); mutation.cancel(); store.cancel(scope, attemptId.current); attemptId.current = crypto.randomUUID(); started.current = false; setChallenge(null); move("methods"); updateCode(""); tell(""); composing.current = false; }
  // 기능 : 전체 닫기는 같은 열기의 요청과 시도를 동기 취소하고 한 번만 전달한다.
  function close() { if (!current() || !mutation.close()) return; store.cancel(scope, attemptId.current); onClose(); restoreTarget.current = query.entry.source.getKey(); }
  // 기능 : 명시 닫기의 실제 목적지에서만 진입점 초점을 복원한다.
  function canRestoreFocus() { return restoreTarget.current !== null && query.entry.source.getKey() === restoreTarget.current && runtime.getSnapshot().revision === scope.revision && store.getSnapshot().contextRevision === query.entry.context; }
  // 기능 : 계정 연속 선택은 ref에 누적하고 시작한 의도의 계정은 바꾸지 않는다.
  function chooseAccount(value: MockStripeAccount) { if (!writable() || stage.current !== 'methods' || started.current || !query.isCurrent() || !query.isSuccess || !['stripe-demo-a','stripe-demo-b'].includes(value)) return; accountEdited.current = true; accountRef.current = value; setAccount(value); tell(""); }
  // 기능 : 첫 카드 변경 snapshot과 실패 의도를 고정하고 정상 publish 뒤 재조회까지 새 쓰기를 막는다.
  async function toggleCard() {
    if (!writable() || stage.current !== 'methods' || !query.isSuccess || !query.isCurrent() || !query.data || started.current) return;
    toggle.current ??= { id: query.data.id, revision: query.data.revision, enabled: !query.data.cardPayments, intent: crypto.randomUUID() }; const captured = toggle.current;
    tell(""); ownFocus(); const result = await mutation.run(signal => store.toggle(scope, captured.id, captured.revision, captured.enabled, captured.intent, signal));
    if (result && mutation.current() && toggle.current === captured) { toggle.current = null; tell("You successfully updated your default payment methods. Local preview only."); }
  }
  // 기능 : 외부 Dashboard 대신 현재 연결의 기존 로컬 안내만 표시한다.
  function dashboard() { if (current() && query.isSuccess && query.isCurrent()) tell("Stripe Dashboard is external. This preview keeps you here; no real account is opened."); }
  // 기능 : 이전 안내 닫기는 새 안내를 지우지 않는다.
  function dismissNotice() { if (!current() || noticeRef.current !== notice) return false; tell(""); return true; }
  // 기능 : 실패한 현재 조회만 복구하고 진행 초점은 상태 영역에 유지한다.
  function retryQuery() { if (!current() || !query.isError || !query.isCurrent()) return; ownFocus('[data-payment-query]'); return query.retry(); }
  // 기능 : 조합 시작은 종료 예약을 지우고 제출을 보류한다.
  function compositionStart() { if (!current()) return; if (imeTimer.current) clearTimeout(imeTimer.current); composing.current = true; endGuard.current = false; }
  // 기능 : 조합 종료와 같은 차례의 Enter/submit을 차단한다.
  function compositionEnd() { if (!current()) return; composing.current = false; endGuard.current = true; if (imeTimer.current) clearTimeout(imeTimer.current); imeTimer.current = setTimeout(() => { endGuard.current = false; imeTimer.current = null; }, 0); }
  // 기능 : 229와 네이티브 조합 Enter까지 기본 제출을 막는다.
  function keyDown(event: KeyboardEvent) { if (event.key === "Enter" && (composing.current || endGuard.current || event.nativeEvent.isComposing || event.keyCode === 229)) { event.preventDefault(); compositionEnd(); } }
  return { query, root, focus, canFocus, canRestoreFocus, current, screen, account, challenge, code, notice: notice?.text ?? "", clock, pending: mutation.pending, error: mutation.error, lockedAccount: started.current, start, submit, retryReturn, renew, close, cancelAttempt, chooseCode, chooseAccount, toggleCard, dashboard, dismissNotice, retryQuery, formEvents: { onKeyDown: keyDown, onCompositionStart: compositionStart, onCompositionEnd: compositionEnd } };
}
