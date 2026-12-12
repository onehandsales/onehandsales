import { useLocale } from "@/lib/i18n/use-locale";
import { Dialog } from "@/components/ui/dialog";
import { CloudDownload } from "lucide-react";
import { useEffect,useRef,type KeyboardEvent } from "react";
import { ledgerError } from "../model/ledger-presentation";
import type { useExpenseExport } from "../hooks/use-expense-export";

// 기능 : 생성·준비·실패·메모리 CSV 표시를 분리하고 다운로드 수신 성공은 만들지 않는다.
export function ExpenseExportDialog({ form }: { form: ReturnType<typeof useExpenseExport> }) {
  const { t, locale } = useLocale();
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
  return <Dialog className="ledger-export-dialog" title={t({ key: "ledger.exportTitle" })} onClose={form.close}><div onCompositionStart={form.compositionStart} onCompositionEnd={form.compositionEnd} onKeyDown={guardComposition}>
    <CloudDownload className="ledger-export-symbol" size={28} aria-hidden="true" />
    <div ref={stateRef} className="ledger-export-state" role="group" aria-label={t({ key: "ledger.exportGroup" })} tabIndex={-1} aria-busy={form.pending}>
      {form.phase === "generating" ? <><p role="status">{t({ key: "ledger.exportPending" })}</p><div className="ledger-export-dots" aria-hidden="true"><i /><i /><i /><i /></div></> : form.phase === "error" ? <><p role="alert">{form.error ? ledgerError(locale, form.error) : t({ key: "ledger.exportDefaultError" })}</p><button ref={actionRef} className="ledger-primary" onClick={retry} disabled={form.pending}>{t({ key: "ledger.exportRetry" })}</button></> : <><p role="status">{t({ key: "ledger.exportReady" })}</p><p className="ledger-export-policy">{t({ key: "ledger.csvOpenHint" })}</p><button ref={actionRef} className="ledger-primary" onClick={() => void form.inspect()} disabled={form.pending}>{form.pending ? t({ key: "ledger.csvOpening" }) : t({ key: "ledger.viewCsv" })}</button>{form.error && <p role="alert">{ledgerError(locale, form.error)}</p>}</>}
    </div>

    {form.result && <p className="ledger-export-count" data-export-id={form.result.id}>{t({ key: "ledger.exportSize", values: { count: form.result.rows.length, bytes: form.result.byteLength } })}{form.result.emptyReason && <> · {t({ key: form.result.emptyReason === "all" ? "ledger.expensesEmpty" : "ledger.filterEmpty" })}</>}</p>}
    {form.phase === "preview" && form.result && <section className="ledger-export-preview" aria-label={t({ key: "ledger.csvPreview" })}><h3>{t({ key: "ledger.csvPreview" })}</h3><pre tabIndex={0}>{form.result.csv}</pre></section>}
  </div></Dialog>;
}
