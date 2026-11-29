import { useEffect, useRef } from "react";
import { readExpenseFilters, validateExpenseFilters } from "../model/expense-filters";
import { useLocation, useNavigate } from "react-router-dom";
import { ledgerPeriod } from "../model/bookkeeping-values";
import type { LedgerCurrency, LedgerPeriod } from "../model/bookkeeping-types";
export type LedgerTab = "overview" | "expenses" | "income" | "categories";
export const defaultLedgerPeriod: LedgerPeriod = { from: "2024-01-01", to: "2024-02-06", currency: "USD" };
// 기능 : 확정 조회 조건을 URL에 두고 탭 이동에서도 query·hash·state를 유지한다.
export function useBookkeepingNavigation() {
  const location = useLocation(); const navigate = useNavigate(); const search = new URLSearchParams(location.search);
  const periodFocus = useRef<{value: LedgerPeriod;control:'range'|'currency'} | null>(null);
  // 기능 : 기간 확인·통화 선택으로 교체된 진입점에만 초점을 복원하고 다른 이력 이동은 가로채지 않는다.
  useEffect(function restorePeriodFocus(){const target=periodFocus.current;periodFocus.current=null;if(!target)return;const params=new URLSearchParams(location.search);if(params.get('from')!==target.value.from||params.get('to')!==target.value.to||params.get('currency')!==target.value.currency)return;const frame=requestAnimationFrame(()=>document.querySelector<HTMLElement>(`[data-overview-period="${target.control}"]`)?.focus());return()=>cancelAnimationFrame(frame);},[location.key,location.search]);
  const tab = (search.get("tab") ?? "overview") as LedgerTab;
  const period = { from: search.get("from") ?? defaultLedgerPeriod.from, to: search.get("to") ?? defaultLedgerPeriod.to, currency: (search.get("currency") ?? "USD") as LedgerCurrency };
  if (!search.has("to") && period.from > period.to) period.to = period.from; if (!search.has("from") && period.to < period.from) period.from = period.to;
  let invalid = !["overview", "expenses", "income", "categories"].includes(tab) || (search.has("expense") && (tab !== "expenses" || !search.get("expense")?.trim())) || (search.has("income") && (tab !== "income" || !search.get("income")?.trim()));
  try { if (tab === "expenses") validateExpenseFilters(readExpenseFilters(location.search)); else ledgerPeriod(period); } catch { invalid = true; }
  // 기능 : 확인된 조건을 이력에 저장하고 탭 이동은 이전 상세만 폐기하며 외부 query를 보존한다.
  function update(patch: Record<string, string | null>, replace = false) { const next = new URLSearchParams(location.search); Object.entries(patch).forEach(([key, value]) => { if (value === null) next.delete(key); else next.set(key, value); }); if (patch.tab && patch.tab !== "expenses") next.delete("expense"); if (patch.tab && patch.tab !== "income") next.delete("income"); navigate({ pathname: "/app/bookkeeping", search: next.toString(), hash: location.hash }, { replace, state: location.state }); }
  // 기능 : 확정 기간과 통화만 URL에 적용하고 필터 초안·그룹 상태는 복사하지 않는다.
  function applyPeriod(value:LedgerPeriod,control:'range'|'currency'){if(value.from===period.from&&value.to===period.to&&value.currency===period.currency)return;periodFocus.current={value,control};update(value);}
  // 기능 : 잘못된 값은 실제 URL에서 제거하여 새 조회가 가능하게 한다.
  function recover() { update({ tab: ["overview", "expenses", "income", "categories"].includes(tab) ? tab : "overview", from: null, to: null, currency: null, expense: null, income: null, estatus: null, ecategory: null, eclient: null, eproject: null, emin: null, emax: null, ereceipt: null, eq: null, esort: null, edir: null, epage: null }, true); }
  return { location, tab, period, invalid, update, recover, applyPeriod };
}
