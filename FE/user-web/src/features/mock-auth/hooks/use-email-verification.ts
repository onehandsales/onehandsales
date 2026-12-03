import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { authReturnQuery, usePreviewEnvironment } from "@/features/preview";
import { useMockAuth } from "../data/auth-context";
import { useAuthEntry, type AuthEntrySource } from "./use-auth-entry";

// 기능 : 가입의 선택된 메일 도전만 현재 방문에서 확인하고 취소·만료·범위 변경을 격리한다.
export function useEmailVerification(source: AuthEntrySource) {
  const { runtime } = usePreviewEnvironment(); const { store, state } = useMockAuth();
  const entry = useAuthEntry(source); const location = useLocation(); const navigate = useNavigate();
  const challenge = state.emailChallenge; const request = useRef<AbortController | null>(null);
  const [pending, setPending] = useState(false); const [error, setError] = useState("");
  // 기능 : 새 방문·범위의 진행 표시와 오류를 초기화하고 이전 요청은 해당 수명 신호로 중단한다.
  useEffect(function resetAttempt() { request.current = null; setPending(false); setError(""); }, [entry.lifetime]);
  // 기능 : 실제 화면 제거 시 정상 성공 예외를 포함한 이전 완료 이동도 취소한다.
  useEffect(function disposeVerification() { return function cancelOnLeave() { request.current?.abort(); }; }, []);
  // 기능 : 현재 도전 ID와 수명이 모두 일치할 때만 샘플 이메일을 확인한다.
  async function confirm() {
    if (!entry.isCurrent() || !challenge || challenge !== store.getSnapshot().emailChallenge || request.current) return;
    const controller = new AbortController(); request.current = controller; setPending(true); setError("");
    const signal = AbortSignal.any([controller.signal, entry.lifetime.controller.signal]);
    try {
      const account = await store.verifyEmail(challenge.id, entry.revision, signal);
      // 이유 : 확인 성공의 단일 세션 전환만 허용하고 외부 범위 변경·이탈 뒤 완료 이동은 버린다.
      const current = runtime.getSnapshot();
      if (!controller.signal.aborted && entry.isSameEntry() && current.session?.id === account.id && current.revision === entry.revision + 1) {
        void navigate("/onboarding" + authReturnQuery(location.search), { replace: true });
      }
    } catch (failure) {
      if (!signal.aborted && entry.isCurrent() && !(failure instanceof DOMException && failure.name === "AbortError")) setError(failure instanceof Error ? failure.message : "Unable to verify.");
    } finally { if (request.current === controller) { request.current = null; setPending(false); } }
  }
  // 기능 : 이전 화면의 만료 이벤트가 다른 가입의 새 도전을 만료시키지 못하게 한다.
  function expire() { if (entry.isCurrent() && challenge === store.getSnapshot().emailChallenge && !request.current) store.expireEmailChallenge(); }
  // 기능 : 명시적 복귀 전에 지연 확인을 중단하고 새 방문에서는 이전 취소를 무시한다.
  function cancel() { if (!entry.isCurrent()) return false; request.current?.abort(); request.current = null; return true; }
  return { challenge, email: challenge ? store.getAccount(challenge.actorId)?.email : undefined, pending, error, confirm, expire, cancel };
}
