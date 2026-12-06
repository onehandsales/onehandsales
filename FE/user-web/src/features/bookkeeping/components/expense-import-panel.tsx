import type { ChangeEvent, CompositionEvent, FormEvent, KeyboardEvent, MouseEvent } from "react";
import { useState, useRef, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { FilePlus2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { useExpenseImport } from "../hooks/use-expense-import";
import { csvMappingComplete } from "../model/expense-csv";
import { ExpenseImportMapping } from "./expense-import-mapping";
// 기능 : 인라인 가져오기 단계와 보이는 파일 선택 진입점을 제공하고 행 오류·저장 재조회를 분리한다.
export function ExpenseImportPanel() {
  const form = useExpenseImport(), location = useLocation(); const [type, setType] = useState(""); const [help, setHelp] = useState<"template" | "support" | null>(null); const fileInput = useRef<HTMLInputElement>(null), helpVersion = useRef(0); const version = helpVersion.current;
  const helpComposition = useRef({ active: false, settling: false, ticket: 0 });
  const busy = ["reading", "processing", "reading-saved"].includes(form.phase);
  // 기능 : 도움말 조합과 종료 예약만 폐기해 상위 가져오기 입력에는 영향을 주지 않는다.
  function clearHelpComposition() { const value = helpComposition.current; value.active = false; value.settling = false; value.ticket++; }
  // 기능 : 이탈·StrictMode 정리에서 도움말의 남은 조합 종료 예약을 무효화한다.
  useEffect(function helpLifetime() { return clearHelpComposition; }, []);
  // 기능 : 같은 종류는 입력을 유지하고 다른 종류는 기존 파일·매핑 초안을 폐기한다.
  function changeType(value: string) { if (!form.isCurrent() || value === type || form.isBusy()) return; form.newImport(); setType(value); }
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
  function expenseLink(id?: string) { const search = new URLSearchParams(location.search); search.set("tab", "expenses"); ["expense", "income", "bank"].forEach(key => search.delete(key)); if (id) search.set("expense", id); return { pathname: "/app/bookkeeping", search: search.toString(), hash: location.hash }; }
  if (!form.canRead) return <section className="expense-csv" role="alert"><h2 tabIndex={-1} ref={form.heading}>Import Data</h2><p>Import data is unavailable in this access scenario.</p></section>;
  return <section className="expense-csv" onCompositionStart={startComposition} onCompositionEnd={endComposition} onKeyDown={handleKey}>
    <h2 tabIndex={-1} ref={form.heading}>Import Data</h2>
    <label className="expense-csv-type">What type of data do you want to import?<select aria-label="Import data type" value={type} disabled={busy} onChange={event => changeType(event.target.value)}><option value="">Select...</option>{["Clients", "Paid Invoices", "Time Entries", "Expenses"].map(value => <option key={value}>{value}</option>)}</select></label>
    {!form.canWrite && <p role="status">Only the workspace owner can import expenses in this local preview.</p>}
    {type && type !== "Expenses" && <p role="status">{type} import is not available in this preview. Choose Expenses to import local CSV data.</p>}
    {type === "Expenses" && <>
      {form.phase === "file" || form.phase === "reading" ? <>
        <div className="expense-csv-info"><p>Please attach a CSV file below. The following fields are supported:</p><ul><li>Name (required)</li><li>Amount (required)</li><li>Date (required in YYYY-MM-DD format)</li><li>Billable</li><li>Currency</li></ul><hr/><p>All expenses are imported uncategorized. Currency accepts only ISO currency codes. The date value must be in YYYY-MM-DD format.</p><button className="expense-csv-link" onClick={() => changeHelp("template")}>Download a CSV template for importing Expenses data</button></div>
        <p className="expense-csv-file-label">Upload a CSV to import:</p><input ref={fileInput} className="visually-hidden" type="file" tabIndex={-1} accept=".csv,text/csv" aria-label="Choose local CSV" disabled={!form.canWrite} onChange={selectFile}/>
        <div className="expense-csv-file"><button type="button" disabled={!form.canWrite} onClick={openFileChooser}><FilePlus2 size={18}/>{form.selection?.name ?? "Include a file attachment"}</button>{form.selection && <button aria-label="Remove selected CSV" onClick={form.clear}><X size={18}/></button>}</div>
        <p className="expense-csv-policy">Local file only · UTF-8 CSV, up to 2 MB / 1,000 records. USD, EUR and GBP; blank currency uses USD. Positive amounts only. No server upload.</p>
        {form.phase === "reading" && <p role="status">Reading local CSV…</p>}
        {form.error && <div role="alert"><p>{form.error}</p><Button variant="secondary" onClick={() => void form.retryRead()}>Retry file read</Button></div>}
        <div className="expense-csv-actions"><Button variant="secondary" onClick={form.clear}>Cancel</Button><Button disabled={!form.selection || !!form.error || busy || !form.canWrite} onClick={form.startMapping}>Import CSV</Button></div>
      </> : null}
      {form.phase === "mapping" && form.selection && <form onSubmit={submit}>
        <div className="expense-csv-info"><p>Please choose how your file headers match the data structure on Bonsai. Once you select a header, we'll show you a sample of the imported data. Need help? <button type="button" className="expense-csv-link" onClick={() => changeHelp("support")}>Contact Support</button></p></div>
        <ExpenseImportMapping selection={form.selection} mapping={form.mapping} onChange={form.changeMapping}/>
        <p className="expense-csv-policy">{form.selection.name} · {form.selection.parsed.records.length} records. Samples show raw text; all records are validated before any expense is saved.</p>
        <div className="expense-csv-actions"><Button variant="secondary" onClick={form.clear}>Cancel</Button><Button type="submit" disabled={!form.canWrite || !csvMappingComplete(form.selection.parsed, form.mapping)}>Import Data</Button></div>
      </form>}
      {(form.phase === "processing" || form.phase === "reading-saved") && <><div className="expense-csv-progress" role="status"><strong>{form.phase === "processing" ? "Importing your expenses, please wait…" : "Expenses saved locally. Reading saved expenses…"}</strong><span aria-hidden="true">· · ● ●</span></div><Button variant="secondary" onClick={form.clear}>{form.phase === "processing" ? "Cancel import" : "Cancel lookup"}</Button></>}
      {form.phase === "error" && <div className="expense-csv-errors" role="alert"><strong>Sorry, we failed to import your expenses. Fix your CSV file and <button className="expense-csv-link" onClick={form.editMapping}>try again.</button></strong>{form.issues.length ? <ul>{form.issues.map(issue => <li key={`${issue.recordId}:${issue.field}`}>Line {issue.line} - {issue.message}</li>)}</ul> : <p>{form.error}</p>}<p>{form.selection?.name} · No expenses were saved. Line numbers refer to the starting physical line of each CSV record.</p><div className="expense-csv-actions"><Button variant="secondary" onClick={form.clear}>Choose another file</Button><Button onClick={() => void form.submit()}>Retry same import</Button></div></div>}
      {form.phase === "saved-error" && <div role="alert"><p>{form.error}</p><p>Saved request: {form.receipt?.id}. Importing again is not required.</p><Button onClick={() => void form.readSaved()}>Read saved expenses</Button></div>}
      {form.phase === "done" && form.receipt && <div className="expense-csv-result"><p role="status">{form.savedRows.length} expenses saved and read back in this local preview.</p><p>Current list filters, period, currency and personal-expense settings may hide these records.</p><ul>{form.savedRows.map(row => <li key={row.id}><Link onClick={guardLink} to={expenseLink(row.id)} state={{ ...location.state, importReturn: { actorId: form.scope.actorId, workspaceId: form.scope.workspaceId, pathname: location.pathname, search: location.search, hash: location.hash, state: location.state } }}>{row.name}</Link> · {row.currency} {(row.amountMinor / 100).toFixed(2)} · {row.day}<small>{row.id}</small></li>)}</ul><Link onClick={guardLink} to={expenseLink()} state={{ ...location.state, importReturn: { actorId: form.scope.actorId, workspaceId: form.scope.workspaceId, pathname: location.pathname, search: location.search, hash: location.hash, state: location.state } }}>View expenses</Link><Button variant="secondary" onClick={form.newImport}>Import another file</Button></div>}
    </>}
    {help && <Dialog key={version} canRestoreFocus={form.isCurrent} title={help === "template" ? "CSV template · Local preview" : "Import help"} onClose={() => changeHelp(null)}>{help === "template" ? <><p>Local column contract; the original template file is unavailable. No file is downloaded.</p><pre>Name,Amount,Date,Billable,Currency</pre><p>Blank Billable becomes false. Blank Currency becomes USD. Dates use YYYY-MM-DD, 1900–2100; amounts are greater than 0 with up to two decimals.</p></> : <p>Choose the matching columns, review the samples, and correct the reported records. This preview does not send support messages.</p>}<Button variant="secondary" onClick={() => changeHelp(null)}>Close</Button></Dialog>}
  </section>;
}
