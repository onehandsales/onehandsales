import { QueryScope } from "@/app/providers/query-scope";
import { useLocale } from "@/lib/i18n/use-locale";
import { Dialog } from "@/components/ui/dialog";
import { useEffect,useRef } from "react";
import { useLocation,useNavigate } from "react-router-dom";
import { useBookkeepingStore } from "../data/bookkeeping-context";
import { useBookkeeping } from "../hooks/use-bookkeeping";
import type { LedgerExpense } from "../model/bookkeeping-types";
import { ExpenseEditor } from "./expense-editor";

// 기능 : 전역 비용 생성도 장부 시나리오 변경 때 이전 조회·입력·요청을 폐기한다.
export function ExpenseCreateHost() {
  const { state } = useBookkeepingStore();
  return <QueryScope key={state.contextRevision}><ExpenseCreateContent /></QueryScope>;
}

// 기능 : 현재 화면의 비용 생성 의도를 기존 장부 권한·편집기·저장 ID 재조회에 연결한다.
function ExpenseCreateContent() {
  const { t } = useLocale();
  const query = useBookkeeping(); const location = useLocation(); const navigate = useNavigate(); const root = useRef<HTMLDivElement>(null); const retryFocus = useRef(false); const closed = useRef(false);
  // 기능 : 재시도 렌더 완료 후 사라진 버튼의 초점만 복구하고 살아 있는 사용자 초점은 유지한다.
  useEffect(function restoreRetryFocus() {
    if (!query.entry.isCurrent() || closed.current || !retryFocus.current || query.isFetching) return;
    retryFocus.current = false;
    if (document.activeElement === document.body) root.current?.querySelector<HTMLElement>("[data-dialog-heading]")?.focus();
  }, [query.isFetching, query.isError, query.entry]);
  // 기능 : 취소는 create만 제거하고 출발 query/hash/state와 저장 기록을 보존한다.
  function close() {
    if (!query.entry.isCurrent() || closed.current) return; closed.current = true;
    const next = new URLSearchParams(location.search); next.delete("create"); next.delete("expenseProject");
    void navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { replace: true, preventScrollReset: true, state: location.state });
  }
  // 기능 : 실제 비용 ID를 열면서 기존 필터·query·대시보드 복귀 문맥을 보존한다.
  function saved(row: LedgerExpense) {
    if (!query.entry.isCurrent() || closed.current) return; closed.current = true;
    const search = new URLSearchParams(location.search); for (const key of ["create", "expenseProject", "income", "bank", "task", "applyTemplate", "timeEntry"]) search.delete(key); search.set("tab", "expenses"); search.set("expense", row.id);
    const origin = new URLSearchParams(location.search); origin.delete("create"); origin.delete("expenseProject");
    const state = /^\/app\/*$/i.test(location.pathname) ? { ...location.state, dashboardReturn: { workspaceId: query.scope.workspaceId, pathname: "/app", search: origin.size ? `?${origin}` : "", hash: location.hash, state: location.state } } : /^\/app\/projects\//.test(location.pathname) || ["income", "bank", "task", "applyTemplate", "timeEntry"].some(key => origin.has(key)) ? { ...location.state, expenseCreateOrigin: { workspaceId: query.scope.workspaceId, pathname: location.pathname, search: `?${origin}`, hash: location.hash, state: location.state } } : location.state;
    void navigate({ pathname: "/app/bookkeeping", search: search.toString(), hash: location.hash }, { replace: true, state });
  }
  if (!query.editable) return <Dialog title={t({ key: "ledger.newExpense" })} onClose={close}><p role="alert">{t({ key: "ledger.expenseCreateDenied" })}</p></Dialog>;
  // 기능 : 최초 문맥의 조회를 명시적으로 재시도하고 초점 복구 의도를 렌더 완료에 연결한다.
  function retry() { if (!closed.current) retryFocus.current = !!query.retry(); }
  const preparation = query.isError ? <div role="alert"><p>{t({ key: "ledger.expenseCreateReadError" })}</p><button type="button" onClick={retry}>{t({ key: "ledger.expenseCreateRetry" })}</button></div> : !query.data ? <p role="status">{t({ key: "ledger.expenseCreateLoading" })}</p> : undefined;
  return <div ref={root}><ExpenseEditor projectId={new URLSearchParams(location.search).get("expenseProject") ?? undefined} scope={query.scope} categories={query.data?.categories ?? []} preparation={preparation} onClose={close} onSaved={saved} /></div>;
}
