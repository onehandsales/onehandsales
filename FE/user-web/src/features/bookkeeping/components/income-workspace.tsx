import { useRef, useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview";
import type { LedgerTab } from "../hooks/use-bookkeeping-navigation";
import type { LedgerData, LedgerIncome, LedgerPeriod } from "../model/bookkeeping-types";
import { ledgerDate, ledgerMoney, ledgerView } from "../model/bookkeeping-values";
import { IncomeDelete } from "./income-delete";
import { IncomeEditor } from "./income-editor";
import { LedgerIncomes } from "./ledger-incomes";
// 기능 : 수입 목록·쓰기·삭제·직접 조회의 UI 상태를 저장된 장부 데이터와 분리한다.
export function IncomeWorkspace({ data, scope, pending, error, editable, tab, period, incomeId, onNavigate, open, onOpen, onClose }: { data?: LedgerData; scope: PreviewScope; pending: boolean; error: boolean; editable: boolean; tab: LedgerTab; period: LedgerPeriod; incomeId: string | null; onNavigate(patch: Record<string, string | null>, replace?: boolean): void; open: boolean; onOpen(): void; onClose(): void }) {
  const [notice, setNotice] = useState(""); const [created, setCreated] = useState<string | null>(null); const [deleting, setDeleting] = useState<LedgerIncome | null>(null); const [learn, setLearn] = useState(false); const trigger = useRef<HTMLButtonElement>(null);
  const id = incomeId; const row = data?.incomes.find(value => value.id === id); const view = data ? ledgerView(data, period) : null;
  // 기능 : 신규 의도는 이전 안내를 지우고 입력 초안만 연다.
  function create() { trigger.current?.focus(); setNotice(""); setCreated(null); onOpen(); }
  // 기능 : 삭제 완료 후 삭제된 행 대신 생성 진입점으로 초점을 복원한다.
  function deleted() { setDeleting(null); setCreated(null); setNotice("Your income has been deleted."); requestAnimationFrame(() => trigger.current?.focus()); }
  return <>{tab === "income" && <><div className="ledger-toolbar"><button onClick={event => { event.currentTarget.focus(); setLearn(true); }}>Learn More</button><button ref={trigger} data-new-income className="ledger-primary" disabled={!editable || !data || pending || !!error} onClick={create}>New Income</button></div>{notice && <div className="ledger-notice" role="status">{notice}{created && <button onClick={() => onNavigate({ income: created })}>View income</button>}<button aria-label="Dismiss income notice" onClick={() => { setNotice(""); trigger.current?.focus(); }}>×</button></div>}{!error && view && <><div className="ledger-income-total" aria-label="Income total">Income · {period.currency} <strong>{ledgerMoney(view.manualMinor + view.paidMinor, period.currency)}</strong></div>{view.incomes.length ? <LedgerIncomes rows={view.incomes} editable={editable && !pending} onOpen={value => onNavigate({ income: value })} onDelete={value => { setNotice(""); setDeleting(value); }} /> : <div className="ledger-income-empty">{data?.incomes.length ? <p>No income in this period and currency.</p> : <><h2>No income yet.</h2><p>Payments for your invoices on Bonsai will be automatically displayed here.</p><p>You can also manually track any non-Bonsai income and it will be included on your bookkeeping totals.</p><small>This local preview reads saved mock invoice payments only. No bank sync or tax calculation.</small></>}</div>}</>}</>}
    {open && <IncomeEditor scope={scope} onClose={onClose} onSaved={value => { onClose(); if (tab === "overview") { onNavigate({ tab: "income", income: value.id }); return; } setCreated(value.id); setNotice(`You created a new income.${value.day < period.from || value.day > period.to || value.currency !== period.currency ? " Outside the current period or currency." : ""}`); }} />}
    {deleting && <IncomeDelete scope={scope} row={deleting} onClose={() => setDeleting(null)} onDeleted={deleted} />}
    {id && data && !error && !pending && <Dialog title="Income details" onClose={() => onNavigate({ income: null }, true)}>{row ? <article data-income-detail={row.id}><h3>{row.name}</h3><p>{ledgerMoney(row.amountMinor, row.currency)} · {ledgerDate(row.day)} · {row.tax === null ? "Tax label not supplied" : row.tax === "pre" ? "Pre-Tax" : "After-Tax"}</p><p>{row.source === "manual" ? "Manual income" : "Invoice payment · read only"}</p><small>{row.id}</small></article> : <p role="alert">Income unavailable. It may have been deleted or belong to another workspace.</p>}<button onClick={() => onNavigate({ income: null }, true)}>Close income</button></Dialog>}
    {learn && <Dialog title="Income in this preview" onClose={() => setLearn(false)}><p>Saved manual income and invoice payment records share the same period and currency totals. Each invoice payment is counted once by its receipt ID. Invoice payments cannot be edited or deleted here.</p><button onClick={() => setLearn(false)}>Close income information</button></Dialog>}
  </>;
}
