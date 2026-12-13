import { AuthFailure } from "../model/auth-error";
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useMockAuth } from "../data/auth-context";
import { authReturnQuery, usePreviewEnvironment } from "@/features/preview";
import { useAuthEntry, type AuthEntrySource } from "./use-auth-entry";

// 기능 : 같은 링크의 비밀 초안은 보존하고 교체·만료·이탈한 저장과 오래된 이벤트를 차단한다.
export function useNewPassword(source: AuthEntrySource) {
  const { store, state } = useMockAuth(); const { runtime } = usePreviewEnvironment(); const entry = useAuthEntry(source);
  const location = useLocation(); const navigate = useNavigate();
  const [password, setPassword] = useState(""); const [error, setError] = useState<"weak-password" | "retry" | null>(null); const [pending, setPending] = useState(false);
  const request = useRef<AbortController | null>(null); const composing = useRef(false); const mounted = useRef(false);
  const challenge = state.resetChallenge;
  const linkId = typeof location.state?.resetChallengeId === "string" ? location.state.resetChallengeId : undefined;
  const valid = challenge?.id === linkId && challenge?.status === "valid" && !!challenge.actorId && challenge.revision === entry.revision;
  const draftScope = JSON.stringify([entry.revision, challenge?.id, challenge?.status, linkId]);
  const previousScope = useRef(draftScope); const renderedRequest = request.current;
  // 기능 : 현재 도전과 실제 이력이 모두 일치하는 조작만 허용한다.
  function isCurrentChallenge() { return entry.isCurrent() && store.getSnapshot().resetChallenge === challenge; }
  // 기능 : 현재 입력 편집이나 취소가 소유한 저장만 중단한다.
  function stopRequest() { request.current?.abort(); request.current = null; setPending(false); }
  // 기능 : 이전 취소 버튼이 같은 방문에서 시작한 새 저장을 중단하지 못하게 한다.
  function cancel() { if (!isCurrentChallenge() || request.current !== renderedRequest) return; stopRequest(); }
  // 기능 : 새 이력은 진행 저장과 조합 잠금을 정리하되 같은 링크의 초안은 유지한다.
  useEffect(function cancelEntry() { request.current = null; composing.current = false; setPending(false); }, [entry.lifetime]);
  // 기능 : 다른 링크·사용자·유효 상태로 바뀌면 비밀번호와 오류를 폐기한다.
  useEffect(function clearLinkDraft() {
    if (previousScope.current !== draftScope && !valid && document.activeElement === document.body) document.querySelector<HTMLElement>("[data-reset-unavailable]")?.focus();
    request.current = null; setPending(false); setPassword(""); setError(null); composing.current = false; previousScope.current = draftScope;
  }, [draftScope, valid]);
  // 기능 : 공급자나 화면 제거 뒤에는 이전 저장의 완료 이동을 폐기한다.
  useEffect(function disposeSave() { mounted.current = true; return function abortOnLeave() { mounted.current = false; request.current?.abort(); }; }, []);
  // 기능 : 비활성 필드가 다시 열리면 오류 초점을 복원하되 외부 제어의 초점은 보존한다.
  useEffect(function focusValidationFailure() {
    if (error !== "weak-password" || pending) return;
    const active = document.activeElement;
    if (active === document.body || active?.matches("#main-content, .auth-reset-cancel") || active?.closest(".auth-reset form")) document.getElementById("new-password")?.focus();
  }, [error, pending]);
  // 기능 : 현재 링크의 입력만 편집하고 원본의 강도 오류는 다음 제출까지 유지한다.
  function edit(value: string) { if (!isCurrentChallenge() || !valid) return; stopRequest(); setPassword(value); if (error !== "weak-password") setError(null); }
  // 기능 : 현재 화면에 표시한 도전만 만료시켜 교체된 링크의 상태를 보존한다.
  function expire() { if (isCurrentChallenge() && valid) store.expireReset(); }
  // 기능 : 도전과 입력을 고정해 저장하고 자신의 성공 전환만 빈 로그인으로 연결한다.
  async function submit() {
    if (!isCurrentChallenge() || request.current || composing.current || !valid || !challenge) return;
    const controller = new AbortController(); const link = new AbortController(); request.current = controller; setPending(true); setError(null);
    // 기능 : 도전 교체·만료를 렌더 정리 전에 감지해 취소된 저장의 일회 실패 소비를 막는다.
    function invalidateLink() { if (store.getSnapshot().resetChallenge !== challenge) link.abort(); }
    const release = store.subscribe(invalidateLink);
    const signal = AbortSignal.any([controller.signal, link.signal, entry.lifetime.controller.signal]);
    try {
      const committedRevision = await store.resetPassword(challenge.id, password, entry.revision, signal);
      const current = runtime.getSnapshot(); const saved = store.getSnapshot().resetChallenge;
      // 이유 : 저장 자체의 used 전환·세션 해제는 허용하지만 수동 취소·이력 이탈·외부 범위 변경은 거부한다.
      if (mounted.current && !controller.signal.aborted && entry.isSameEntry() && current.revision === committedRevision && !current.session && saved?.id === challenge.id && saved.status === "used") {
        setPassword(""); void navigate("/login" + authReturnQuery(location.search), { replace: true, state: { ...location.state, resetCompleted: true } });
      }
    } catch (failure) {
      if (!signal.aborted && isCurrentChallenge() && !(failure instanceof DOMException && failure.name === "AbortError")) {
        const weak = failure instanceof AuthFailure && failure.code === "weak-password";
        setError(weak ? "weak-password" : "retry");
        if (weak) setPassword("");
      }
    } finally { release(); if (request.current === controller) { request.current = null; setPending(false); } }
  }
  const visible = previousScope.current === draftScope;
  return { password: visible ? password : "", error: visible ? error : null, pending: visible && pending, composing, edit, submit, cancel, valid, challenge, expire, entry, isCurrentChallenge };
}
