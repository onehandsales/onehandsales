import { useLocale } from "@/lib/i18n/use-locale";
import { useEffect, useRef, useState } from "react";
import { CirclePlay, Pause, Play, Trash2, MessageSquare } from "lucide-react";
import { projectDuration, useProjects } from "@/features/projects/data-access";
import { useTimer } from "../hooks/use-timer";
import { TimerFields } from "./timer-fields";
import { TimePanelContext } from "../model/time-entry-context";
import { useTimeReadRetry } from "../hooks/use-time-read-retry";
import { useTimeComposition } from "../hooks/use-time-composition";
// 기능 : 닫기와 정지를 분리하고 실행 표시나 열린 팝오버에 필요한 프로젝트만 조회한다.
export function TimerTracker() {
  const { t } = useLocale();
  const timer = useTimer(); const entry = timer.entry;
  const [opening, setOpening] = useState<{ key: string; id: number; controller: AbortController } | null>(null);
  const opened = useRef<typeof opening>(null); const sequence = useRef(0);
  const trigger = useRef<HTMLButtonElement>(null); const root = useRef<HTMLDivElement>(null); const open = !!opening && opening.key === entry.key; const projects = useProjects(open || !!timer.state.timer);
  // 기능 : 이전 이력으로 돌아와도 옛 팝오버가 재개되지 않도록 이동 시 열림 의도를 폐기한다.
  useEffect(function closeOnNavigation() { if (opened.current?.key !== entry.key) { opened.current?.controller.abort(); opened.current = null; setOpening(null); } return () => { opened.current?.controller.abort(); opened.current = null; }; }, [entry.key]);
  // 기능 : 렌더 이전 연속 토글도 독립 처리하고 닫힌 팝오버의 저장을 즉시 중단한다.
  function toggle() { if (!entry.isCurrent()) return; if (opened.current) { opened.current.controller.abort(); opened.current = null; setOpening(null); } else { const next = { key: entry.key, id: ++sequence.current, controller: new AbortController() }; opened.current = next; setOpening(next); } }
  // 기능 : 이전 닫기 이벤트가 재열린 팝오버를 닫거나 외부 초점을 빼앗지 못하게 한다.
  function close() { if (!entry.isCurrent() || !opening || opened.current !== opening) return false; opening.controller.abort(); opened.current = null; setOpening(null); return true; }
  // 기능 : 외부 클릭은 팝오버만 닫고 실행 원본은 유지한다.
  useEffect(function outside() { if (!open) return; const outside = (event: PointerEvent) => { if (event.target instanceof Node && !root.current?.contains(event.target) && entry.isCurrent() && opened.current === opening) { opening?.controller.abort(); opened.current = null; setOpening(null); } }; document.addEventListener("pointerdown", outside); return () => document.removeEventListener("pointerdown", outside); }, [open, opening, entry]);
  return <div className="time-tracker" ref={root} onKeyDown={event => { if (event.key === "Escape" && !event.nativeEvent.isComposing && event.keyCode !== 229 && close()) { event.preventDefault(); trigger.current?.focus(); } }}>
    <button ref={trigger} type="button" className="app-track" aria-expanded={open} aria-controls="global-time-popover" onClick={toggle}>{timer.state.timer?.startedAt != null ? <span className="time-toolbar-pause"><Pause size={17} fill="currentColor" /></span> : <CirclePlay size={27} aria-hidden="true" />}<span>{timer.state.timer ? <>{projectDuration(timer.seconds)}<small>{projects.data?.find(project => project.id === timer.state.timer?.fields.projectId)?.name ?? t({ key: "nav.selectProject" })}</small></> : t({ key: "nav.trackTime" })}</span></button>
    {open && opening && <TimePanelContext.Provider value={{ isCurrent: () => entry.isCurrent() && opened.current === opening && !opening.controller.signal.aborted, signal: opening.controller.signal }}><TimerPopover key={opening.id} /></TimePanelContext.Provider>}
  </div>;
}
// 기능 : 실행·정지·완료의 개별 제어와 저장된 미청구 기록을 표시한다.
function TimerPopover() {
  const { store, state, scope, error, act, change, done, seconds, entry, isCurrentTimer } = useTimer(); const projects = useProjects(); const retry = useTimeReadRetry([projects]); const firstControl = useRef<HTMLButtonElement>(null); const composition = useTimeComposition(entry.key, entry.isCurrent);
  const active = state.timer; const running = active?.startedAt !== null && !!active;
  const completionFocus = useRef<HTMLElement | null>(null);
  // 기능 : 완료·오류로 제어가 바뀌면 그 제어가 소유했던 초점만 복구한다.
  useEffect(function restoreCompletionFocus() { if (!state.pending && completionFocus.current) { const previous = completionFocus.current; completionFocus.current = null; if (entry.isCurrent() && (document.activeElement === previous || document.activeElement === document.body)) { if (previous.isConnected) previous.focus(); else firstControl.current?.focus(); } } }, [state.pending, active, error, entry]);
  // 기능 : 완료를 누른 제어의 초점 소유권을 저장하여 외부 제어로 옮긴 초점을 보존한다.
  function finish() { if (!isCurrentTimer() || store.getSnapshot().pending) return; completionFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null; void done(); }
  // 기능 : 팝오버를 열면 첫 실행 제어로 초점을 이동한다.
  const focused = useRef<string | null>(null);
  useEffect(function focusTimer() { if (focused.current !== entry.key && entry.isCurrent()) { focused.current = entry.key; firstControl.current?.focus(); } }, [entry]);
  if (state.scenario === "denied") return <section id="global-time-popover" className="time-popover" aria-label="Time tracker"><p role="alert">Time tracking access restricted.</p></section>;
  return <section id="global-time-popover" className="time-popover" aria-label="Time tracker" onCompositionStart={composition.start} onCompositionEnd={composition.end} onBlur={composition.clear} onKeyDown={event => { if (composition.blocked() && ["Enter", "Escape"].includes(event.key)) { event.preventDefault(); event.stopPropagation(); } }}>
    <div className="time-clock"><span>{active ? running ? "Active Timer" : "Resume Timer" : "Start New Timer"}</span>{active && !running && <button type="button" className="time-done" disabled={state.pending} onClick={finish}>{state.pending ? "Saving…" : "Done"}</button>}{active && <button type="button" className="time-discard" aria-label="Discard timer" onClick={() => act(() => store.discard(scope), true)}><Trash2 size={22} /></button>}<output className={running ? "is-running" : ""}>{projectDuration(seconds)}</output><button ref={firstControl} type="button" className={`time-play${running ? " is-running" : ""}`} disabled={state.pending} aria-label={active ? running ? "Pause timer" : "Resume timer" : "Start timer"} onClick={() => act(() => active ? running ? store.pause(scope) : store.resume(scope) : store.start(scope))}>{running ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}</button></div>
    {error && <p className="time-error" role="alert">{error}</p>}
    {state.notice && <p className="sr-only" role="status">{state.notice}</p>}
    {active ? <div className="time-form"><TimerFields key={entry.key + active.id} fields={active.fields} disabled={state.pending} onChange={change} /></div> : <div className="time-unbilled">{projects.isPending ? <p role="status">Loading time entries…</p> : projects.error ? <p role="alert">{projects.error.message}<button type="button" onClick={retry}>Retry</button></p> : (projects.data ?? []).some(project => project.timeEntries.some(entry => entry.billable !== false && entry.billingStatus !== "billed")) ? (projects.data ?? []).flatMap(project => project.timeEntries.filter(entry => entry.billable !== false && entry.billingStatus !== "billed").map(entry => <div className="time-saved-row" key={entry.id} data-time-entry-id={entry.id}><time dateTime={entry.day}><span>{new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" }).format(new Date(entry.day + "T00:00:00Z"))}</span><strong>{entry.day.slice(8)}</strong></time><div><strong>{project.clientName}</strong><small>{project.name}</small>{entry.note && <small className="time-saved-note"><MessageSquare size={12} aria-hidden="true" />{entry.note}</small>}</div><b>{projectDuration(entry.seconds)}</b></div>)) : <p className="time-empty">No unbilled hours have been added yet.</p>}</div>}
  </section>;
}
