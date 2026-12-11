import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useNavigationType, useSearchParams } from "react-router-dom";
import { previewReturnPath, usePreviewEnvironment } from "@/features/preview";
import { useCompanySetup } from "../data/company-context";
import { setupError } from "../model/company-types";
import type { SetupDraft, SetupStep } from "../model/company-types";
import { useSetupEntry, type SetupEntrySource } from "./use-setup-entry";

export type SetupEdit = Partial<SetupDraft> | ((draft: SetupDraft) => Partial<SetupDraft>);

// 기능 : 단계별 초안과 이력을 보존하며 현재 방문의 최종 저장과 명시적 복귀만 허용한다.
export function useOnboarding(source: SetupEntrySource) {
  const { state: preview, runtime } = usePreviewEnvironment(); const { store } = useCompanySetup(); const navigate = useNavigate(); const location = useLocation(); const [params] = useSearchParams();
  const entry = useSetupEntry(source); const navigationType = useNavigationType();
  const actorId = preview.session?.id; const workspaceId = preview.workspaceId; const revision = preview.revision;
  const scope = useMemo(() => actorId && workspaceId ? { actorId, workspaceId, revision } : null, [actorId, workspaceId, revision]);
  const returnTo = previewReturnPath(params.get("returnTo"));
  const returnState = !params.get("returnTo") || params.get("returnTo") === returnTo ? location.state : null;
  const draft = scope && runtime.getSnapshot().revision === revision ? store.draft(scope) : null;
  const firstInvalid = draft ? ([0, 1, 3, 4] as SetupStep[]).find(value => !!setupError(draft, value)) ?? 4 : 0;
  const allowed = Math.min(draft?.furthest ?? 0, firstInvalid);
  const rawStep = params.get("step"); const requested = rawStep !== null && /^[0-4]$/.test(rawStep) ? Number(rawStep) : rawStep === null && navigationType === "POP" ? 0 : draft?.step ?? 0;
  const candidate = Math.min(requested, allowed); const step = (candidate === 2 ? 3 : candidate) as SetupStep; const storedStep = draft?.step;
  const [error, setError] = useState(""); const [pending, setPending] = useState(false);
  const request = useRef<AbortController | null>(null); const composing = useRef(false); const restoreSubmitFocus = useRef(false);
  const renderedRequest = request.current;
  // 기능 : 폼이 소유한 초점만 이동시키고 사용자가 이미 선택한 외부 제어는 보존한다.
  function ownsFocus() { const active = document.activeElement; return active === document.body || active?.id === "main-content" || !!active?.closest(".setup-form"); }
  // 기능 : 현재 요청을 중단하고 제출 잠금을 풀되 설문 답변은 유지한다.
  function stopRequest() { request.current?.abort(); request.current = null; setPending(false); }
  // 기능 : 현재 취소 버튼이 소유한 요청만 취소하고 필요한 초점 복원을 예약한다.
  function cancel(restoreFocus = false) { if (!entry.isCurrent() || request.current !== renderedRequest) return; restoreSubmitFocus.current = restoreFocus && ownsFocus(); stopRequest(); }
  // 기능 : 새 방문은 저장·오류·조합 상태만 정리하고 동일 사용자 설문 초안을 유지한다.
  useEffect(function cancelPrevious() { request.current?.abort(); request.current = null; composing.current = false; restoreSubmitFocus.current = false; setPending(false); setError(""); return function abortOnLeave() { request.current?.abort(); }; }, [entry.lifetime]);
  // 기능 : 방문 가능한 단계와 URL을 일치시키며 유효한 query·hash·state를 보존한다.
  useEffect(function synchronizeStep() {
    if (!scope || !entry.isCurrent()) return;
    if (storedStep !== step) store.edit(scope, { step });
    const query = new URLSearchParams(params); if (step) query.set("step", String(step)); else query.delete("step");
    if (query.toString() !== params.toString()) void navigate({ pathname: location.pathname, search: query.size ? "?" + query : "", hash: location.hash }, { replace: true, state: location.state });
  }, [scope, entry, storedStep, step, store, params, location.pathname, location.hash, location.state, navigate]);
  // 기능 : 단계나 방문이 바뀌면 사라진 설문 제어의 초점을 새 질문으로 연결한다.
  useEffect(function focusStep() { if (entry.isCurrent() && ownsFocus()) document.querySelector<HTMLElement>(".setup-form h1")?.focus(); }, [step, entry]);
  // 기능 : 저장 중 취소 제어와 취소 후 제출 제어에 폼 내부 초점만 연결한다.
  useEffect(function focusPendingControl() {
    if (!entry.isCurrent() || !ownsFocus()) { restoreSubmitFocus.current = false; return; }
    if (pending) document.querySelector<HTMLButtonElement>(".setup-cancel")?.focus();
    else if (restoreSubmitFocus.current) { restoreSubmitFocus.current = false; document.querySelector<HTMLButtonElement>(".setup-next")?.focus(); }
  }, [pending, entry]);
  // 기능 : 현재 폼의 오류를 읽을 수 있게 하되 외부로 옮겨진 초점은 유지한다.
  useEffect(function focusFailure() { if (error && !pending && entry.isCurrent() && ownsFocus()) (document.querySelector<HTMLElement>(".setup-form [aria-invalid=true]") ?? document.getElementById("setup-error"))?.focus(); }, [error, pending, entry]);
  // 기능 : 최신 저장소 초안에 변경을 합쳐 연속 선택과 팀 이메일 편집의 이전 값을 보존한다.
  function edit(patch: SetupEdit) { if (!scope || !entry.isCurrent()) return; stopRequest(); setError(""); store.edit(scope, typeof patch === "function" ? patch(store.draft(scope)) : patch); }
  // 기능 : 단계와 새 방문을 함께 확정해 다음 화면의 첫 입력 유실을 막고 오래된 조작은 거부한다.
  function go(next: SetupStep) {
    if (!scope || !entry.isCurrent()) return;
    // 이유 : 미수록 설문을 새 화면으로 만들지 않고 확인된 앞뒤 단계만 연결한다.
    if (next === 2) next = step === 3 ? 1 : 3;
    stopRequest(); const latest = store.draft(scope); store.edit(scope, { step: next, furthest: Math.max(latest.furthest, next) as SetupStep });
    const query = new URLSearchParams(params); if (next) query.set("step", String(next)); else query.delete("step");
    if (returnTo !== "/app") query.set("returnTo", returnTo); else query.delete("returnTo");
    // 이유 : 저장소 알림이 다음 필드를 먼저 그려도 이전 방문의 취소된 핸들러로 첫 입력을 받지 않는다.
    void navigate({ pathname: location.pathname, search: query.size ? "?" + query : "", hash: location.hash }, { state: returnState, flushSync: true });
  }
  // 기능 : 현재 방문의 전체 답변을 한 번 저장하고 대시보드 진입에만 초기 표시 상태를 전달한다.
  async function next() {
    // 1. 렌더 이후 바뀐 이력과 범위를 확인하고 최신 답변으로 현재 단계를 검증한다.
    if (!scope || !entry.isCurrent() || request.current || composing.current) return;
    const latest = store.draft(scope); const message = setupError(latest, step); if (message) { setError(message); return; }
    if (step < 4) { go((step + 1) as SetupStep); return; }
    // 2. 저장 자체의 신호와 방문 수명을 결합하여 정리 전 이탈도 저장소에 전달한다.
    const controller = new AbortController(); request.current = controller; let completed = false; setPending(true); setError("");
    const signal = AbortSignal.any([controller.signal, entry.lifetime.controller.signal]);
    try {
      await store.finish(scope, signal);
      if (!signal.aborted && entry.isCurrent()) {
        completed = true;
        const dashboard = /^\/app\/*(?:[?#]|$)/i.test(returnTo);
        void navigate(returnTo, { replace: true, state: dashboard ? { ...returnState, setupJustCompleted: true } : returnState });
      }
    } catch (failure) { if (!signal.aborted && entry.isCurrent() && !(failure instanceof DOMException && failure.name === "AbortError")) setError(failure instanceof Error ? failure.message : "Unable to save setup."); }
    finally { if (request.current === controller) { request.current = null; if (!completed) setPending(false); } }
  }
  return { draft, step, scope, returnTo, returnState, error, pending, composing, edit, go, next, cancel, entry };
}
