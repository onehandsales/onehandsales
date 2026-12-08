import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { useBookkeeping } from "./use-bookkeeping";
import type { useBookkeepingNavigation } from "./use-bookkeeping-navigation";
import { emptyExpenseFilters, expenseFilterPatch, readExpenseFilters, selectExpenses, validateExpenseFilters, type ExpenseFilters } from "../model/expense-filters";
// 기능 : 패널 초안·확정 URL·조회 결과를 분리하고 방문·열기 수명으로 이전 제어를 차단한다.
export function useExpenseFilters(query: ReturnType<typeof useBookkeeping>, nav: ReturnType<typeof useBookkeepingNavigation>) {
  const applied = readExpenseFilters(nav.location.search); const expected = useRef<string | null>(null); const composing = useRef(false); const compositionTimer = useRef<ReturnType<typeof setTimeout> | null>(null); const client = useQueryClient();
  const resultFocus = useRef<{ key: string; search: string; control: string; owner: Element | null } | null>(null);
  const [local, setLocal] = useState({ key: query.entry.key, draft: applied, open: false, error: "", cycle: 0 }); const latest = useRef(local);
  if (local.key !== query.entry.key) { const own = expected.current === nav.location.search.replace(/^\?/, ""); expected.current = null; composing.current = false; latest.current = { key: query.entry.key, draft: applied, open: own && local.open, error: "", cycle: local.cycle + 1 }; setLocal(latest.current); }
  const choicesKey = ["ledger-filter-choices", query.scope, query.state.scenario, query.state.version];
  const choices = useQuery({ queryKey: choicesKey, queryFn: ({ signal }) => query.store.expenseChoices(query.scope, signal), enabled: nav.tab === "expenses", retry: false, gcTime: 0 });
  let issue = ""; let result: ReturnType<typeof selectExpenses> | null = null;
  try { validateExpenseFilters(applied); if (query.data && choices.data && !query.isFetching && !query.error && !choices.isFetching && !choices.error) { result = selectExpenses(query.data, applied, choices.data); if (Number(applied.page) > result.pages) { result = null; throw new Error("Expense page is outside the current results."); } } } catch (reason) { issue = (reason as Error).message; }
  const resultsReady = !!result;
  const canApply = !!query.data && !!choices.data && !query.isFetching && !choices.isFetching && !query.error && !choices.error;
  // 기능 : 실제 방문·범위와 패널 닫기/재열기 직후 이전 입력·예약을 거부한다.
  function isCurrent() { return query.entry.isCurrent() && latest.current.key === local.key && latest.current.cycle === local.cycle; }
  // 기능 : 조합 예약을 방문 정리와 StrictMode 재설정에서 폐기한다.
  useEffect(function cleanupComposition() { return () => { if (compositionTimer.current !== null) clearTimeout(compositionTimer.current); composing.current = false; }; }, [query.entry.key]);
  // 기능 : 새 조합은 이전 종료 예약을 취소한다.
  function compositionStart() { if (!isCurrent()) return; if (compositionTimer.current !== null) clearTimeout(compositionTimer.current); composing.current = true; }
  // 기능 : 조합 종료와 같은 이벤트 구간의 blur/Enter 적용을 막는다.
  function compositionEnd() { if (!isCurrent()) return; if (compositionTimer.current !== null) clearTimeout(compositionTimer.current); compositionTimer.current = setTimeout(() => { compositionTimer.current = null; if (isCurrent()) composing.current = false; }, 0); }
  // 기능 : native 조합/229 Enter 직후의 암묵적 blur도 보호한다.
  function blockComposition() { if (!composing.current) { compositionStart(); compositionEnd(); } }
  // 기능 : 결과 전환이 소유한 초점만 복구하고 외부 초점·다른 이력은 보존한다.
  useEffect(function restoreResultFocus() {
    const intent = resultFocus.current;
    if (!intent || intent.key === nav.location.key) return;
    if (nav.tab !== "expenses" || intent.search !== nav.location.search.replace(/^\?/, "")) { resultFocus.current = null; return; }
    if (!resultsReady) return;
    const frame = requestAnimationFrame(() => {
      resultFocus.current = null;
      if (!query.entry.isCurrent() || (document.activeElement !== document.body && document.activeElement !== intent.owner)) return;
      const button = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-ledger-result-control]")).find(node => node.dataset.ledgerResultControl === intent.control);
      const target = button && !button.disabled ? button : document.querySelector<HTMLElement>('[aria-label="Expense pages"]');
      target?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [nav.location.key, nav.location.search, nav.tab, resultsReady, query.entry]);
  // 기능 : 같은 구간의 연속 입력을 최신 초안에 병합하고 URL에는 확정 전 저장하지 않는다.
  function change(patch: Partial<ExpenseFilters>) { if (!isCurrent()) return; latest.current = { ...latest.current, draft: { ...latest.current.draft, ...patch }, error: "" }; setLocal(latest.current); }
  // 기능 : 현재 읽기가 준비된 최신 초안만 확정하고 이전 선택 이벤트·종속 프로젝트를 검증한다.
  function apply(patch: Partial<ExpenseFilters> = {}) {
    const currentChoices = client.getQueryState(choicesKey);
    if (!isCurrent() || composing.current || !canApply || currentChoices?.fetchStatus !== "idle" || currentChoices.error || query.store.getSnapshot().version !== query.state.version) return;
    const draft = latest.current.draft, next = { ...draft, ...patch, page: patch.page ?? "1" };
    if (patch.client !== undefined && patch.client !== draft.client && next.project && !choices.data?.projects.some(row => row.id === next.project && (!patch.client || row.clientId === patch.client))) next.project = "";
    try { validateExpenseFilters(next, query.data, choices.data); } catch (reason) { latest.current = { ...latest.current, draft: next, error: (reason as Error).message }; setLocal(latest.current); return; }
    const values = expenseFilterPatch(next), search = new URLSearchParams(nav.location.search); Object.entries(values).forEach(([key, value]) => value === null ? search.delete(key) : search.set(key, value)); expected.current = search.toString(); change(next); if (expected.current !== nav.location.search.replace(/^\?/, "")) nav.update(values); else expected.current = null;
  }
  // 기능 : 닫기는 미적용 초안·조합 예약을 버리고 이전 패널 제어를 동기 폐기한다.
  function close() { if (!isCurrent()) return false; if (compositionTimer.current !== null) clearTimeout(compositionTimer.current); composing.current = false; latest.current = { key: query.entry.key, draft: applied, open: false, error: "", cycle: local.cycle + 1 }; setLocal(latest.current); return true; }
  // 기능 : 정렬·페이지는 확정 조건만 소비하고 오류 초안과 독립적으로 이동한다.
  function changeResults(patch: Partial<Pick<ExpenseFilters, "sort" | "direction" | "page">>) {
    if (!isCurrent() || composing.current || !result || query.store.getSnapshot().version !== query.state.version) return;
    const next = { ...applied, ...patch, page: patch.page ?? "1" };
    const values = expenseFilterPatch(next), search = new URLSearchParams(nav.location.search);
    Object.entries(values).forEach(([key, value]) => value === null ? search.delete(key) : search.set(key, value));
    const owner = document.activeElement;
    resultFocus.current = owner === document.body || owner?.closest("[data-ledger-result-control], [aria-label='Expense pages']") ? { key: nav.location.key, search: search.toString(), control: patch.sort ? `sort-${patch.sort}` : Number(next.page) > Number(applied.page) ? "next" : "previous", owner } : null;
    close(); expected.current = null; nav.update(values);
  }
  // 기능 : 잘못된 URL도 필터 키 자체를 제거하여 복구하되 이전 Clear는 거부한다.
  function clear() { if (!isCurrent()) return; expected.current = null; nav.update(expenseFilterPatch(emptyExpenseFilters)); }
  // 기능 : 칩 제거는 확정 조건을 소비하고 통화 금액·고객 프로젝트 관계를 유지한다.
  function remove(key: keyof ExpenseFilters, category?: string) { if (!isCurrent()) return; const next = { ...applied, [key]: key === "categories" ? applied.categories.filter(id => id !== category) : "", page: "1" }; if (key === "currency") { next.min = ""; next.max = ""; } nav.update(expenseFilterPatch(next)); }
  // 기능 : 패널 열기는 확정 조건에서 새 입력 수명을 시작한다.
  function toggle() { if (!isCurrent()) return false; if (latest.current.open) return close(); latest.current = { key: query.entry.key, draft: applied, open: true, error: "", cycle: local.cycle + 1 }; setLocal(latest.current); return true; }
  // 기능 : 실제 실패한 동일 선택지 요청만 다시 읽고 복구/이동 뒤 이전 Retry를 거부한다.
  function retryChoices() { const current = client.getQueryState(choicesKey); if (!query.entry.isCurrent() || query.store.getSnapshot().version !== query.state.version || !choices.error || current?.error !== choices.error || current.fetchStatus !== "idle") return; return choices.refetch(); }
  return { ...local, applied, choices, issue, result, canApply, composing, compositionStart, compositionEnd, blockComposition, isCurrent, change, apply, changeResults, close, clear, remove, toggle, retryChoices, busy: query.isFetching || choices.isFetching };
}
