import { useEffect, useRef, useState } from "react";
import { useMockAuth } from "../data/auth-context";
import { useAuthEntry, type AuthEntrySource } from "./use-auth-entry";

type ResetIssue = { field: "email" | "captcha" | "form"; message: string };

// 기능 : 현재 방문의 복구 요청만 허용하고 같은 화면의 초안과 다른 사용자 범위를 구분한다.
export function useResetRequest(source: AuthEntrySource) {
  const { store, state } = useMockAuth(); const entry = useAuthEntry(source);
  const challenge = state.resetChallenge;
  const [email, setEmail] = useState(challenge?.status !== "used" ? challenge?.email ?? "" : "");
  const [captcha, setCaptcha] = useState(false); const [sent, setSent] = useState(!!challenge && challenge.status !== "used");
  const [issue, setIssue] = useState<ResetIssue | null>(null); const [pending, setPending] = useState(false);
  const request = useRef<AbortController | null>(null); const composing = useRef(false); const previousRevision = useRef(entry.revision);
  const transitionFocus = useRef<{ target: "receipt" | "email"; signal: AbortSignal } | null>(null);
  const renderedRequest = request.current;
  // 기능 : 같은 방문에서도 교체된 도전의 이전 링크와 취소 제어를 거부한다.
  function isCurrentChallenge() { return entry.isCurrent() && store.getSnapshot().resetChallenge === challenge; }
  // 기능 : 입력 편집이나 현재 취소가 소유한 요청을 중단하고 제출 잠금을 해제한다.
  function stopRequest() { request.current?.abort(); request.current = null; setPending(false); }
  // 기능 : 현재 렌더의 취소 제어만 해당 요청을 중단하고 재실행 잠금을 푼다.
  function cancel() { if (!entry.isCurrent() || request.current !== renderedRequest) return; stopRequest(); }
  // 기능 : 새 방문은 요청과 조합 잠금만 정리하여 같은 사용자 이메일 초안은 보존한다.
  useEffect(function cancelEntry() { request.current = null; transitionFocus.current = null; composing.current = false; setPending(false); }, [entry.lifetime]);
  // 기능 : 다른 사용자 범위에서는 이전 이메일과 체크 및 발송 안내를 폐기한다.
  useEffect(function clearScope() {
    if (previousRevision.current !== entry.revision) { setEmail(""); setCaptcha(false); setSent(false); setIssue(null); }
    previousRevision.current = entry.revision;
  }, [entry.revision]);
  // 기능 : 공급자나 화면이 제거되면 남은 요청을 중단한다.
  useEffect(function disposeRequest() { return function abortOnLeave() { request.current?.abort(); }; }, []);
  // 기능 : 상태 전환으로 제거될 제어에 있던 초점만 현재 방문의 복원 대상으로 예약한다.
  function planTransitionFocus(target: "receipt" | "email") {
    const active = document.activeElement;
    const owned = target === "receipt" ? active?.closest(".auth-reset form") || active?.matches(".auth-reset-cancel") : active?.id === "reset-another-request";
    transitionFocus.current = active === document.body || owned ? { target, signal: entry.lifetime.controller.signal } : null;
  }
  // 기능 : 요청 안내와 이메일 입력 사이에서 유실된 초점만 복구하고 새 이력이나 외부 초점은 보존한다.
  useEffect(function focusTransition() {
    const intent = transitionFocus.current; transitionFocus.current = null;
    if (!intent || intent.signal.aborted || document.activeElement !== document.body) return;
    document.querySelector<HTMLElement>(intent.target === "receipt" ? ".auth-reset-message" : "#reset-email")?.focus({ preventScroll: true });
  }, [sent, entry.lifetime]);
  // 기능 : 오류 입력에 초점을 주되 이미 다른 링크로 옮긴 초점은 보존한다.
  useEffect(function focusInvalidField() {
    if (!issue || issue.field === "form") return;
    const active = document.activeElement;
    if (active !== document.body && !active?.matches("#main-content") && !active?.closest(".auth-reset form")) return;
    document.querySelector<HTMLInputElement>(issue.field === "email" ? "#reset-email" : ".auth-reset input[type=checkbox]")?.focus();
  }, [issue]);
  // 기능 : 현재 방문에서 이메일을 수정하면 이전 제출과 해당 오류만 무효화한다.
  function edit(value: string) { if (!entry.isCurrent()) return; stopRequest(); setEmail(value); setIssue(current => current?.field === "email" || current?.field === "form" ? null : current); }
  // 기능 : 현재 방문에서 로컬 체크를 수정하면 이전 제출과 해당 오류만 무효화한다.
  function editCaptcha(value: boolean) { if (!entry.isCurrent()) return; stopRequest(); setCaptcha(value); setIssue(current => current?.field === "captcha" || current?.field === "form" ? null : current); }
  // 기능 : 제출 시점 입력으로 로컬 요청을 만들고 현재 방문에 속한 결과만 표시한다.
  async function submit() {
    if (!entry.isCurrent() || request.current || composing.current) return;
    setIssue(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || email.length > 256) { setIssue({ field: "email", message: "Enter a valid email address." }); return; }
    if (!captcha) { setIssue({ field: "captcha", message: "Complete the local preview check." }); return; }
    const controller = new AbortController(); request.current = controller; setPending(true);
    const signal = AbortSignal.any([controller.signal, entry.lifetime.controller.signal]);
    try {
      const result = await store.requestReset(email, captcha, entry.revision, signal);
      if (!signal.aborted && entry.isCurrent() && store.getSnapshot().resetChallenge === result) { planTransitionFocus("receipt"); setSent(true); setCaptcha(false); }
    } catch (failure) {
      if (!signal.aborted && entry.isCurrent() && !(failure instanceof DOMException && failure.name === "AbortError")) setIssue({ field: "form", message: failure instanceof Error ? failure.message : "Unable to prepare the local request." });
    } finally { if (request.current === controller) { request.current = null; setPending(false); } }
  }
  // 기능 : 현재 안내의 도전만 폐기하고 실제 재발송과 구분된 새 요청 입력을 연다.
  function restart() { if (!isCurrentChallenge()) return; planTransitionFocus("email"); cancel(); store.cancelReset(); setSent(false); setCaptcha(false); setIssue(null); }
  const visible = previousRevision.current === entry.revision;
  return { email: visible ? email : "", captcha: visible && captcha, sent: visible && sent, issue: visible ? issue : null, pending: visible && pending, composing, edit, editCaptcha, submit, cancel, restart, challenge, entry, isCurrentChallenge };
}
