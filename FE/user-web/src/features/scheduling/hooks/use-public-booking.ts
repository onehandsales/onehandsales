import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useSchedulingStore } from "../data/scheduling-context";
import { bookingWall, bookingZones, shiftBookingMonth, validBookingDate } from "../model/booking-time";
import { eventTypePath } from "../model/event-path";
// 기능 : 공개 유형·월·시간대 조회와 URL 문맥을 소유하고 이전 날짜의 늦은 결과를 보여주지 않는다.
export function usePublicBooking() {
  const { workspaceId = "", eventTypeId = "", slug = "" } = useParams(); const location = useLocation(); const navigate = useNavigate(); const [params] = useSearchParams(); const { store, state } = useSchedulingStore(); const [clock, setClock] = useState(() => Math.floor(store.now() / 60_000));
  // 기능 : 실제 시계의 분 경계에서 재조회하되 주입 시계를 유지하고 타이머를 이탈 시 해제한다.
  useEffect(function watchClock() { const timer = setInterval(() => setClock(Math.floor(store.now() / 60_000)), 15_000); return function stopClock() { clearInterval(timer); }; }, [store]);
  const row = useQuery({ queryKey: ["public-booking", workspaceId, eventTypeId, state.version, state.scenario], queryFn: ({ signal }) => store.readPublic(workspaceId, eventTypeId, signal), retry: false });
  const zone = params.get("zone") ?? row.data?.timezone ?? "Asia/Kuala_Lumpur"; const validZone = bookingZones.includes(zone as typeof bookingZones[number]); const today = bookingWall(store.now(), validZone ? zone : "UTC").date;
  const month = params.get("month") ?? params.get("date")?.slice(0, 7) ?? today.slice(0, 7); const date = params.get("date");
  const invalid = !validZone || !/^\d{4}-\d{2}$/.test(month) || !validBookingDate(`${month}-01`) || (date !== null && (!validBookingDate(date) || !date.startsWith(`${month}-`))) || ["zone", "month", "date"].some(key => params.getAll(key).length > 1);
  const availability = useQuery({ queryKey: ["booking-month", workspaceId, eventTypeId, state.version, state.scenario, month, zone, clock], queryFn: ({ signal }) => store.readPublicMonth(workspaceId, eventTypeId, month, zone, signal), enabled: !!row.data && !row.isError && !invalid, retry: false });
  // 기능 : 외부 query/hash/state를 유지하며 조회 문맥만 변경한다.
  function update(values: Record<string, string | null>, replace = false, pathname = location.pathname) { const next = new URLSearchParams(params); for (const [key, value] of Object.entries(values)) { if (value === null) next.delete(key); else next.set(key, value); } void navigate({ pathname, search: next.toString(), hash: location.hash }, { replace, state: location.state }); }
  // 기능 : 잘못된 날짜·월·시간대는 실제 URL에서 제거하여 정상 조회로 복구한다.
  function reset() { update({ date: null, month: null, zone: null }, true); }
  // 기능 : 유형 ID가 같은 이전 slug를 현재 로컬 경로로 정규화한다.
  useEffect(function canonicalSlug() { if (row.data && slug !== row.data.slug) { const pathname = eventTypePath({ ...row.data, draft: { slug: row.data.slug } }); void navigate({ pathname, search: location.search, hash: location.hash }, { replace: true, state: location.state }); } }, [row.data, slug, navigate, location.search, location.hash, location.state]);
  // 기능 : 월 변경은 기존 날짜 선택을 해제하고 브라우저 이력에 남긴다.
  function moveMonth(delta: number) { update({ month: shiftBookingMonth(month, delta), date: null }); }
  // 기능 : 날짜 선택은 해당 월과 시간대를 함께 URL에 고정한다.
  function selectDate(value: string) { update({ date: value, month: value.slice(0, 7), zone }); }
  // 기능 : 시간대 변경은 같은 현지 날짜 문자열을 유지하고 슬롯만 재계산한다.
  function selectZone(value: string) { update({ zone: value, month }); }
  return { row, availability, month, date, zone, invalid, reset, moveMonth, selectDate, selectZone, scenario: state.scenario, setScenario: store.setScenario, lifetime: `${workspaceId}:${eventTypeId}:${location.key}:${state.scenario}:${state.version}:${clock}` };
}
