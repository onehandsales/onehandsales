import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useServiceComposition } from "./use-service-composition";
import type { useServices } from "./use-services";
import type { Service } from "../model/service-types";

// 기능 : URL 조건·미적용 필터·검색 조합·복귀 초점을 실제 서비스 방문에 연결한다.
export function useServiceNavigation(query: ReturnType<typeof useServices>) {
  const location = useLocation(); const [params] = useSearchParams(); const navigate = useNavigate();
  const [filters, setFilters] = useState<{ token: object; category: string; entry: string } | null>(null); const filterRef = useRef(filters);
  const [search, setSearch] = useState(params.get('q') ?? ''); const searchRef = useRef(search); const ticket = useRef(0);
  const [saved, setSaved] = useState<Service | null>(null); const savedRef = useRef(saved);
  const focus = useRef<{ owner: Element | null; id?: string; destination: string; revision: number; context: number } | null>(null);
  const savedAt = useRef<string | null>(null);
  const composition = useServiceComposition(query.entry.key, query.entry.isCurrent);
  // 기능 : 외부 query·hash·state를 보존하고 이전 방문의 URL 쓰기를 차단한다.
  function update(values: Record<string, string | null>, replace = false) {
    if (!query.entry.isCurrent()) return;
    const next = new URLSearchParams(params); for (const [key, value] of Object.entries(values)) { if (value) next.set(key, value); else next.delete(key); }
    void navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { replace, state: location.state });
  }
  // 기능 : 현재 읽기 가능한 행·분류에만 편집·조회 제어를 연결한다.
  function ready() { return query.isCurrent() && !query.isError && !query.isPlaceholderData && !!query.data; }
  // 기능 : 닫기·저장 이후 유실된 초점만 목록으로 복구한다.
  function close(row?: Service) { if (!query.entry.isCurrent()) return; const owner = document.activeElement; update({ view: null, edit: null, delete: null }); const destination = query.entry.source.getKey(); focus.current = owner === document.body || owner?.closest("dialog") ? { owner, id: row?.id, destination, revision: query.scope.revision, context: query.state.contextRevision } : null; if (row) { savedRef.current = row; setSaved(row); savedAt.current = destination; } }
  // 기능 : 조회 실패가 아닌 현재 조회 결과로부터만 모달을 연다.
  function open(values: Record<string, string | null>) { if (ready()) update(values); }
  // 기능 : 첫 필터 열기에서 확정 URL 분류를 독립 초안으로 복사한다.
  function openFilters() { if (!ready() || filterRef.current) return; const next = { token: {}, category: params.get('category') ?? '', entry: query.entry.key }; filterRef.current = next; setFilters(next); }
  // 기능 : 같은 열린 필터의 연속 선택을 누적한다.
  function changeCategory(value: string) { if (!query.entry.isCurrent() || !filters || filters.entry !== query.entry.key || filterRef.current?.token !== filters.token) return; filterRef.current = { ...filterRef.current, category: value }; setFilters(filterRef.current); }
  // 기능 : 이전 Cancel이 재열린 필터를 닫지 못하게 한다.
  function cancelFilters() { if (!query.entry.isCurrent() || !filters || filters.entry !== query.entry.key || filterRef.current?.token !== filters.token) return; filterRef.current = null; setFilters(null); }
  // 기능 : 현재 필터의 마지막 초안만 적용하고 토큰을 즉시 소비한다.
  function applyFilters() { if (!ready() || !filters || filters.entry !== query.entry.key || filterRef.current?.token !== filters.token || composition.blocked()) return; const category = filterRef.current.category; filterRef.current = null; setFilters(null); update({ category }); }
  // 기능 : 조합과 동기 연속 입력이 끝난 최신 검색값을 한 번 URL에 반영한다.
  function scheduleSearch() { const id = ++ticket.current; queueMicrotask(function commitSearch() { if (id === ticket.current && query.entry.isCurrent() && !composition.blocked()) update({ q: searchRef.current }, true); }); }
  // 기능 : 검색 초안은 렌더 전 연속 입력을 보존한다.
  function changeSearch(value: string) { if (!query.entry.isCurrent()) return; searchRef.current = value; setSearch(value); if (!composition.blocked()) scheduleSearch(); }
  // 기능 : 입력을 떠나면 남은 조합 잠금을 정리하고 마지막 검색을 반영한다.
  function finishSearch() { if (!query.entry.isCurrent()) return; composition.clear(); if (searchRef.current !== (params.get('q') ?? '')) scheduleSearch(); }
  // 기능 : 현재 검색만 비우고 다른 확정 조건은 유지한다.
  function clearSearch() { if (!query.entry.isCurrent()) return; composition.clear(); changeSearch(''); }
  // 기능 : 조합 확정 후에만 검색 URL을 갱신한다.
  function endComposition() { composition.end(); scheduleSearch(); }
  // 기능 : 확정 Enter와 keyCode229가 필터나 모달 동작을 실행하지 않게 한다.
  function keyDown(event: KeyboardEvent) { if ((event.key === 'Enter' || event.keyCode === 229) && (event.nativeEvent.isComposing || event.keyCode === 229 || composition.blocked())) { composition.confirm(); event.preventDefault(); } }
  // 기능 : 오래된 안내는 새 저장 안내를 닫거나 편집으로 이동하지 못한다.
  function editSaved() { if (saved && savedRef.current === saved && ready()) update({ edit: saved.id, delete: null, view: null }); }
  // 기능 : 현재 성공 안내만 닫는다.
  function dismissSaved() { if (query.entry.isCurrent() && savedRef.current === saved) { savedRef.current = null; setSaved(null); } }
  // 기능 : 방문 변경 시 미적용 초안·이전 안내·예약 검색을 폐기한다.
  useEffect(function resetVisit() { ticket.current++; filterRef.current = null; setFilters(null); searchRef.current = params.get('q') ?? ''; setSearch(searchRef.current); if (savedAt.current !== location.key) { savedRef.current = null; setSaved(null); } }, [query.entry.key, params, location.key]);
  // 기능 : 복귀 조회 중 상태 영역을 유지하고 같은 이력의 실패 Retry 또는 저장 행으로 소유 초점만 복구한다.
  useEffect(function restoreFocus() {
    const target = focus.current; if (target && (target.destination !== query.entry.source.getKey() || target.revision !== query.scope.revision || target.context !== query.state.contextRevision)) { focus.current = null; return; } if (!target || target.destination !== location.key || !query.entry.isCurrent() || params.has('view') || params.has('edit') || params.has('delete')) return;
    const active = document.activeElement;
    if (active !== document.body && active?.id !== "main-content" && active !== target.owner && active?.isConnected) { focus.current = null; return; }
    if (!query.isCurrent()) { query.status.current?.focus(); target.owner = query.status.current; return; }
    if (query.isError) { focus.current = null; (query.status.current?.querySelector<HTMLButtonElement>('button') ?? query.status.current)?.focus(); return; }
    if (!ready()) return;
    focus.current = null;
    const row = target.id ? Array.from(document.querySelectorAll<HTMLElement>('[data-service-id]')).find(node => node.dataset.serviceId === target.id && node.matches('tr'))?.querySelector<HTMLElement>('.service-name') : null;
    (row ?? document.querySelector<HTMLElement>('[data-service-heading]'))?.focus();
  });
  return { update, open, ready, close, filters: filters?.entry === query.entry.key ? filters : null, search, saved: savedAt.current === location.key ? saved : null, openFilters, changeCategory, cancelFilters, applyFilters, changeSearch, finishSearch, clearSearch, endComposition, keyDown, composition, editSaved, dismissSaved };
}
