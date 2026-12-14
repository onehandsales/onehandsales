import { useLocale } from "@/lib/i18n/use-locale";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { CalendarDays } from "lucide-react";
import { useEffect,useRef,useState } from "react";
import { useLocation,useNavigate,useSearchParams } from "react-router-dom";
import { useScheduling } from "../hooks/use-scheduling";
import { useSchedulingMutation } from "../hooks/use-scheduling-mutation";
import type { SchedulingScenario } from "../model/scheduling-types";
import { CalendarConnection } from "./calendar-connection";
import { EventLinkShare } from "./event-link-share";
import { EventTypeCard } from "./event-type-card";
import { EventTypeEditor } from "./event-type-editor";
import { SchedulingUpgrade } from "./scheduling-upgrade";

// 기능 : 연결 전 안내·연결 후 빈 목록·로컬 연결 설정을 예약 상태와 구분해 조합한다.
export function SchedulingWorkspace() {
  const { t, locale } = useLocale();
  const [params] = useSearchParams(); const query = useScheduling(params.get("eventType")); const location = useLocation(); const navigate = useNavigate(); const mutation = useSchedulingMutation();
  const [notice, setNotice] = useState<"" | "schedule.connected" | "schedule.updated">(""); const pendingNotice = useRef<{ message: "schedule.connected" | "schedule.updated"; typeId?: string } | null>(null); const noticeType = useRef<string | undefined>(undefined); const workspace = useRef<HTMLElement>(null); const view = params.get("scheduleView"); const typeId = params.get("eventType");
  const status = useRef<HTMLDivElement>(null);
  const connectionFocus = useRef<{ scenario: SchedulingScenario; owner: Element | null; destination?: string; typeId?: string; upgrade?: boolean } | null>(null);
  // 기능 : 닫힌 모달·안내의 소유 초점만 목적지 조회 뒤 실제 진입점이나 저장 카드로 한 번 넘긴다.
  useEffect(function focusConnectedAction() {
    const target = connectionFocus.current; if (!target) return;
    if (target.scenario !== query.state.scenario || target.destination !== query.entry.source.getKey()) { connectionFocus.current = null; return; }
    const active = document.activeElement;
    if (active !== document.body && active !== target.owner && active?.id !== "main-content" && active?.isConnected) { connectionFocus.current = null; return; }
    if (!query.entry.isCurrent()) return;
    if (!query.ready && !query.isError) { status.current?.focus(); target.owner = status.current; return; }
    const card = target.typeId ? Array.from(workspace.current?.querySelectorAll<HTMLElement>("[data-event-type-id]") ?? []).find(element => element.dataset.eventTypeId === target.typeId) : null;
    const action = query.isError ? status.current?.querySelector<HTMLButtonElement>("button") : target.upgrade ? workspace.current?.querySelector<HTMLButtonElement>(".scheduling-columns .scheduling-primary") : card?.querySelector<HTMLElement>("summary") ?? workspace.current?.querySelector<HTMLButtonElement>(".scheduling-columns .scheduling-primary, .scheduling-intro .scheduling-primary");
    if (action) { if (query.isError) target.owner = action; else connectionFocus.current = null; if (document.activeElement !== action) action.focus(); }
  });
  // 기능 : 성공 안내의 저장 유형을 고정하고 새 이력·외부 범위에서는 이전 안내를 폐기한다.
  useEffect(function clearNotice() { setNotice(pendingNotice.current?.message ?? ""); noticeType.current = pendingNotice.current?.typeId; pendingNotice.current = null; }, [location.key, query.scope.revision, query.state.scenario]);
  // 기능 : 현재 모달·상태의 소유 초점과 실제 진입점을 조회 실패·재시도 사이에도 보존한다.
  function queueConnectionFocus(typeId?: string, upgrade = false) { const owner = document.activeElement; const prior = connectionFocus.current; const retained = prior?.destination === query.entry.source.getKey() && prior.scenario === query.state.scenario ? prior : null; connectionFocus.current = owner === document.body || !!owner?.closest(".scheduling-workspace dialog, .event-type-editor, [data-scheduling-status]") ? {scenario:query.state.scenario,owner,typeId:typeId ?? retained?.typeId,upgrade:upgrade || retained?.upgrade,destination:query.entry.source.getKey()} : null; }
  // 기능 : 예약 모달 이동에서도 외부 query·hash·state를 유지한다.
  function changeView(value: string | null, id?: string, message: "" | "schedule.connected" | "schedule.updated" = "") { if (!query.entry.isCurrent() || (value && (!query.ready || !query.isCurrent()))) return; if (value) connectionFocus.current = null; else if (["connect", "calendars"].includes(view ?? "") && !connectionFocus.current) queueConnectionFocus(); if (!value && ["new", "edit", "share", "delete-info"].includes(view ?? "")) queueConnectionFocus(typeId ?? undefined); if (!value && view === "upgrade") queueConnectionFocus(undefined, true); pendingNotice.current = message ? { message, typeId: typeId ?? id } : null; mutation.cancel(); setNotice(""); const next = new URLSearchParams(params); if (value) next.set("scheduleView", value); else next.delete("scheduleView"); if (id) next.set("eventType", id); else next.delete("eventType"); void navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { state: location.state }); if (connectionFocus.current) connectionFocus.current.destination = query.entry.source.getKey(); }
  // 기능 : 연결 성공을 알리며 별도 예약 유형 생성은 수행하지 않는다.
  function connected() { queueConnectionFocus(); changeView(null, undefined, "schedule.connected"); }
  // 기능 : 현재 완료된 조회에만 진입·변경 권한을 부여한다.
  function canWrite() { return query.editable && query.ready && query.isCurrent(); }
  // 기능 : 현재 완료된 조회만 공개 링크와 복사에 사용한다.
  function canUse() { return query.ready && query.isCurrent(); }
  // 기능 : 현재 성공 안내만 닫고 소유한 초점은 같은 저장 유형의 현재 카드로 복귀시킨다.
  function dismissNotice() { if (!query.entry.isCurrent()) return; const active = document.activeElement; if (active?.closest(".scheduling-notice")) { connectionFocus.current = { scenario:query.state.scenario, owner:active, typeId:noticeType.current, destination:query.entry.source.getKey() }; } setNotice(""); }
  const retainedType = useRef(query.selectedType); if (query.selectedType) retainedType.current = query.selectedType;
  const connections = query.data?.connections ?? []; const selected = query.selectedType ?? (query.prepared && retainedType.current?.id === typeId ? retainedType.current : null); const lifetime = query.entry.key; const readContext = `${lifetime}:${query.state.version}:${query.dataUpdatedAt}:${query.isFetching}`;
  return <section ref={workspace} className="scheduling-workspace">
    <div ref={status} tabIndex={-1} data-scheduling-status>
    {(!query.ready && !query.isError) && <p role="status">{t({ key: "schedule.load" })}</p>}
    {query.isError && <div role="alert">{locale === "en" ? query.error.message : t({ key: "schedule.loadError" })}{query.state.scenario !== "denied" && <button onClick={() => { if (query.isError && query.isCurrent()) { queueConnectionFocus(); void query.retry(); } }}>{t({ key: "schedule.retryList" })}</button>}</div>}
    </div>
    {(query.ready || query.prepared) && <>
      {!connections.length ? <div className="scheduling-intro">
        <div className="scheduling-illustration" aria-hidden="true"><CalendarDays size={52} strokeWidth={1.5} /></div>
        <div><h1>{t({ key: "page.scheduling" })}</h1><p>{t({ key: "schedule.intro" })}</p>
          <Button className="scheduling-primary" disabled={!canWrite()} onClick={() => changeView("connect")}>{t({ key: "schedule.start" })}</Button>
        </div>
      </div> : <>
        <header className="scheduling-heading">
          <h1>{t({ key: "page.scheduling" })}</h1>
          <Button variant="secondary" disabled={!query.ready} onClick={() => changeView("calendars")}>{t({ key: "schedule.calendarSettings" })}</Button>
        </header>
        <div className="scheduling-columns">
          <section className="scheduling-types-panel">
            <header><h2>{t({ key: "schedule.types" })}</h2>
              <Button className="scheduling-primary" disabled={!canWrite()} onClick={() => changeView("new")}>{t({ key: "schedule.new" })}</Button>
            </header>
            {query.data?.eventTypes.length ? query.data.eventTypes.map(row => <EventTypeCard key={`${lifetime}:${row.id}`} row={row}
              editable={canWrite()} ready={query.ready} context={readContext} canUse={canUse}
              onEdit={() => changeView("edit", row.id)} onShare={() => changeView("share", row.id)} onDeleteInfo={() => changeView("delete-info", row.id)} />)
              : <p className="scheduling-empty-types">{t({ key: "schedule.empty" })}</p>}
          </section>
          <section><header><h2>{t({ key: "schedule.upcoming" })}</h2></header>
            <div className="scheduling-upcoming"><CalendarDays size={20} aria-hidden="true" /><span>{t({ key: "schedule.noUpcoming" })}</span></div>
          </section>
        </div>
      </>}
      {notice && <p role="status" className="scheduling-notice">{t({ key: notice })}<button aria-label={t({ key: "schedule.dismiss" })} onClick={dismissNotice}>×</button></p>}
      {view === "connect" && query.editable && <CalendarConnection key={lifetime} scope={query.scope} onClose={() => changeView(null)} onConnected={connected} canWrite={canWrite} />}
      {view === "calendars" && <Dialog title={t({ key: "schedule.calendarSettings" })} canRestoreFocus={query.entry.isCurrent} onClose={() => changeView(null)}>{connections.map(connection => <div key={connection.id} data-connection-id={connection.id}><strong>{connection.accountLabel}</strong><p>{t({ key: "schedule.connectedStatus" })}</p><label>{t({ key: "schedule.calendar" })}<select aria-label={t({ key: "schedule.calendarFor", values: { account: connection.accountLabel } })} value={connection.calendarId} disabled={!canWrite() || mutation.pending} onChange={event => { if (canWrite()) { const id = event.target.value; void mutation.run(signal => query.store.selectCalendar(query.scope, connection.id, id, signal)); } }}>{connection.calendars.map(calendar => <option key={calendar.id} value={calendar.id}>{calendar.label}</option>)}</select></label></div>)}{mutation.error && <p role="alert">{locale === "en" ? mutation.error : t({ key: "schedule.error" })}</p>}<button disabled={!canWrite()} onClick={() => changeView("connect")}>{t({ key: "schedule.connectAccount" })}</button></Dialog>}
      {view === "new" && (query.editable && connections.length ? <EventTypeEditor key={lifetime} scope={query.scope} canWrite={canWrite} connections={connections} onClose={() => changeView(null)} /> : <p role="alert">{t({ key: "schedule.requireCalendar" })}<button onClick={() => changeView(null)}>{t({ key: "schedule.back" })}</button></p>)}
      {["edit", "share", "delete-info"].includes(view ?? "") && (!selected ? <p role="alert">{t({ key: "schedule.missingType" })}<button onClick={() => changeView(null)}>{t({ key: "schedule.back" })}</button></p> : view === "edit" ? (query.editable ? <EventTypeEditor key={`${lifetime}:${selected.id}`} scope={query.scope} canWrite={canWrite} connections={connections} initial={selected} onClose={() => changeView(null)} onSaved={() => changeView(null, undefined, "schedule.updated")} /> : <p role="alert">{t({ key: "schedule.owner" })}<button onClick={() => changeView(null)}>{t({ key: "schedule.back" })}</button></p>) : view === "share" ? <EventLinkShare key={`${lifetime}:${selected.id}`} row={selected} ready={query.ready} context={readContext} canUse={canUse} isCurrent={query.entry.isCurrent} onClose={() => changeView(null)} /> : <Dialog canRestoreFocus={query.entry.isCurrent} title={t({ key: "schedule.deleteTitle" })} onClose={() => changeView(null)}><p>{t({ key: "schedule.deleteNotice" })}</p></Dialog>)}
      {view === "upgrade" && <SchedulingUpgrade isCurrent={query.entry.isCurrent} onClose={() => changeView(null)} />}
      {((view && !["connect", "calendars", "new", "edit", "share", "delete-info", "upgrade"].includes(view)) || (typeId && !["edit", "share", "delete-info"].includes(view ?? ""))) && <p role="alert">{t({ key: "schedule.invalid" })}<button onClick={() => changeView(null)}>{t({ key: "schedule.reset" })}</button></p>}
    </>}

  </section>;
}
