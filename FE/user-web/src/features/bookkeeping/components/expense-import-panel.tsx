import { useLocale } from "@/lib/i18n/use-locale";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { FilePlus2,X } from "lucide-react";
import type { ChangeEvent,CompositionEvent,FormEvent,KeyboardEvent,MouseEvent } from "react";
import { useEffect,useId,useMemo,useRef,useState } from "react";
import { Link,useLocation } from "react-router-dom";
import { useExpenseImport } from "../hooks/use-expense-import";
import { csvMappingComplete, validateExpenseCsv } from "../model/expense-csv";
import { displayLedgerDate, displayLedgerMoney, ledgerError } from "../model/ledger-presentation";
import { ExpenseImportMapping } from "./expense-import-mapping";
const importTypes = { Clients: "ledger.importClients", "Paid Invoices": "ledger.importPaidInvoices", "Time Entries": "ledger.importTimeEntries", Expenses: "ledger.expenses" } as const;
type ImportType = keyof typeof importTypes;
// 기능 : 인라인 가져오기 단계와 보이는 파일 선택 진입점을 제공하고 행 오류·저장 재조회를 분리한다.
export function ExpenseImportPanel({ openExpenses = false }: { openExpenses?: boolean }) {
  const { t, locale } = useLocale();
  const form = useExpenseImport(), location = useLocation(); const [type, setType] = useState<ImportType | "">(openExpenses ? "Expenses" : ""); const [help, setHelp] = useState<"template" | "support" | null>(null); const fileInput = useRef<HTMLInputElement>(null), helpVersion = useRef(0); const version = helpVersion.current;
  const helpComposition = useRef({ active: false, settling: false, ticket: 0 });
  const issuesId = useId();
  const { mapping, selection } = form;
  const validation = useMemo(() => selection && csvMappingComplete(selection.parsed, mapping)
    ? validateExpenseCsv(selection.parsed, mapping) : null, [selection, mapping]);
  // 기능 : 공통 경로 이동 뒤 초점을 소유한 현재 가져오기 진입만 파일 단계의 제목으로 이어 준다.
  useEffect(function focusImportEntry() {
    if (!openExpenses) return;
    const frame = requestAnimationFrame(() => {
      const target = form.heading.current;
      const active = document.activeElement;
      if (target && form.entry.isCurrent() && (active === document.body || active === target.closest("main"))) target.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [openExpenses, form.entry, form.heading]);
  const busy = ["reading", "processing", "reading-saved"].includes(form.phase);
  // 기능 : 도움말 조합과 종료 예약만 폐기해 상위 가져오기 입력에는 영향을 주지 않는다.
  function clearHelpComposition() { const value = helpComposition.current; value.active = false; value.settling = false; value.ticket++; }
  // 기능 : 이탈·StrictMode 정리에서 도움말의 남은 조합 종료 예약을 무효화한다.
  useEffect(function helpLifetime() { return clearHelpComposition; }, []);
  // 기능 : 같은 종류는 입력을 유지하고 다른 종류는 기존 파일·매핑 초안을 폐기한다.
  function changeType(value: ImportType | "") { if (!form.isCurrent() || value === type || form.isBusy()) return; form.newImport(); setType(value); }
  // 기능 : 현재 안내 열기 차수의 제어만 처리해 이전 닫기가 재열린 창을 닫지 않게 한다.
  function changeHelp(value: "template" | "support" | null) { if (!form.isCurrent() || version !== helpVersion.current || value && form.isBusy()) return; clearHelpComposition(); helpVersion.current++; setHelp(value); }
  // 기능 : 현재 방문의 저장 결과 링크만 이동한다.
  function guardLink(event: MouseEvent) { if (!form.isCurrent()) event.preventDefault(); }
  // 기능 : 현재 파일 단계에서만 보이는 버튼으로 로컬 선택기를 연다.
  function openFileChooser() { if (form.isCurrent() && form.canWrite && ["file", "reading"].includes(form.phase)) fileInput.current?.click(); }
  // 기능 : 선택값을 읽은 뒤 input을 비워 같은 파일 재선택을 허용한다.
  function selectFile(event: ChangeEvent<HTMLInputElement>) { if (!form.isCurrent()) return; const file = event.currentTarget.files?.[0]; event.currentTarget.value = ""; void form.chooseFile(file); }
  // 기능 : 현재 도움말의 조합만 별도로 시작하고 상위 입력의 조합은 기존 저장 보호에 전달한다.
  function startComposition(event: CompositionEvent) {
    if (!form.isCurrent() || version !== helpVersion.current) return;
    if (!(event.target as Element).closest("dialog")) { form.compositionStart(); return; }
    event.stopPropagation(); if (!help) return; clearHelpComposition(); helpComposition.current.active = true;
  }
  // 기능 : 도움말의 조합 종료 직후 Enter만 막고 이전 창의 종료 예약은 새 창에 적용하지 않는다.
  function endComposition(event: CompositionEvent) {
    if (!form.isCurrent() || version !== helpVersion.current) return;
    if (!(event.target as Element).closest("dialog")) { form.compositionEnd(); return; }
    event.stopPropagation(); const value = helpComposition.current; if (!help || !value.active) return;
    value.active = false; value.settling = true; const ticket = ++value.ticket;
    // 기능 : 같은 창·방문·조합의 종료 보호만 다음 처리 구간에 해제한다.
    queueMicrotask(function releaseHelpComposition() { if (form.isCurrent() && version === helpVersion.current && ticket === value.ticket) value.settling = false; });
  }
  // 기능 : 도움말 버튼의 일반 Enter는 허용하고 조합 확정과 상위 저장·취소의 수명은 분리한다.
  function handleKey(event: KeyboardEvent) {
    if (!form.isCurrent() || version !== helpVersion.current) return;
    const nativeComposition = event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229;
    if ((event.target as Element).closest("dialog")) {
      event.stopPropagation(); if (event.key === "Enter" && (nativeComposition || helpComposition.current.active || helpComposition.current.settling)) event.preventDefault(); return;
    }
    if (event.key === "Enter" && (help || nativeComposition || form.compositionBlocked())) event.preventDefault();
    if (event.key === "Escape" && !help && form.phase !== "done" && !form.compositionBlocked()) form.clear();
  }
  // 기능 : 안내 창 밖의 명시적 제출만 현재 매핑 저장으로 전달한다.
  function submit(event: FormEvent) { event.preventDefault(); if (!help) void form.submit(); }
  // 기능 : 기존 목록 조건에 새 비용 ID만 추가하고 설정 복귀 문맥을 남긴다.
  function expenseLink(id?: string) {
    const search = new URLSearchParams(location.search);
    search.set("tab", "expenses");
    ["expense", "income", "bank"].forEach(key => search.delete(key));
    if (id) search.set("expense", id);
    const origin = location.state?.ledgerImportOrigin;
    const hash = origin?.workspaceId === form.scope.workspaceId && origin.actorId === form.scope.actorId && typeof origin.hash === "string"
      ? origin.hash : location.hash;
    return { pathname: "/app/bookkeeping", search: search.toString(), hash };
  }
  if (!form.canRead) return <section className="expense-csv" role="alert"><h2 tabIndex={-1} ref={form.heading}>{t({ key: "ledger.importData" })}</h2><p>{t({ key: "ledger.importUnavailable" })}</p></section>;
  return <section className="expense-csv" id="expense-import" onCompositionStart={startComposition} onCompositionEnd={endComposition} onKeyDown={handleKey}>
    <h2 tabIndex={-1} ref={form.heading}>{t({ key: "ledger.importData" })}</h2>
    <label className="expense-csv-type">{t({ key: "ledger.importTypeLabel" })}<select aria-label={t({ key: "ledger.importType" })} value={type} disabled={busy} onChange={event => changeType(event.target.value as ImportType | "")}><option value="">{t({ key: "ledger.select" })}</option>{(Object.keys(importTypes) as ImportType[]).map(value => <option key={value} value={value}>{t({ key: importTypes[value] })}</option>)}</select></label>
    {!form.canWrite && <p role="status">{t({ key: "ledger.importOwner" })}</p>}
    {type && type !== "Expenses" && <p role="status">{t({ key: "ledger.importUnsupported", values: { type: t({ key: importTypes[type] }) } })}</p>}
    {type === "Expenses" && <>
      {form.phase === "file" || form.phase === "reading" ? <>
        <div className="expense-csv-info"><p>{t({ key: "ledger.importFields" })}</p><ul><li>{t({ key: "ledger.requiredName" })}</li><li>{t({ key: "ledger.requiredAmount" })}</li><li>{t({ key: "ledger.requiredDate" })}</li><li>{t({ key: "ledger.billable" })}</li><li>{t({ key: "ledger.currency" })}</li></ul><hr/><p>{t({ key: "ledger.importPolicy" })}</p><button className="expense-csv-link" onClick={() => changeHelp("template")}>{t({ key: "ledger.importTemplate" })}</button></div>
        <p className="expense-csv-file-label">{t({ key: "ledger.uploadCsv" })}</p><input ref={fileInput} className="visually-hidden" type="file" tabIndex={-1} accept=".csv,text/csv" aria-label={t({ key: "ledger.chooseCsv" })} disabled={!form.canWrite} onChange={selectFile}/>
        <div className="expense-csv-file"><button type="button" disabled={!form.canWrite} onClick={openFileChooser}><FilePlus2 size={18} aria-hidden="true"/>{form.selection?.name ?? t({ key: "ledger.includeCsv" })}</button>{form.selection && <button aria-label={t({ key: "ledger.removeCsv" })} onClick={form.clear}><X size={18} aria-hidden="true"/></button>}</div>

        {form.phase === "reading" && <p role="status">{t({ key: "ledger.readingCsv" })}</p>}
        {form.error && <div role="alert"><p>{ledgerError(locale, form.error)}</p><Button variant="secondary" onClick={() => void form.retryRead()}>{t({ key: "ledger.retryCsvRead" })}</Button></div>}
        <div className="expense-csv-actions"><Button variant="secondary" onClick={form.clear}>{t({ key: "ledger.cancel" })}</Button><Button disabled={!form.selection || !!form.error || busy || !form.canWrite} onClick={form.startMapping}>{t({ key: "ledger.importCsv" })}</Button></div>
      </> : null}
      {form.phase === "mapping" && form.selection && <form onSubmit={submit}>
        <div className="expense-csv-info"><p>{t({ key: "ledger.mapHelp" })} <button type="button" className="expense-csv-link" onClick={() => changeHelp("support")}>{t({ key: "ledger.support" })}</button></p></div>
        <ExpenseImportMapping selection={form.selection} mapping={form.mapping} onChange={form.changeMapping} issuesId={issuesId} issues={validation?.issues}/>
        <p className="expense-csv-policy">{t({ key: "ledger.recordsPolicy", values: { name: form.selection.name, count: form.selection.parsed.records.length } })}</p>
        {validation && <section id={issuesId} className="expense-csv-validation">
          {validation.issues.length ? <>
            <h3>{t({ key: "ledger.reviewRows" })}</h3>
            <ul tabIndex={0}>{validation.issues.map(issue => <li key={`${issue.recordId}:${issue.field}`}>
              {t({ key: "ledger.csvLine", values: { line: issue.line, message: ledgerError(locale, issue.message) } })}
            </li>)}</ul>
          </> : <p role="status">{t({ key: "ledger.readyRows", values: { count: validation.rows.length } })}</p>}
        </section>}
        <div className="expense-csv-actions"><Button variant="secondary" onClick={form.clear}>{t({ key: "ledger.cancel" })}</Button><Button type="submit" disabled={!form.canWrite || !csvMappingComplete(form.selection.parsed, form.mapping)}>{t({ key: "ledger.importData" })}</Button></div>
      </form>}
      {(form.phase === "processing" || form.phase === "reading-saved") && <><div className="expense-csv-progress" role="status"><strong>{form.phase === "processing" ? t({ key: "ledger.importProgress" }) : t({ key: "ledger.importReadingSaved" })}</strong><span aria-hidden="true">· · ● ●</span></div><Button variant="secondary" onClick={form.clear}>{form.phase === "processing" ? t({ key: "ledger.cancelImport" }) : t({ key: "ledger.cancelLookup" })}</Button></>}
      {form.phase === "error" && <div className="expense-csv-errors" role="alert"><strong>{t({ key: "ledger.importFailed" })} <button className="expense-csv-link" onClick={form.editMapping}>{t({ key: "ledger.reviseMapping" })}</button></strong>{form.issues.length ? <ul>{form.issues.map(issue => <li key={`${issue.recordId}:${issue.field}`}>{t({ key: "ledger.csvLine", values: { line: issue.line, message: ledgerError(locale, issue.message) } })}</li>)}</ul> : <p>{ledgerError(locale, form.error)}</p>}<p>{form.selection?.name} · {t({ key: "ledger.nothingImported" })}</p><div className="expense-csv-actions"><Button variant="secondary" onClick={form.clear}>{t({ key: "ledger.chooseOtherCsv" })}</Button><Button onClick={() => void form.submit()}>{t({ key: "ledger.retryImport" })}</Button></div></div>}
      {form.phase === "saved-error" && <div role="alert" data-import-request={form.receipt?.id}><p>{ledgerError(locale, form.error)}</p><p>{t({ key: "ledger.savedImport" })}</p><Button onClick={() => void form.readSaved()}>{t({ key: "ledger.reloadImported" })}</Button></div>}
      {form.phase === "done" && form.receipt && <div className="expense-csv-result"><p role="status">{t({ key: "ledger.importResult", values: { count: form.savedRows.length } })}</p><p>{t({ key: "ledger.importListHint" })}</p><ul>{form.savedRows.map(row => <li key={row.id} data-expense-id={row.id}><Link onClick={guardLink} to={expenseLink(row.id)} state={{ ...location.state, importReturn: { actorId: form.scope.actorId, workspaceId: form.scope.workspaceId, pathname: location.pathname, search: location.search, hash: location.hash, state: location.state } }}>{row.name}</Link> · {displayLedgerMoney(locale, row.amountMinor, row.currency)} · {displayLedgerDate(locale, row.day)}</li>)}</ul><Link onClick={guardLink} to={expenseLink()} state={{ ...location.state, importReturn: { actorId: form.scope.actorId, workspaceId: form.scope.workspaceId, pathname: location.pathname, search: location.search, hash: location.hash, state: location.state } }}>{t({ key: "ledger.viewImported" })}</Link><Button variant="secondary" onClick={form.newImport}>{t({ key: "ledger.newImport" })}</Button></div>}
    </>}
    {help && <Dialog key={version} canRestoreFocus={form.isCurrent} title={help === "template" ? t({ key: "ledger.csvTemplateTitle" }) : t({ key: "ledger.csvHelpTitle" })} onClose={() => changeHelp(null)}>{help === "template" ? <><pre>Name,Amount,Date,Billable,Currency</pre><p>{t({ key: "ledger.csvContract" })}</p></> : <p>{t({ key: "ledger.csvHelp" })}</p>}<Button variant="secondary" onClick={() => changeHelp(null)}>{t({ key: "ledger.close" })}</Button></Dialog>}
  </section>;
}
