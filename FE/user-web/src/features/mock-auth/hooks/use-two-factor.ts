import { AuthFailure } from "../model/auth-error";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { usePreviewEnvironment } from "@/features/preview";
import { useMockAuth } from "../data/auth-context";
import { useAuthEntry, type AuthEntrySource } from "./use-auth-entry";

// 기능 : 추가 확인의 코드·요청·도전 명령을 현재 방문과 도전에 묶고 성공한 계정만 연결한다.
export function useTwoFactor(source: AuthEntrySource) {
  const { store, state } = useMockAuth(); const { runtime } = usePreviewEnvironment(); const navigate = useNavigate();
  const entry = useAuthEntry(source); const challenge = state.twoFactor;
  const [code, setCode] = useState(""); const [error, setError] = useState<"factor-incorrect" | "factor-expired" | "retry" | null>(null); const [pending, setPending] = useState(false);
  const request = useRef<AbortController | null>(null); const composing = useRef(false);
  const input = useRef<HTMLInputElement>(null); const renewButton = useRef<HTMLButtonElement>(null);
  const renderedRequest = request.current;
  // 기능 : 오류 후 폼 안의 초점만 입력이나 재발급으로 복구하고 이미 옮긴 외부 초점은 보존한다.
  useEffect(function focusError() {
    if (!error) return;
    const active = document.activeElement;
    if (active === document.body || input.current?.form?.contains(active)) (challenge?.status === "expired" ? renewButton.current : input.current)?.focus({ preventScroll: true });
  }, [error, challenge?.status]);
  // 기능 : 새 도전·방문·범위에서는 이전 코드·조합·오류를 폐기한다.
  useEffect(function resetChallenge() { request.current = null; composing.current = false; setCode(""); setError(null); setPending(false); }, [challenge?.id, entry.lifetime]);
  // 기능 : 공급자나 화면 제거 뒤의 확인 결과를 폐기한다.
  useEffect(function disposeFactor() { return function abortOnLeave() { request.current?.abort(); }; }, []);
  // 기능 : 도전 부재도 현재 표시와 일치할 때만 허용하여 이전 취소가 새 도전을 폐기하지 못하게 한다.
  function isCurrentChallenge() { return entry.isCurrent() && store.getSnapshot().twoFactor === challenge; }
  // 기능 : 현재 도전의 진행 확인만 중단하고 입력을 보존한다.
  function cancelRequest() { if (!isCurrentChallenge()) return; request.current?.abort(); request.current = null; setPending(false); }
  // 기능 : 지금 표시한 확인 요청만 취소하고 같은 방문의 코드 입력을 보존한다.
  function cancel() { if (request.current === renderedRequest) cancelRequest(); }
  // 기능 : 코드 수정은 이전 확인을 취소하고 기존 숫자 입력 계약을 유지한다.
  function edit(value: string) { if (!isCurrentChallenge()) return; cancelRequest(); setCode(value.replace(/\D/g, "")); setError(null); }
  // 기능 : 기존 도전을 명시적으로 교체하고 이전 코드와 오류를 버린다.
  function renew() { if (!isCurrentChallenge()) return; cancelRequest(); store.renewFactor(); }
  // 기능 : 현재 도전만 만료시키고 진행 중 확인을 취소한다.
  function expire() { if (!isCurrentChallenge()) return; cancelRequest(); store.expireFactor(); }
  // 기능 : 선택한 도전의 입력과 복귀 의도를 고정해 실제 인증 없이 표본 코드를 확인한다.
  async function submit() {
    if (!isCurrentChallenge() || !challenge || challenge.status !== "valid" || request.current || composing.current) return;
    const controller = new AbortController(); request.current = controller; setPending(true); setError(null);
    const signal = AbortSignal.any([controller.signal, entry.lifetime.controller.signal]);
    try {
      const result = await store.verifyFactor(code, entry.revision, signal); const current = runtime.getSnapshot();
      if (controller.signal.aborted || !entry.isSameEntry() || current.revision !== result.committedRevision || current.session?.id !== result.account.id) return;
      setCode(""); void navigate(!result.account.setupComplete ? "/onboarding" + (result.returnTo === "/app" ? "" : "?returnTo=" + encodeURIComponent(result.returnTo)) : challenge.intent ? "/auth/continue" : result.returnTo, { replace: true, state: { authRevision: result.committedRevision, actorId: result.account.id } });
    } catch (failure) {
      if (!signal.aborted && entry.isCurrent() && store.getSnapshot().twoFactor?.id === challenge.id && !(failure instanceof DOMException && failure.name === "AbortError")) {
        const code = failure instanceof AuthFailure ? failure.code : "retry";
        setError(code === "factor-incorrect" || code === "factor-expired" ? code : "retry");
      }
    } finally { if (request.current === controller) { request.current = null; setPending(false); } }
  }
  return { challenge, code, error, pending, composing, input, renewButton, entry, isCurrentChallenge, edit, renew, expire, submit, cancel };
}
