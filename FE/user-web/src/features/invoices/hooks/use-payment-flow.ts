import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { usePaymentConnection } from "./use-payment-connection";
import type { PreviewScope } from "@/features/preview";
import { abortableDelay } from "@/lib/abortable-delay";
import { useInvoicePaymentStore } from "../data/payment-context";
import type { MockStripeAccount, PaymentAttempt, PaymentConnection } from "../model/payment-types";
import { useInvoiceMutation } from "./use-invoice-mutation";

export type PaymentScreen = "methods" | "bonsai" | "connecting" | "stripe" | "returning";
// 기능 : 가상 인증 단계·재시도 대상·카드 토글과 모달 초안 수명을 관리한다.
export function usePaymentFlow(scope: PreviewScope, onClose: () => void) {
  const { store } = useInvoicePaymentStore(); const mutation = useInvoiceMutation(); const [screen, setScreen] = useState<PaymentScreen>("methods"); const [account, setAccount] = useState<MockStripeAccount>("stripe-demo-a"); const [challenge, setChallenge] = useState<PaymentAttempt | null>(null); const [code, setCode] = useState(""); const [notice, setNotice] = useState(""); const [clock, setClock] = useState(store.now());
  const accountEdited = useRef(false); const attemptId = useRef(crypto.randomUUID()); const started = useRef(false); const composing = useRef(false); const toggleIntent = useRef(crypto.randomUUID());
  const query = usePaymentConnection(scope); const { actorId, workspaceId, revision } = scope;
  // 기능 : 저장된 가상 계정은 재연결의 초기 대상으로 쓰되 사용자가 바꾼 선택은 덮지 않는다.
  useEffect(function initialAccount() { if (query.data && !accountEdited.current && !started.current) setAccount(query.data.accountId); }, [query.data]);
  // 기능 : 남은 가상 코드 시간은 저장소에 주입된 시계만 사용한다.
  useEffect(function tick() { const timer = setInterval(() => setClock(store.now()), 1000); return function cleanup() { clearInterval(timer); }; }, [store]);
  // 기능 : 모달 이탈은 진행 인증을 폐기하고 이미 저장된 연결은 유지한다.
  useEffect(function lifetime() { const captured = { actorId, workspaceId, revision }; return function cleanup() { store.cancel(captured, attemptId.current); }; }, [store, actorId, workspaceId, revision]);
  // 기능 : 처음 시작한 가상 계정과 ID를 실패 재시도에서도 유지한다.
  async function start() { if (composing.current) return; setNotice(""); started.current = true; const result = await mutation.run(signal => store.begin(scope, attemptId.current, account, signal)); if (result) { setChallenge(result); setCode(""); setScreen("bonsai"); } }
  // 기능 : 완료 안내는 저장된 연결 ID로만 만들고 실제 결제 가능 상태로 표현하지 않는다.
  function connected(result: PaymentConnection) { setAccount(result.accountId); setNotice("You've successfully connected your demo Stripe account. Local preview only."); setScreen("methods"); setCode(""); setChallenge(null); started.current = false; attemptId.current = crypto.randomUUID(); }
  // 기능 : 코드 선택은 제공된 가상 값만 초안에 넣고 실제 인증 정보를 받지 않는다.
  function chooseCode(value: string) { if (["", "123456", "654321", "000000"].includes(value)) setCode(value); }
  // 기능 : 단계별 가상 코드 확인과 로컬 반환 저장을 분리하고 IME 제출을 차단한다.
  async function submit(event: FormEvent) {
    event.preventDefault(); if (composing.current) return; setNotice("");
    if (screen === "bonsai") { const result = await mutation.run(
      // 기능 : 첫 가상 확인 뒤 중간 연결 화면을 거쳐 Stripe 단계로 진행한다.
      async function verifyBonsai(signal) { const next = await store.verify(scope, attemptId.current, "bonsai", code, signal); setScreen("connecting"); await abortableDelay(300, signal); return next; }); if (result) { setChallenge(result); setCode(""); setScreen("stripe"); } }
    else if (screen === "stripe") { const result = await mutation.run(
      // 기능 : 두 번째 가상 확인 뒤에만 로컬 반환 저장을 요청한다.
      async function verifyStripe(signal) { await store.verify(scope, attemptId.current, "stripe", code, signal); setScreen("returning"); return store.complete(scope, attemptId.current, signal); }); if (result) connected(result); }
  }
  // 기능 : 실패한 로컬 반환은 같은 시도 ID와 가상 계정으로만 재시도한다.
  async function retryReturn() { const result = await mutation.run(signal => store.complete(scope, attemptId.current, signal)); if (result) connected(result); }
  // 기능 : 재전송 표시를 로컬 코드 유효시간 갱신으로만 처리한다.
  async function renew() { const result = await mutation.run(signal => store.resend(scope, attemptId.current, signal)); if (result) { setChallenge(result); setCode(""); setClock(store.now()); setNotice("Demo code renewed locally. No email was sent."); } }
  // 기능 : 인증 취소는 저장된 기존 연결로 복귀하며 다음 시작은 새 의도로 분리한다.
  function cancelAttempt() { mutation.cancel(); store.cancel(scope, attemptId.current); attemptId.current = crypto.randomUUID(); started.current = false; setChallenge(null); setScreen("methods"); setCode(""); setNotice(""); composing.current = false; }
  // 기능 : 전체 닫기는 진행 요청을 즉시 취소하고 목록 초점으로 돌아간다.
  function close() { cancelAttempt(); onClose(); }
  // 기능 : 같은 가상 계정 선택은 보존하고 다른 계정 선택은 이전 초안만 폐기한다.
  function chooseAccount(value: MockStripeAccount) { if (value === account || started.current || mutation.pending) return; cancelAttempt(); accountEdited.current = true; setAccount(value); }
  // 기능 : 저장된 카드 상태의 반대값만 요청하고 실패한 의도를 유지한다.
  async function toggleCard() { const current = query.data; if (!current || composing.current || query.isFetching) return; setNotice(""); const result = await mutation.run(signal => store.toggle(scope, current.id, current.revision, !current.cardPayments, toggleIntent.current, signal)); if (result) { toggleIntent.current = crypto.randomUUID(); setNotice("You successfully updated your default payment methods. Local preview only."); } }
  // 기능 : 외부 Dashboard로 이동하지 않고 로컬 목 경계만 표시한다.
  function dashboard() { setNotice("Stripe Dashboard is external. This preview keeps you here; no real account is opened."); }
  // 기능 : 현재 결제 안내만 폐기하고 연결·카드 상태와 진행 초안은 유지한다.
  function dismissNotice() { setNotice(""); }
  // 기능 : 조합 중 Enter의 네이티브 제출을 방지한다.
  function keyDown(event: KeyboardEvent) { if (event.key === "Enter" && (composing.current || event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault(); }
  // 기능 : 조합 시작을 제출 잠금에 반영한다.
  function compositionStart() { composing.current = true; }
  // 기능 : 조합 종료 뒤 정상 키보드 제출을 허용한다.
  function compositionEnd() { composing.current = false; }
  return { query, screen, account, challenge, code, notice, clock, pending: mutation.pending, error: mutation.error, lockedAccount: started.current, start, submit, retryReturn, renew, close, cancelAttempt, chooseCode, chooseAccount, toggleCard, dashboard, dismissNotice, formEvents: { onKeyDown: keyDown, onCompositionStart: compositionStart, onCompositionEnd: compositionEnd } };
}
