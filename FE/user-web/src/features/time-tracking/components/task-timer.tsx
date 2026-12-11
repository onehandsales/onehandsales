import { useLocale } from "@/lib/i18n/use-locale";
import { Pause, Play } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { projectDuration } from "@/features/projects/data-access";
import { useTimer } from "../hooks/use-timer";
// 기능 : 작업 상세가 전역 타이머와 같은 실행 ID를 조작하고 기존 기록 합계와 실행 시간을 구분한다.
export function TaskTimer({ taskId, children, boundary, focusFallback }: { taskId: string; children?: ReactNode; boundary?: { isCurrent: () => boolean; signal: () => AbortSignal }; focusFallback?: () => HTMLElement | null }) {
  const { t, locale } = useLocale();
  const { store, state, scope, error, act, done, seconds, entry, isCurrentTimer } = useTimer(boundary); const active = state.timer?.fields.taskId === taskId ? state.timer : null; const running = active?.startedAt !== null && !!active;
  const primary = useRef<HTMLButtonElement>(null); const focusOwner = useRef<HTMLElement | null>(null); const removalFocus = useRef<HTMLElement | null>(null);
  const binding = useRef({ boundary, focusFallback, store }); binding.current = { boundary, focusFallback, store };
  // 기능 : 사라지는 완료·폐기 제어의 초점만 현재 실행 버튼으로 복구한다.
  useEffect(function restoreFocus() { if (active) removalFocus.current = null; if (!state.pending && focusOwner.current) { const owner = focusOwner.current; focusOwner.current = null; if (entry.isCurrent() && (!boundary || boundary.isCurrent()) && (document.activeElement === owner || document.activeElement === document.body)) { primary.current?.focus(); if (!active) removalFocus.current = primary.current; } } }, [state.pending, active, error, boundary, entry]);
  // 기능 : 첫 기록 저장으로 타이머 UI가 제거되면 현재 작업의 기록 버튼에 초점을 인계한다.
  useEffect(function bindFocus() { return function releaseFocus() { const owner = focusOwner.current ?? removalFocus.current; const saved = binding.current; if (!owner) return; queueMicrotask(function restore() { if (saved.boundary?.isCurrent() && !saved.store.getSnapshot().timer && (document.activeElement === owner || document.activeElement === document.body)) saved.focusFallback?.()?.focus(); }); }; }, []);
  // 기능 : 완료는 요청 시점 초점 소유자를 저장하고 기존 단일 저장 의도를 사용한다.
  function finish() { if (!isCurrentTimer() || state.pending || store.getSnapshot().pending) return; focusOwner.current = document.activeElement instanceof HTMLElement ? document.activeElement : null; void done(); }
  // 기능 : 폐기는 진행 중 저장도 취소하되 제거되는 제어의 초점만 복구한다.
  function discard() { if (boundary && !boundary.isCurrent()) return; focusOwner.current = document.activeElement instanceof HTMLElement ? document.activeElement : null; if (!act(() => store.discard(scope), true)) focusOwner.current = null; }
  return <div className="task-timer"><button ref={primary} type="button" disabled={state.pending || !!state.timer && !active || state.scenario === "denied"} aria-label={t({ key: active ? running ? "taskDetail.pauseTimer" : "taskDetail.resumeTimer" : "taskDetail.startTimer" })} className={running ? "is-running" : ""} onClick={() => act(() => active ? running ? store.pause(scope) : store.resume(scope) : store.start(scope, taskId))}>{running ? <Pause size={18} fill="currentColor" /> : <Play size={16} fill="currentColor" />}</button>{active ? <output>{projectDuration(seconds)}</output> : children}{active && !running && <><button type="button" disabled={state.pending} onClick={finish}>{t({ key: state.pending ? "taskDetail.savingTimer" : "taskDetail.finishTimer" })}</button><button type="button" onClick={discard}>{t({ key: "taskDetail.discardTimer" })}</button></>}{error && <p role="alert">{error === "Track at least one second before saving." ? t({ key: "taskDetail.timerMinimum" }) : locale === "en" ? error : t({ key: "common.errorMessage" })}</p>}</div>;
}
