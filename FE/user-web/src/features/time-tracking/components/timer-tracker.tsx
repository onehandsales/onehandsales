import { useLocale } from "@/lib/i18n/use-locale";
import { formatDateOnly } from "@/lib/i18n/formatters";
import { Button } from "@/components/ui/button";
import { useEffect, useRef, useState } from "react";
import { Timer, Pause, Play, Trash2, MessageSquare } from "lucide-react";
import { projectDuration, useProjects } from "@/features/projects/data-access";
import { useTimer } from "../hooks/use-timer";
import { TimerFields } from "./timer-fields";
import { TimePanelContext } from "../model/time-entry-context";
import { useTimeReadRetry } from "../hooks/use-time-read-retry";
import { useTimeComposition } from "../hooks/use-time-composition";
import { timeErrorMessage } from "./time-error-message";

const noticeKeys = { saved: "taskDetail.savedTime", taskRemoved: "time.taskRemoved", accessLost: "time.accessLost" } as const;

// 기능 : 닫기와 정지를 분리하고 실행 표시나 열린 패널에 필요한 프로젝트만 조회한다.
export function TimerTracker() {
  const { t } = useLocale();
  const timer = useTimer();
  const entry = timer.entry;
  const [opening, setOpening] = useState<{ key: string; id: number; controller: AbortController } | null>(null);
  const opened = useRef<typeof opening>(null);
  const sequence = useRef(0);
  const trigger = useRef<HTMLButtonElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const open = !!opening && opening.key === entry.key;
  const active = timer.state.timer;
  const running = active?.startedAt != null;
  const projects = useProjects(open || !!active);
  const projectName = projects.data?.find(project => project.id === active?.fields.projectId)?.name;

  // 기능 : 이전 이력으로 돌아와도 옛 패널이 재개되지 않도록 이동 시 열림 의도를 폐기한다.
  useEffect(function closeOnNavigation() {
    if (opened.current?.key !== entry.key) {
      opened.current?.controller.abort();
      opened.current = null;
      setOpening(null);
    }
    return () => { opened.current?.controller.abort(); opened.current = null; };
  }, [entry.key]);

  // 기능 : 같은 방문의 열린 패널만 닫고 저장 요청을 즉시 중단한다.
  function close() {
    if (!entry.isCurrent() || !opening || opened.current !== opening) return false;
    opening.controller.abort();
    opened.current = null;
    setOpening(null);
    return true;
  }

  // 기능 : 렌더 이전 연속 토글도 실행 타이머와 분리해서 처리한다.
  function toggle() {
    if (!entry.isCurrent()) return;
    if (opened.current) {
      opened.current.controller.abort();
      opened.current = null;
      setOpening(null);
      return;
    }
    const next = { key: entry.key, id: ++sequence.current, controller: new AbortController() };
    opened.current = next;
    setOpening(next);
  }

  // 기능 : 외부 클릭은 패널만 닫고 실행 원본과 바깥 초점을 유지한다.
  useEffect(function outside() {
    if (!open || !opening) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!(event.target instanceof Node) || root.current?.contains(event.target) || !entry.isCurrent() || opened.current !== opening) return;
      opening.controller.abort();
      opened.current = null;
      setOpening(null);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open, opening, entry]);

  return <div className="time-tracker" ref={root} onKeyDown={event => {
    if (event.key === "Escape" && !event.nativeEvent.isComposing && event.keyCode !== 229 && close()) {
      event.preventDefault();
      trigger.current?.focus();
    }
  }}>
    <button ref={trigger} type="button" className="app-track" aria-expanded={open} aria-controls={open ? "global-time-popover" : undefined} onClick={toggle}>
      <Timer size={24} aria-hidden="true" />
      {active && <span className="sr-only">{t({ key: running ? "time.running" : "time.paused" })}</span>}
      <span>{active ? <>{projectDuration(timer.seconds)}{projectName && <small>{projectName}</small>}</> : t({ key: "nav.trackTime" })}</span>
      {running && <span className="time-running-dot" aria-hidden="true" />}
    </button>
    {open && opening && <TimePanelContext.Provider value={{ isCurrent: () => entry.isCurrent() && opened.current === opening && !opening.controller.signal.aborted, signal: opening.controller.signal }}>
      <TimerPopover key={opening.id} onClose={() => { if (close()) trigger.current?.focus(); }} />
    </TimePanelContext.Provider>}
  </div>;
}

