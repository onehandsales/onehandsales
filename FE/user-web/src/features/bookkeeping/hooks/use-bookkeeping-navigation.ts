import { useEffect, useRef } from "react";
import { readExpenseFilters, validateExpenseFilters } from "../model/expense-filters";
import { useLocation, useNavigate } from "react-router-dom";
import { ledgerPeriod } from "../model/bookkeeping-values";
import type { LedgerCurrency, LedgerPeriod } from "../model/bookkeeping-types";
import { useBookkeepingEntry } from "./use-bookkeeping-entry";
export type LedgerTab = "overview" | "expenses" | "income" | "categories";
export const defaultLedgerPeriod: LedgerPeriod = { from: "2024-01-01", to: "2024-02-06", currency: "USD" };
// 기능 : 장부 조회 조건·은행 소개 진입을 URL로 구분하고 query·hash·state를 보존한다.
export function useBookkeepingNavigation() {
  const location = useLocation(); const navigate = useNavigate(); const search = new URLSearchParams(location.search); const entry = useBookkeepingEntry();
  const periodFocus = useRef<{value: LedgerPeriod;control:'range'|'currency';owner: Element | null} | null>(null);
  // 기능 : 기간 확인·통화 선택으로 교체된 진입점에만 초점을 복원하고 다른 이력 이동은 가로채지 않는다.
  useEffect(function restorePeriodFocus(){const target=periodFocus.current;periodFocus.current=null;if(!target)return;const params=new URLSearchParams(location.search);if(params.get('from')!==target.value.from||params.get('to')!==target.value.to||params.get('currency')!==target.value.currency)return;const frame=requestAnimationFrame(()=>{if(entry.isCurrent()&&(document.activeElement===target.owner||document.activeElement===document.body))document.querySelector<HTMLElement>(`[data-overview-period="${target.control}"]`)?.focus();});return()=>cancelAnimationFrame(frame);},[location.key,location.search,entry]);
  const tab = (search.get("tab") ?? "overview") as LedgerTab;
  const period = { from: search.get("from") ?? defaultLedgerPeriod.from, to: search.get("to") ?? defaultLedgerPeriod.to, currency: (search.get("currency") ?? "USD") as LedgerCurrency };
  if (!search.has("to") && period.from > period.to) period.to = period.from; if (!search.has("from") && period.to < period.from) period.from = period.to;
  let invalid = !["overview", "expenses", "income", "categories"].includes(tab) || (search.has("expense") && (tab !== "expenses" || !search.get("expense")?.trim())) || (search.has("income") && (tab !== "income" || !search.get("income")?.trim()));
  const bank = search.has("bank");
  if (bank && (search.get("bank") !== "connect" || tab !== "expenses" || search.has("expense") || search.has("income"))) invalid = true;
  const bankSearch = new URLSearchParams(location.search); bankSearch.set("bank", "connect"); bankSearch.set("tab", "expenses"); bankSearch.delete("expense"); bankSearch.delete("income");
  const bankTarget = { pathname: location.pathname, search: bankSearch.toString(), hash: location.hash };
  try { if (tab === "expenses") validateExpenseFilters(readExpenseFilters(location.search)); else ledgerPeriod(period); } catch { invalid = true; }
  // 기능 : 확인된 조건·외부 문맥을 보존하고 비용의 전체 범위에서 집계 탭으로 갈 때만 빈 조건을 기본 기간으로 전환한다.
  function update(patch: Record<string, string | null>, replace = false) {
    if (!entry.isCurrent()) return;
    // 1. 호출자가 확정한 조건과 상세 이탈만 URL에 반영한다.
    const next = new URLSearchParams(location.search);
    for (const [key, value] of Object.entries(patch)) { if (value === null) next.delete(key); else next.set(key, value); }
    if (patch.tab && patch.tab !== "expenses") { next.delete("expense"); next.delete("bank"); }
    if (patch.tab && patch.tab !== "income") next.delete("income");
    // 2. 유효한 비용의 '전체'는 필수 기간·단일 통화를 사용하는 탭에서 기존 기본값으로 표시한다.
    if (tab === "expenses" && !invalid && patch.tab && patch.tab !== "expenses") {
      for (const key of ["from", "to", "currency"]) if (next.get(key) === "") next.delete(key);
    }
    // 3. 직접 입력한 잘못된 집계 URL은 정규화로 숨기지 않고 이전 이력도 보존한다.
    navigate({ pathname: "/app/bookkeeping", search: next.toString(), hash: location.hash }, { replace, state: location.state });
  }
  // 기능 : 확정 기간과 통화만 URL에 적용하고 필터 초안·그룹 상태는 복사하지 않는다.
  function applyPeriod(value:LedgerPeriod,control:'range'|'currency'){if(!entry.isCurrent()||(value.from===period.from&&value.to===period.to&&value.currency===period.currency))return;periodFocus.current={value,control,owner:document.activeElement};update(value);}
  // 기능 : 잘못된 값은 실제 URL에서 제거하여 새 조회가 가능하게 한다.
  function recover() { update({ tab: ["overview", "expenses", "income", "categories"].includes(tab) ? tab : "overview", from: null, to: null, currency: null, expense: null, income: null, bank: null, estatus: null, ecategory: null, eclient: null, eproject: null, emin: null, emax: null, ereceipt: null, eq: null, esort: null, edir: null, epage: null }, true); }
  return { location, tab, period, invalid, bank, bankTarget, update, recover, applyPeriod };
}
