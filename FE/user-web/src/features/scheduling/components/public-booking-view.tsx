import { OneHandBrand } from "@/components/ui/onehand-brand";
import { useLocale } from "@/lib/i18n/use-locale";
import { meetingLabels } from "../model/scheduling-copy";
import { useObjectUrl } from "@/lib/use-object-url";
import { useEffect,useRef,type CSSProperties,type FocusEvent } from "react";
import { usePublicBooking } from "../hooks/use-public-booking";
import { eventColors,eventTextColor } from "../model/event-settings";
import { BookingCalendar } from "./booking-calendar";
import { BookingSlots } from "./booking-slots";
// 기능 : 공개 예약은 표시 전용 유형·달력·슬롯을 조합하고 내부 관리 화면과 계정 정보를 노출하지 않는다.
export function PublicBookingView() {
  const { t, locale } = useLocale();
  const view = usePublicBooking(); const row = view.displayed; const logo = useObjectUrl(row?.branding.logo?.file ?? null); const colors = row ? eventColors(row.branding) : null;
  const invalid = useRef<HTMLDivElement>(null); const queryFocus = useRef<{ key: string; revision: number; context: number } | null>(null); const status = useRef<HTMLDivElement>(null); const root = useRef<HTMLElement>(null); const lastFocus = useRef<HTMLElement | null>(null); const owned = useRef(false); const failed = view.row.isError && !view.row.isFetching ? view.row.error : null;
  // 기능 : 사라진 공개 조회 제어의 초점 소유자를 기억한다.
  function rememberFocus(event: FocusEvent<HTMLElement>) { if (event.target instanceof HTMLElement) lastFocus.current = event.target; }
  // 기능 : 현재 Retry·URL 복구의 소유 초점은 자체 slug 정규화만 따라가고 다른 방문은 폐기한다.
  useEffect(function focusQuery() {
    const pending = queryFocus.current; const normalized = view.normalization.current;
    if (pending && normalized?.from === pending.key && normalized.to === view.entry.source.getKey()) pending.key = normalized.to;
    if (pending && (pending.key !== view.entry.source.getKey() || pending.revision !== view.entry.lifetime.revision || pending.context !== view.entry.lifetime.context)) { queryFocus.current = null; owned.current = false; }
    if (!view.current()) { owned.current = false; return; }
    const active = document.activeElement; const inside = !!status.current?.contains(active); const ownRoot = !!queryFocus.current && active === root.current;
    if (queryFocus.current && (active === document.body || inside || ownRoot)) owned.current = true;
    if (!inside && active !== document.body && !ownRoot) { owned.current = false; queryFocus.current = null; return; }
    if (failed && active === document.body && lastFocus.current && !lastFocus.current.isConnected) owned.current = true;
    if (!owned.current && !inside) return;
    const target = failed ? status.current?.querySelector<HTMLElement>("button") : !view.rowReady ? status.current : root.current?.querySelector<HTMLElement>("h1");
    target?.focus(); if (view.rowReady) { owned.current = false; queryFocus.current = null; }
  });
  // 기능 : 현재 잘못된 URL을 복구한 경우에만 Reset의 소유 초점을 다음 조회로 넘긴다.
  function reset() { if (!view.invalid || !view.current()) return; const owner = document.activeElement; const restore = !!invalid.current?.contains(owner); view.reset(); queryFocus.current = restore ? { key: view.entry.source.getKey(), revision: view.entry.lifetime.revision, context: view.entry.lifetime.context } : null; }
  // 기능 : 현재 실패 Retry가 소유한 초점만 후속 조회에 예약한다.
  function retry() { if (!view.current() || !failed) return; const restore = !!status.current?.contains(document.activeElement); if (!view.retryRow()) return; owned.current = restore; queryFocus.current = restore ? { key: view.entry.source.getKey(), revision: view.entry.lifetime.revision, context: view.entry.lifetime.context } : null; }
  const failureLabel = failed?.message.includes("permission") ? "schedule.publicDenied" :
    failed?.message.includes("unavailable") ? "schedule.publicMissing" : "schedule.publicError";
  const loading = !view.rowReady || view.availability.isPending || view.availability.isFetching;
  return <main ref={root} onFocusCapture={rememberFocus} id="main-content" tabIndex={-1} className="public-booking-view">
    {row?.branding.bonsai && <header className="booking-product-header"><OneHandBrand /></header>}
    <div ref={status} data-booking-query tabIndex={-1} role={!view.invalid && !view.rowReady ? failed ? "alert" : "status" : undefined}>
      {!view.invalid && !view.rowReady && (failed ? <>
        {locale === "en" ? failed.message : t({ key: failureLabel })}<button type="button" onClick={retry}>{t({ key: "schedule.publicRetry" })}</button>
      </> : t({ key: "schedule.publicLoad" }))}
    </div>
    {view.invalid ? <div ref={invalid} role="alert" className="booking-invalid">
      {t({ key: "schedule.publicInvalid" })}<button type="button" onClick={reset}>{t({ key: "schedule.publicReset" })}</button>
    </div> : !failed && row && <div className="booking-card" data-event-type-id={row.id} style={{
      "--booking-background": colors?.[0], "--booking-accent": colors?.[1], "--booking-text": colors ? eventTextColor(colors[0]) : undefined,
      "--booking-selected-text": colors ? eventTextColor(colors[1]) : undefined,
    } as CSSProperties}>
      <header className="booking-information">
        {logo && <img src={logo} alt={t({ key: "schedule.logo", values: { company: row.companyName } })} />}
        {row.companyName && <strong>{row.companyName}</strong>}<h1 tabIndex={-1}>{row.name}</h1>
        <p className="booking-duration">{t({ key: "schedule.durationMinutes", values: { count: row.durationMinutes } })}</p>
        {row.description && <p className="booking-description">{row.description}</p>}
        <p className="booking-meeting">{t({ key: meetingLabels[row.meetingType] })}{row.location && ` · ${row.location}`}</p>
      </header>
      <BookingCalendar month={view.month} date={view.date} zone={view.zone} data={view.ready ? view.availability.data : undefined}
        loading={loading} onMonth={view.moveMonth} onDate={view.selectDate} onZone={view.selectZone} />
      <BookingSlots key={`${row.id}:${view.scenario}`} context={view.lifetime} date={view.date} data={view.ready ? view.availability.data : undefined}
        loading={loading} current={view.current} canSelect={view.canSelect} error={view.availability.error} onRetry={() => void view.retryMonth()} />
    </div>}
  </main>;
}