// 기능 : 현재 실행의 상태·조작·입력을 묶어 표시하고 새 기록과 미청구 기록을 구분한다.
function TimerPopover({ onClose }: { onClose: () => void }) {
  const { t, locale } = useLocale();
  const { store, state, scope, failure, act, change, done, seconds, entry, isCurrentTimer } = useTimer();
  const projects = useProjects();
  const retry = useTimeReadRetry([projects]);
  const firstControl = useRef<HTMLButtonElement>(null);
  const closeControl = useRef<HTMLButtonElement>(null);
  const composition = useTimeComposition(entry.key, entry.isCurrent);
  const active = state.timer;
  const running = active?.startedAt != null;
  const action = t({ key: active ? running ? "time.pause" : "time.resume" : "time.start" });
  const completionFocus = useRef<HTMLElement | null>(null);
  const focused = useRef<string | null>(null);
  const unbilled = (projects.data ?? []).flatMap(project => project.timeEntries
    .filter(row => row.billable !== false && row.billingStatus !== "billed")
    .map(row => ({ ...row, projectName: project.name, clientName: project.clientName })));

  // 기능 : 완료·실패·폐기 뒤 사라진 제어가 소유하던 초점만 복구한다.
  useEffect(function restoreCompletionFocus() {
    if (state.pending || !completionFocus.current) return;
    const previous = completionFocus.current;
    completionFocus.current = null;
    if (entry.isCurrent() && (document.activeElement === previous || document.activeElement === document.body)) {
      if (previous.isConnected) previous.focus();
      else firstControl.current?.focus();
    }
  }, [state.pending, active, failure, entry]);

  // 기능 : 열린 패널의 첫 실행 제어에 초점을 두고 제한 상태에서는 닫기를 선택한다.
  useEffect(function focusTimer() {
    if (focused.current === entry.key || !entry.isCurrent()) return;
    focused.current = entry.key;
    (firstControl.current ?? closeControl.current)?.focus();
  }, [entry]);

  // 기능 : 동일한 실행의 저장만 시작하고 저장 버튼의 초점 복귀점을 기록한다.
  function finish() {
    if (!isCurrentTimer() || store.getSnapshot().pending) return;
    completionFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    void done();
  }

  // 기능 : 폐기 시 진행 중인 저장을 무효화하고 사라진 제어의 초점을 옮긴다.
  function discard() {
    completionFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!act(() => store.discard(scope), true)) completionFocus.current = null;
  }

  return <section id="global-time-popover" className="time-popover" aria-labelledby="global-time-heading" onCompositionStart={composition.start}
    onCompositionEnd={composition.end} onBlur={composition.clear} onKeyDown={event => {
      if (composition.blocked() && ["Enter", "Escape"].includes(event.key)) { event.preventDefault(); event.stopPropagation(); }
    }}>
    <header className="time-popover-heading">
      <h2 id="global-time-heading">{t({ key: "time.tracker" })}</h2>
      <Button ref={closeControl} variant="quiet" onClick={onClose}>{t({ key: "dialog.close" })}</Button>
    </header>
    {state.scenario === "denied" ? <p className="time-error" role="alert">{t({ key: "taskDetail.timerAccess" })}</p> : <>
      <div className="time-clock">
        <span>{t({ key: active ? running ? "time.running" : "time.paused" : "time.idle" })}</span>
        <output aria-live="off" className={running ? "is-running" : ""}>{projectDuration(seconds)}</output>
        <div className="time-clock-actions">
          <Button ref={firstControl} className="time-play" variant={running ? "secondary" : "primary"} aria-label={action} disabled={state.pending}
            onClick={() => act(() => active ? running ? store.pause(scope) : store.resume(scope) : store.start(scope))}>
            {running ? <Pause size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}
            {action}
          </Button>
          {active && !running && <Button className="time-done" pending={state.pending} pendingLabel={{ key: "common.saving" }} onClick={finish}>
            {t({ key: "taskDetail.finishTimer" })}
          </Button>}
          {active && <Button variant="quiet" className="time-discard" aria-label={t({ key: "time.discard" })} onClick={discard}>
            <Trash2 size={18} aria-hidden="true" />
          </Button>}
        </div>
      </div>
      {failure && <p className="time-error" role="alert">{t(timeErrorMessage(failure))}</p>}
      {state.notice && <p className="time-success" role="status">{t({ key: noticeKeys[state.notice] })}</p>}
      {active ? <div className="time-form"><TimerFields key={active.id} fields={active.fields} disabled={state.pending} onChange={change} /></div> :
        <div className="time-unbilled">
          <h3>{t({ key: "time.unbilledRecent" })}</h3>
          {projects.isPending ? <p role="status">{t({ key: "common.loading" })}</p> :
            projects.isError ? <div role="alert"><p>{t({ key: "common.errorMessage" })}</p><Button variant="secondary" onClick={retry}>{t({ key: "common.retry" })}</Button></div> :
              unbilled.length ? <ul>{unbilled.map(row => <li className="time-saved-row" key={row.id} data-time-entry-id={row.id}>
                <time dateTime={row.day}>{formatDateOnly(locale, row.day, { month: "short", day: "numeric" })}</time>
                <div><strong>{row.projectName}</strong><small>{row.clientName}</small>
                  {row.note && <small className="time-saved-note"><MessageSquare size={12} aria-hidden="true" />{row.note}</small>}
                </div>
                <b>{projectDuration(row.seconds)}</b>
              </li>)}</ul> : <p className="time-empty">{t({ key: "time.noUnbilled" })}</p>}
        </div>}
    </>}
  </section>;
}
