import { useEffect, useRef, type KeyboardEvent } from "react";
import { CloudDownload } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import type { useExpenseExport } from "../hooks/use-expense-export";

// 기능 : 관찰된 문서·잎·구름 삽화를 코드로 표시하며 원본 자산 일치 인증과 구분한다.
function ExportArtwork() {
  return <svg className="ledger-export-art" viewBox="0 0 210 190" aria-hidden="true"><rect x="24" y="20" width="142" height="150" rx="10" fill="#edf4ec" /><path d="M10 61C40 24 64 10 88 14S126 23 155 7C125 27 125 47 102 57S43 71 10 61Z" fill="#3f6d49" /><rect x="65" y="32" width="140" height="158" rx="5" fill="#f2f5f1" /><rect x="60" y="28" width="140" height="158" rx="5" fill="#fcfcfc" /><rect x="70" y="38" width="120" height="138" rx="2" fill="#fcfcfc" stroke="#e6eee5" /><path d="M102 57H162" stroke="#618169" strokeWidth="6" strokeLinecap="round" />{[78, 86, 94, 104, 112, 120, 130, 138, 152].map((y, i) => <path key={y} d={`M80 ${y}H${i % 3 === 0 ? 174 : i % 2 ? 150 : 112}`} stroke="#edf3eb" strokeWidth="4" strokeLinecap="round" />)}<circle cx="162" cy="151" r="17" stroke="#62915a" fill="#fcfcfc" /><CloudDownload x="150" y="139" width="24" height="24" color="#62915a" strokeWidth="1.5" /></svg>;
}

// 기능 : 생성·준비·실패·메모리 CSV 표시를 분리하고 다운로드 수신 성공은 만들지 않는다.
export function ExpenseExportDialog({ form }: { form: ReturnType<typeof useExpenseExport> }) {
  const stateRef = useRef<HTMLDivElement>(null), actionRef = useRef<HTMLButtonElement>(null), retryFocus = useRef(false);
  // 기능 : 재시도로 맡긴 초점만 준비·오류 버튼에 복원하고 사용자가 이동한 닫기 초점은 가로채지 않는다.
  useEffect(function restoreRetryFocus() {
    if (!form.current() || !retryFocus.current || form.phase === "generating") return;
    retryFocus.current = false;
    if (document.activeElement === stateRef.current) actionRef.current?.focus();
  }, [form]);
  // 기능 : 제거될 재시도 버튼에서 유지되는 생성 영역으로 초점을 옮긴 후 같은 요청을 재시도한다.
  function retry() {
    if (!form.generate()) return;
    const owner = document.activeElement;
    retryFocus.current = owner === document.body || owner === actionRef.current || owner === stateRef.current;
    if (retryFocus.current) stateRef.current?.focus();
  }
  // 기능 : IME 조합의 Enter가 재시도나 메모리 열람을 실행하지 못하게 한다.
  function guardComposition(event: KeyboardEvent<HTMLDivElement>) { if (event.key === "Enter" && (form.composing.current || event.nativeEvent.isComposing || event.keyCode === 229)) { event.preventDefault(); form.blockComposition(); } }
  return <Dialog className="ledger-export-dialog" title="Download Expenses" onClose={form.close}><ExportArtwork /><div onCompositionStart={form.compositionStart} onCompositionEnd={form.compositionEnd} onKeyDown={guardComposition}>
    <div ref={stateRef} className="ledger-export-state" role="group" aria-label="Export preparation" tabIndex={-1} aria-busy={form.pending}>
      {form.phase === "generating" ? <><p role="status">Generating file, please wait...</p><div className="ledger-export-dots" aria-hidden="true"><i /><i /><i /><i /></div></> : form.phase === "error" ? <><p role="alert">{form.error || "Unable to prepare this export."}</p><button ref={actionRef} className="ledger-primary" onClick={retry} disabled={form.pending}>Retry generation</button></> : <><p role="status">Your file is ready to be downloaded.</p><button ref={actionRef} className="ledger-primary" onClick={() => void form.inspect()} disabled={form.pending}>{form.pending ? "Opening preview…" : "Download"}</button>{form.error && <p role="alert">{form.error}</p>}</>}
    </div>
    <p className="ledger-export-policy">Local preview only · No file is saved.<br />All applied filter results; page and row selection do not limit this export.</p>
    {form.result && <p className="ledger-export-count" data-export-id={form.result.id}>{form.result.rows.length} expenses · {form.result.byteLength} bytes{form.result.emptyReason === "all" ? " · No expenses yet." : form.result.emptyReason === "filters" ? " · No expenses match the applied filters." : ""}</p>}
    {form.phase === "preview" && form.result && <section className="ledger-export-preview" aria-label="CSV preview"><h3>CSV preview · File not saved</h3><pre tabIndex={0}>{form.result.csv}</pre></section>}
  </div></Dialog>;
}
