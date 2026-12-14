import { useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore, type ChangeEvent, type KeyboardEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router-dom";
import { usePreviewEnvironment } from "@/features/preview";
import { SearchContext } from "../data/search-context";
import { normalizeSearch, type SearchItem } from "../model/search-types";
import { useSearchEntry } from "./use-search-entry";

// 기능 : 열린 검색의 입력·조합·확정 조회·선택을 분리하고 폐기된 방문의 이동과 재시도를 막는다.
export function useSearchDialog(controller: AbortController, onClose: () => boolean) {
  const store = useContext(SearchContext); if (!store) throw new Error("Search provider required");
  const version = useSyncExternalStore(store.subscribe, store.getSnapshot); const queryClient = useQueryClient();
  const { state } = usePreviewEnvironment(); const entry = useSearchEntry();
  const location = useLocation(); const navigate = useNavigate(); const input = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState(""); const draftRef = useRef("");
  const inputGeneration = useRef(0); const renderedInput = inputGeneration.current;
  const [committed, setCommitted] = useState(""); const [composing, setComposing] = useState(false);
  const composition = useRef({ active: false, settling: false, ticket: 0 });
  const compositionKey = useRef<{ key: string; time: number } | null>(null);
  const [selected, setSelected] = useState(0); const selection = useRef(0);
  const scope = { actorId: state.session!.id, workspaceId: state.workspaceId!, revision: state.revision };
  // 기능 : 닫기와 라우터·범위 변경을 렌더 정리 전에 확인한다.
  const current = useCallback(function current() { return !controller.signal.aborted && entry.isCurrent(); }, [controller, entry]);
  useEffect(function focusSearch() {
    const previous = document.activeElement;
    const id = requestAnimationFrame(() => { if (current() && (document.activeElement === previous || document.activeElement === document.body)) input.current?.focus(); });
    return () => cancelAnimationFrame(id);
  }, [current]);
  useEffect(function delayInput() {
    if (composing) return;
    const id = setTimeout(() => { if (current() && !composition.current.active && !composition.current.settling && draftRef.current === draft) { setCommitted(normalizeSearch(draft)); selection.current = 0; setSelected(0); } }, 200);
    return () => clearTimeout(id);
  }, [draft, composing, current]);
  const queryKey = ["mock-global-search", scope.actorId, scope.workspaceId, scope.revision, version, committed];
  const query = useQuery({ queryKey, queryFn: ({ signal }) => store.read(scope, committed, AbortSignal.any([signal, controller.signal, entry.lifetime.controller.signal])), gcTime: 0, retry: false });
  const busy = composing || normalizeSearch(draft) !== committed || query.isFetching;
  const rows = query.data ?? []; const navigation = !!committed && ["contracts", "계약서", "契約書"].some(label => label.includes(committed)) && !query.isError;
  const count = rows.length + (navigation ? 1 : 0); const active = Math.min(selected, Math.max(0, count - 1));
  // 기능 : 렌더 전 입력·조합과 원본 버전까지 확인하여 이전 결과를 선택하지 못하게 한다.
  function selectable() { return current() && inputGeneration.current === renderedInput && !composition.current.active && !composition.current.settling && normalizeSearch(draftRef.current) === committed && !busy && !query.isError && !!query.data && store!.getSnapshot() === version; }
  // 기능 : 현재 확정 결과의 종류·ID만 이동시키고 출발 문맥을 한 번 전달한다.
  function choose(row?: SearchItem) {
    if (!selectable() || (row ? !rows.includes(row) : !navigation)) return;
    if (!onClose()) return;
    void navigate(row?.path ?? "/app/contracts", { state: { searchReturn: { documentId: store!.documentId, revision: scope.revision, actorId: scope.actorId, workspaceId: scope.workspaceId, pathname: location.pathname, search: location.search, hash: location.hash, state: location.state }, ...(row?.kind === "Task" ? { taskPanelEntry: true } : {}) } });
  }
  // 기능 : 입력값을 즉시 고정하여 같은 처리 구간의 이전 행 선택을 차단한다.
  function change(event: ChangeEvent<HTMLInputElement>) { if (!current()) return; inputGeneration.current++; draftRef.current = event.target.value.slice(0, 500); setDraft(draftRef.current); selection.current = 0; setSelected(0); }
  // 기능 : 새 조합을 즉시 잠가 이전 조합 종료의 예약 처리가 해제하지 못하게 한다.
  function startComposition() { if (!current()) return; compositionKey.current = null; composition.current = { active: true, settling: false, ticket: composition.current.ticket + 1 }; setComposing(true); }
  // 기능 : 조합 종료 직후 확인 키를 막고 같은 조합의 예약 처리만 해제한다.
  function endComposition() {
    if (!current()) return; const ticket = ++composition.current.ticket;
    composition.current.active = false; composition.current.settling = true;
    queueMicrotask(() => { if (current() && composition.current.ticket === ticket) { composition.current.settling = false; setComposing(false); } });
  }
  // 기능 : 현재 결과에서만 포인터·키보드 선택 위치를 동기화한다.
  function select(position: number) { if (selectable()) { selection.current = position; setSelected(position); } }
  // 기능 : 조합 키의 즉시 재전달을 한 번 차단하고 현재 방문의 명시적 선택·닫기만 처리한다.
  function keyDown(event: KeyboardEvent<HTMLElement>) {
    if (!current()) return;
    if (event.nativeEvent.isComposing || event.keyCode === 229 || composition.current.active || composition.current.settling) {
      if (["Enter", "Escape", "ArrowUp", "ArrowDown"].includes(event.key)) {
        if (event.key === "Escape") compositionKey.current = { key: event.key, time: event.timeStamp };
        event.preventDefault(); event.stopPropagation();
      }
      return;
    }
    const previousKey = compositionKey.current; compositionKey.current = null;
    // 이유 : Mac 한글 입력은 조합 Escape를 같은 원래 timeStamp의 일반 Escape로 한 번 더 전달한다.
    // 동일 이벤트의 재전달만 소모해 별도 시각의 명시적 Escape와 일반 키는 지연 없이 허용한다.
    if (previousKey?.key === event.key && event.timeStamp === previousKey.time) { event.preventDefault(); event.stopPropagation(); return; }
    if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); onClose(); }
    else if (event.target !== input.current && !(event.target instanceof Element && event.target.closest('[role="option"]'))) return;
    else if (["ArrowDown", "ArrowUp"].includes(event.key) && selectable() && count) { event.preventDefault(); const position = (Math.min(selection.current, count - 1) + (event.key === "ArrowDown" ? 1 : count - 1)) % count; select(position); input.current?.focus(); }
    else if (event.key === "Enter") { event.preventDefault(); if (count && selectable()) { const position = Math.min(selection.current, count - 1); choose(navigation && position === 0 ? undefined : rows[position - (navigation ? 1 : 0)]); } }
  }
  // 기능 : 현재도 같은 오류로 멈춘 조회만 재실행하여 진행 중이거나 성공한 이전 Retry를 거부한다.
  function retry() {
    const cached = queryClient.getQueryState(queryKey);
    if (current() && inputGeneration.current === renderedInput && !composition.current.active && !composition.current.settling && normalizeSearch(draftRef.current) === committed && !query.isFetching && query.isError && store!.getSnapshot() === version && cached?.status === "error" && cached.fetchStatus === "idle" && cached.error === query.error) void query.refetch();
  }
  return { input, draft, committed, busy, query, rows, navigation, count, active, choose, change, startComposition, endComposition, select, keyDown, retry };
}
