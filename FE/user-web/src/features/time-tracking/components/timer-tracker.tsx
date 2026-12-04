import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { CirclePlay, Pause, Play, Trash2 } from "lucide-react";
import { projectDuration, useProjects } from "@/features/projects/data-access";
import { useTimer } from "../hooks/use-timer";
import { TimerFields } from "./timer-fields";
// 기능 : 닫기와 정지를 분리하고 실행 표시나 열린 팝오버에 필요한 프로젝트만 조회한다.
export function TimerTracker() {
  const timer = useTimer(); const location = useLocation(); const [openedAt, setOpenedAt] = useState<string | null>(null); const trigger = useRef<HTMLButtonElement>(null); const root = useRef<HTMLDivElement>(null); const open = openedAt === location.key; const projects = useProjects(open || !!timer.state.timer);
  // 기능 : 이전 이력으로 돌아와도 옛 팝오버가 재개되지 않도록 이동 시 열림 의도를 폐기한다.
  useEffect(function closeOnNavigation() { setOpenedAt(null); }, [location.key]);
  // 기능 : 외부 클릭은 팝오버만 닫고 실행 원본은 유지한다.
  useEffect(function outside() { if (!open) return; const close = (event: PointerEvent) => { if (event.target instanceof Node && !root.current?.contains(event.target)) setOpenedAt(null); }; document.addEventListener("pointerdown", close); return () => document.removeEventListener("pointerdown", close); }, [open]);
  return <div className="time-tracker" ref={root} onKeyDown={event => { if (event.key === "Escape" && !event.nativeEvent.isComposing && event.keyCode !== 229) { event.preventDefault(); setOpenedAt(null); trigger.current?.focus(); } }}>
    <button ref={trigger} type="button" className="app-track" aria-expanded={open} aria-controls="global-time-popover" onClick={() => setOpenedAt(open ? null : location.key)}>{timer.state.timer?.startedAt != null ? <span className="time-toolbar-pause"><Pause size={17} fill="currentColor" /></span> : <CirclePlay size={27} aria-hidden="true" />}<span>{timer.state.timer ? <>{projectDuration(timer.seconds)}<small>{projects.data?.find(project => project.id === timer.state.timer?.fields.projectId)?.name ?? "Select a project"}</small></> : "Track Time"}</span></button>
    {open && <TimerPopover key={location.key} />}
  </div>;
}
// 기능 : 실행·정지·완료의 개별 제어와 저장된 미청구 기록을 표시한다.
function TimerPopover() {
  const { store, state, scope, error, act, done, seconds } = useTimer(); const projects = useProjects(); const firstControl = useRef<HTMLButtonElement>(null); const composing = useRef(false);
  const active = state.timer; const running = active?.startedAt !== null && !!active;
  // 기능 : 팝오버를 열면 첫 실행 제어로 초점을 이동한다.
  useEffect(function focusTimer() { firstControl.current?.focus(); }, []);
  if (state.scenario === "denied") return <section id="global-time-popover" className="time-popover" aria-label="Time tracker"><p role="alert">Time tracking access restricted.</p></section>;
  return <section id="global-time-popover" className="time-popover" aria-label="Time tracker" onCompositionStart={() => { composing.current = true; }} onCompositionEnd={() => { composing.current = false; }} onKeyDown={event => { if (composing.current && event.key === "Escape") event.stopPropagation(); }}>
    <div className="time-clock"><span>{active ? running ? "Active Timer" : "Resume Timer" : "Start New Timer"}</span>{active && !running && <button type="button" className="time-done" disabled={state.pending} onClick={() => void done()}>{state.pending ? "Saving…" : "Done"}</button>}{active && <button type="button" className="time-discard" aria-label="Discard timer" onClick={() => act(() => store.discard(scope))}><Trash2 size={22} /></button>}<output className={running ? "is-running" : ""}>{projectDuration(seconds)}</output><button ref={firstControl} type="button" className={`time-play${running ? " is-running" : ""}`} disabled={state.pending} aria-label={active ? running ? "Pause timer" : "Resume timer" : "Start timer"} onClick={() => act(() => active ? running ? store.pause(scope) : store.resume(scope) : store.start(scope))}>{running ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}</button></div>
    {error && <p className="time-error" role="alert">{error}</p>}
    {state.notice && <p className="sr-only" role="status">{state.notice}</p>}
    {active ? <div className="time-form"><TimerFields fields={active.fields} disabled={state.pending} onChange={fields => act(() => store.update(scope, fields))} /></div> : <div className="time-unbilled">{projects.isPending ? <p role="status">Loading time entries…</p> : projects.error ? <p role="alert">{projects.error.message}<button type="button" onClick={() => void projects.refetch()}>Retry</button></p> : (projects.data ?? []).some(project => project.timeEntries.some(entry => entry.billable !== false && entry.billingStatus !== "billed")) ? (projects.data ?? []).flatMap(project => project.timeEntries.filter(entry => entry.billable !== false && entry.billingStatus !== "billed").map(entry => <div className="time-saved-row" key={entry.id} data-time-entry-id={entry.id}><time dateTime={entry.day}>{new Intl.DateTimeFormat("en-US", { month: "short", day: "2-digit", timeZone: "UTC" }).format(new Date(entry.day + "T00:00:00Z"))}</time><div><strong>{project.clientName}</strong><small>{project.name}</small>{entry.note && <small>{entry.note}</small>}</div><b>{projectDuration(entry.seconds)}</b></div>)) : <p className="time-empty">No unbilled hours have been added yet.</p>}</div>}
  </section>;
}
