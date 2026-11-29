import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { useBookkeeping } from "./use-bookkeeping";
import type { useBookkeepingNavigation } from "./use-bookkeeping-navigation";
import { emptyExpenseFilters, expenseFilterPatch, readExpenseFilters, selectExpenses, validateExpenseFilters, type ExpenseFilters } from "../model/expense-filters";
// 기능 : 패널 초안·확정 URL·조회 결과를 분리하고 이력 이동에서 오래된 초안을 폐기한다.
export function useExpenseFilters(query: ReturnType<typeof useBookkeeping>, nav: ReturnType<typeof useBookkeepingNavigation>) {
  const applied = readExpenseFilters(nav.location.search); const expected = useRef<string | null>(null); const composing = useRef(false);
  const resultFocus = useRef<{ key: string; search: string; control: string } | null>(null);
  const [local, setLocal] = useState({ key: nav.location.key, draft: applied, open: false, error: "" });
  if (local.key !== nav.location.key) { const own = expected.current === nav.location.search.replace(/^\?/, ""); expected.current = null; composing.current = false; setLocal({ key: nav.location.key, draft: applied, open: own && local.open, error: "" }); }
  const choices = useQuery({ queryKey: ["ledger-filter-choices", query.scope, query.state.scenario, query.state.version], queryFn: ({ signal }) => query.store.expenseChoices(query.scope, signal), enabled: nav.tab === "expenses", retry: false, gcTime: 0 });
  let issue = ""; let result: ReturnType<typeof selectExpenses> | null = null;
  try { validateExpenseFilters(applied); if (query.data && choices.data && !query.isFetching && !query.error && !choices.isFetching && !choices.error) { result = selectExpenses(query.data, applied, choices.data); if (Number(applied.page) > result.pages) { result = null; throw new Error("Expense page is outside the current results."); } } } catch (reason) { issue = (reason as Error).message; }
  const resultsReady = !!result;
  // 기능 : 정렬·페이지 전환 후 새 DOM의 진입점으로 초점을 복원하고 다른 이력 이동에는 적용하지 않는다.
  useEffect(function restoreResultFocus() {
    const intent = resultFocus.current;
    if (!intent || intent.key === nav.location.key) return;
    if (nav.tab !== "expenses" || intent.search !== nav.location.search.replace(/^\?/, "")) { resultFocus.current = null; return; }
    if (!resultsReady) return;
    const frame = requestAnimationFrame(() => {
      const button = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-ledger-result-control]")).find(node => node.dataset.ledgerResultControl === intent.control);
      const target = button && !button.disabled ? button : document.querySelector<HTMLElement>('[aria-label="Expense pages"]');
      target?.focus(); resultFocus.current = null;
    });
    return () => cancelAnimationFrame(frame);
  }, [nav.location.key, nav.location.search, nav.tab, resultsReady]);
  // 기능 : 입력 중 값은 URL에 저장하지 않고 같은 ID 재선택 시 종속 값을 유지한다.
  function change(patch: Partial<ExpenseFilters>) { setLocal(value => ({ ...value, draft: { ...value.draft, ...patch }, error: "" })); }
  // 기능 : 유효한 조건만 적용하고 고객 변경 시 이전 고객의 프로젝트만 폐기한다.
  function apply(patch: Partial<ExpenseFilters> = {}) { if (composing.current) return; const next = { ...local.draft, ...patch, page: patch.page ?? "1" }; if (patch.client !== undefined && patch.client !== local.draft.client && next.project && !choices.data?.projects.some(row => row.id === next.project && (!patch.client || row.clientId === patch.client))) next.project = "";
    try { validateExpenseFilters(next, query.data, choices.data); } catch (reason) { setLocal(value => ({ ...value, draft: next, error: (reason as Error).message })); return; }
    const values = expenseFilterPatch(next), search = new URLSearchParams(nav.location.search); Object.entries(values).forEach(([key, value]) => value === null ? search.delete(key) : search.set(key, value)); expected.current = search.toString(); change(next); if (expected.current !== nav.location.search.replace(/^\?/, "")) nav.update(values); else expected.current = null;
  }
  // 기능 : 닫기는 미적용 입력만 버리고 확정 조건은 유지하며 IME 잔여 상태를 지운다.
  function close() { composing.current = false; setLocal({ key: nav.location.key, draft: applied, open: false, error: "" }); }
  // 기능 : 정렬·페이지 이동은 확정 조건만 소비하며 미적용 초안을 폐기하고 복귀 초점 의도를 남긴다.
  function changeResults(patch: Partial<Pick<ExpenseFilters, "sort" | "direction" | "page">>) {
    if (composing.current || !result) return;
    const next = { ...applied, ...patch, page: patch.page ?? "1" };
    const values = expenseFilterPatch(next), search = new URLSearchParams(nav.location.search);
    Object.entries(values).forEach(([key, value]) => value === null ? search.delete(key) : search.set(key, value));
    resultFocus.current = { key: nav.location.key, search: search.toString(), control: patch.sort ? `sort-${patch.sort}` : Number(next.page) > Number(applied.page) ? "next" : "previous" };
    close(); expected.current = null; nav.update(values);
  }
  // 기능 : 잘못된 URL도 필터 키 자체를 제거하여 실제 복구한다.
  function clear() { expected.current = null; nav.update(expenseFilterPatch(emptyExpenseFilters)); }
  // 기능 : 칩 제거는 현재 확정 조건을 기준으로 수행하여 패널의 미적용 오류를 재사용하지 않는다.
  function remove(key: keyof ExpenseFilters, category?: string) { const next = { ...applied, [key]: key === "categories" ? applied.categories.filter(id => id !== category) : "", page: "1" }; if (key === "currency") { next.min = ""; next.max = ""; } const values = expenseFilterPatch(next); nav.update(values); }
  return { ...local, applied, choices, issue, result, composing, change, apply, changeResults, close, clear, remove, toggle: () => local.open ? close() : setLocal({ key: nav.location.key, draft: applied, open: true, error: "" }), busy: query.isFetching || choices.isFetching };
}
