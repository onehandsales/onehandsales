import { useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { CalendarDays, Check } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { useScheduling } from "../hooks/use-scheduling";
import { useSchedulingMutation } from "../hooks/use-scheduling-mutation";
import { EventTypeEditor } from "./event-type-editor";
import { CalendarConnection } from "./calendar-connection";
import type { SchedulingScenario } from "../model/scheduling-types";

// 기능 : 연결 전 안내·연결 후 빈 목록·로컬 연결 설정을 예약 상태와 구분해 조합한다.
export function SchedulingWorkspace() {
  const query = useScheduling(); const [params] = useSearchParams(); const location = useLocation(); const navigate = useNavigate(); const mutation = useSchedulingMutation();
  const [notice, setNotice] = useState(""); const view = params.get("scheduleView");
  // 기능 : 예약 모달 이동에서도 외부 query·hash·state를 유지한다.
  function changeView(value: string | null) { mutation.cancel(); setNotice(""); const next = new URLSearchParams(params); if (value) next.set("scheduleView", value); else next.delete("scheduleView"); void navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { state: location.state }); }
  // 기능 : 연결 성공을 알리며 별도 예약 유형 생성은 수행하지 않는다.
  function connected() { changeView(null); setNotice("Calendar connected successfully · local preview"); }
  const connections = query.data?.connections ?? [];
  return <section className="scheduling-workspace">
    {query.isPending ? <p role="status">Loading scheduling…</p> : query.isError ? <div role="alert">{query.error.message}{query.state.scenario !== "denied" && <button onClick={() => void query.refetch()}>Retry loading scheduling</button>}</div> : <>
      {!connections.length ? <div className="scheduling-intro"><div className="scheduling-illustration" aria-hidden="true"><CalendarDays size={135} strokeWidth={1} /><div><Check size={22} /> New meeting scheduled</div></div><div><h1>Scheduling</h1><p>Remove the back and forth with clients by providing a simple way to book appointments with you based on your schedule and availability.</p><button className="scheduling-primary" disabled={!query.editable} onClick={() => changeView("connect")}>Get Started</button></div></div> : <><header className="scheduling-heading"><h1>Scheduling</h1></header><div className="scheduling-columns"><section><header><h2>Upcoming Events</h2><button onClick={() => changeView("calendars")}>Calendar Settings</button></header><div className="scheduling-upcoming">No Upcoming Events</div></section><section><header><h2>Event Types</h2><button className="scheduling-primary" disabled={!query.editable} onClick={() => changeView("new")}>New Event Type</button></header>{query.data?.eventTypes.length ? query.data.eventTypes.map(row => <article className="scheduling-event-type" key={row.id} data-event-type-id={row.id}><strong>{row.draft.name}</strong><p>{row.draft.meetingType === "video" ? "Video Conferencing" : row.draft.meetingType === "phone" ? "Phone call" : "In person"}, {Number(row.draft.duration) * (row.draft.durationUnit === "hours" ? 60 : 1)} min</p></article>) : <p className="scheduling-empty-types">No Event Types Available</p>}</section></div></>}
      {notice && <p role="status" className="scheduling-notice">{notice}</p>}
      {view === "connect" && query.editable && <CalendarConnection key={`${location.key}:${query.state.scenario}`} scope={query.scope} onClose={() => changeView(null)} onConnected={connected} />}
      {view === "calendars" && <Dialog title="Calendar Settings" onClose={() => changeView(null)}><p>Local connections only. No external calendar is synchronized.</p>{connections.map(connection => <div key={connection.id} data-connection-id={connection.id}><strong>{connection.accountLabel}</strong><p>{connection.status}</p><label>Calendar<select aria-label={`Calendar for ${connection.accountLabel}`} value={connection.calendarId} disabled={!query.editable || mutation.pending} onChange={event => void mutation.run(signal => query.store.selectCalendar(query.scope, connection.id, event.target.value, signal))}>{connection.calendars.map(calendar => <option key={calendar.id} value={calendar.id}>{calendar.label}</option>)}</select></label></div>)}{mutation.error && <p role="alert">{mutation.error}</p>}<button disabled={!query.editable} onClick={() => changeView("connect")}>Reconnect / connect local account</button></Dialog>}
      {view === "new" && (query.editable && connections.length ? <EventTypeEditor key={`${location.key}:${query.state.scenario}`} scope={query.scope} connections={connections} onClose={() => changeView(null)} /> : <p role="alert">Connect a calendar with owner access before creating an event type.<button onClick={() => changeView(null)}>Return to scheduling</button></p>)}
      {view && !["connect", "calendars", "new"].includes(view) && <p role="alert">Invalid scheduling view.<button onClick={() => changeView(null)}>Reset scheduling view</button></p>}
    </>}
    <details className="scheduling-tools"><summary>Scheduling preview controls</summary><label>Scheduling scenario<select aria-label="Scheduling scenario" value={query.state.scenario} onChange={event => query.store.setScenario(event.target.value as SchedulingScenario)}>{["normal", "slow", "read-error", "write-error", "callback-error", "empty", "denied"].map(value => <option key={value}>{value}</option>)}</select></label><p>Local memory only. Refresh and new tabs reset this sample. Connections, event types and bookings are separate. No OAuth, sync, email or booking is performed.</p></details>
  </section>;
}
