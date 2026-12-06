import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { usePreviewEnvironment } from "@/features/preview";
import { useSchedulingStore } from "../data/scheduling-context";
import { useSchedulingEntry } from "./use-scheduling-entry";
import { bookingWall, bookingZones, shiftBookingMonth, validBookingDate } from "../model/booking-time";
import { eventTypePath } from "../model/event-path";
import type { PublicEventType, SchedulingScenario } from "../model/scheduling-types";
// 기능 : 공개 유형·월 조회를 실제 방문에 연결하고 이전 결과·제어·정규화를 차단한다.
export function usePublicBooking() {
  const { workspaceId = "", eventTypeId = "", slug = "" } = useParams(); const location = useLocation(); const navigate = useNavigate(); const [params] = useSearchParams();
  const { store, state } = useSchedulingStore(); const { runtime } = usePreviewEnvironment(); const entry = useSchedulingEntry(); const client = useQueryClient();
  const normalization = useRef<{ from: string; to: string } | null>(null);
  const [clock, setClock] = useState(() => Math.floor(store.now() / 60_000));
  // 기능 : 분 경계 갱신은 현재 방문에만 적용하고 타이머를 이탈 시 해제한다.
  useEffect(function watchClock() {
    // 기능 : 이전 방문의 예약된 시계 콜백을 폐기한다.
    function tick() { if (entry.isCurrent()) setClock(Math.floor(store.now() / 60_000)); }
    tick(); const timer = setInterval(tick, 15_000); return function stopClock() { clearInterval(timer); };
  }, [store, entry]);
  // 기능 : 정상 publish와 방문·실행 범위 변경 직후에도 이전 조회를 즉시 취소한다.
  async function read<T>(signal: AbortSignal, action: (signal: AbortSignal) => Promise<T>) {
    const controller = new AbortController();
    // 기능 : React 정리 전에 라우터·원본·실행 범위 변화를 감지한다.
    function invalidate() { if (entry.source.getKey() !== entry.lifetime.key || runtime.getSnapshot().revision !== entry.lifetime.revision || store.getSnapshot() !== state) controller.abort(); }
    const stops = [entry.source.subscribe(invalidate), runtime.subscribe(invalidate), store.subscribe(invalidate)]; invalidate();
    try { return await action(AbortSignal.any([signal, controller.signal])); } finally { stops.forEach(stop => stop()); }
  }
  const rowKey = ["public-booking", workspaceId, eventTypeId, state.contextRevision, state.version, entry.key];
  const row = useQuery({ queryKey: rowKey, queryFn: ({ signal }) => read(signal, signal => store.readPublic(workspaceId, eventTypeId, signal)), retry: false, gcTime: 0, refetchOnMount: false,
    placeholderData: (data, prior) => rowKey.slice(0, 5).every((value, index) => prior?.queryKey[index] === value) ? data : undefined });
  const retained = useRef<{ key: string; row: PublicEventType } | null>(null); const target = `${workspaceId}:${eventTypeId}:${state.contextRevision}:${entry.lifetime.revision}`;
  if (row.isSuccess && !row.isPlaceholderData) retained.current = { key: target, row: row.data };
  const displayed = row.data ?? (retained.current?.key === target ? retained.current.row : undefined);
  const zone = params.get("zone") ?? displayed?.timezone ?? "Asia/Kuala_Lumpur"; const validZone = bookingZones.includes(zone as typeof bookingZones[number]); const today = bookingWall(store.now(), validZone ? zone : "UTC").date;
  const month = params.get("month") ?? params.get("date")?.slice(0, 7) ?? today.slice(0, 7); const date = params.get("date");
  const invalid = !validZone || !/^\d{4}-\d{2}$/.test(month) || !validBookingDate(`${month}-01`) || (date !== null && (!validBookingDate(date) || !date.startsWith(`${month}-`))) || ["zone", "month", "date"].some(key => params.getAll(key).length > 1);
  const rowReady = row.isSuccess && !row.isFetching && !row.isPlaceholderData;
  const monthKey = ["booking-month", workspaceId, eventTypeId, state.contextRevision, state.version, entry.key, month, zone, clock];
  const availability = useQuery({ queryKey: monthKey, queryFn: ({ signal }) => read(signal, signal => store.readPublicMonth(workspaceId, eventTypeId, month, zone, signal)), enabled: rowReady && !invalid, retry: false, gcTime: 0, refetchOnMount: false });
  // 기능 : 현재 방문·저장 버전의 공개 제어만 허용한다.
  function current() { return entry.isCurrent() && store.getSnapshot() === state; }
  // 기능 : 현재 유형 조회 결과 또는 실패만 재사용한다.
  function currentRow() { const value = client.getQueryState(rowKey); return current() && value?.fetchStatus === "idle" && value.data === row.data && value.error === row.error && value.dataUpdatedAt === row.dataUpdatedAt && value.errorUpdatedAt === row.errorUpdatedAt; }
  // 기능 : 현재 월·시간대·분 경계와 완료된 조회를 함께 검사한다.
  function currentMonth() { const value = client.getQueryState(monthKey); return currentRow() && rowReady && Math.floor(store.now() / 60_000) === clock && value?.fetchStatus === "idle" && value.data === availability.data && value.error === availability.error && value.dataUpdatedAt === availability.dataUpdatedAt && value.errorUpdatedAt === availability.errorUpdatedAt; }
  // 기능 : 실제 실패한 유형 조회만 같은 방문에서 재시도한다.
  function retryRow() { if (row.isError && currentRow()) return row.refetch(); }
  // 기능 : 실제 실패한 월 조회만 재시도하고 회복한 이전 Retry는 거부한다.
  function retryMonth() { if (availability.isError && currentMonth()) return availability.refetch(); }
  // 기능 : 외부 query/hash/state를 유지하며 현재 방문의 조회 조건만 변경한다.
  function update(values: Record<string, string | null>, replace = false, pathname = location.pathname) { if (!current()) return; const next = new URLSearchParams(params); for (const [key, value] of Object.entries(values)) { if (value === null) next.delete(key); else next.set(key, value); } void navigate({ pathname, search: next.toString(), hash: location.hash }, { replace, state: location.state }); }
  // 기능 : 현재 잘못된 조건만 실제 URL에서 제거한다.
  function reset() { if (invalid) update({ date: null, month: null, zone: null }, true); }
  // 기능 : 현재 ID의 slug만 정규화하고 명시적 조회 복귀가 이어질 자체 이동을 기록한다.
  useEffect(function canonicalSlug() { if (rowReady && row.data && currentRow() && slug !== row.data.slug) { const from = entry.source.getKey(); update({}, true, eventTypePath({ ...row.data, draft: { slug: row.data.slug } })); normalization.current = { from, to: entry.source.getKey() }; } });
  const canNavigate = !!displayed && !row.isError && !invalid;
  // 기능 : 월 변경은 지원 범위와 현재 예약 기간을 검사하고 날짜 선택을 해제한다.
  function moveMonth(delta: number) { if (!current() || !canNavigate || ![-1, 1].includes(delta)) return; const value = shiftBookingMonth(month, delta); if (!validBookingDate(`${value}-01`) || value < (availability.data?.minDate.slice(0, 7) ?? "2000-01") || value > (availability.data?.maxDate.slice(0, 7) ?? "2100-12")) return; update({ month: value, date: null }); }
  // 기능 : 현재 조회에 실제 슬롯이 있는 날짜만 선택한다.
  function selectDate(value: string) { if (currentMonth() && availability.isSuccess && availability.data.days[value]?.length) update({ date: value, month: value.slice(0, 7), zone }); }
  // 기능 : 시간대 변경은 같은 현지 날짜 문자열을 유지하고 현재 방문에만 적용한다.
  function selectZone(value: string) { if (canNavigate && bookingZones.includes(value as typeof bookingZones[number])) update({ zone: value, month }); }
  // 기능 : 현재 조회에 속한 원시 UTC 슬롯만 표시 선택에 사용한다.
  function canSelect(start: number) { return !invalid && currentMonth() && availability.isSuccess && !!date && !!availability.data.days[date]?.some(slot => slot.start === start); }
  // 기능 : 이전 공개 제어가 시나리오를 바꾸지 못하게 한다.
  function setScenario(value: SchedulingScenario) { if (entry.isCurrent()) store.setScenario(value); }
  const ready = rowReady && availability.isSuccess && !availability.isFetching;
  return { normalization, row, displayed, rowReady, availability, ready, canNavigate, current, canSelect, retryRow, retryMonth, entry, month, date, zone, invalid, reset, moveMonth, selectDate, selectZone, scenario: state.scenario, setScenario, lifetime: `${entry.key}:${state.version}:${clock}:${availability.dataUpdatedAt}` };
}
