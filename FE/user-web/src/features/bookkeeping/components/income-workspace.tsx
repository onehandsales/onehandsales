import { useEffect, useRef, useState } from "react";
import { CircleCheck, Info } from "lucide-react";
import { useBookkeepingEntry } from "../hooks/use-bookkeeping-entry";
import { useBookkeepingStore } from "../data/bookkeeping-context";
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
  const entry = useBookkeepingEntry(); const { store, state } = useBookkeepingStore(); const access = useRef({ data, pending, error, editable }); access.current = { data, pending, error, editable };
  const [feedback, setFeedback] = useState({ text: "", id: 0 }); const notice = feedback.text; const sequence = useRef(0); const panel = useRef<HTMLDivElement>(null); const focusFrame = useRef<number | null>(null); const [created, setCreated] = useState<string | null>(null); const [deleting, setDeleting] = useState<LedgerIncome | null>(null); const [learn, setLearn] = useState(false); const trigger = useRef<HTMLButtonElement>(null);
  const id = incomeId; const row = data?.incomes.find(value => value.id === id); const view = data ? ledgerView(data, period) : null;
  const learnLife = useRef({ open: false, cycle: 0 }); const learnCycle = learnLife.current.cycle;
  // 기능 : 현재 방문의 도움말 진입만 허용하고 각 열기를 별도 수명으로 구분한다.
  function openLearn(button: HTMLButtonElement) { if (!entry.isCurrent() || learnLife.current.open || learnCycle !== learnLife.current.cycle) return; learnLife.current = { open: true, cycle: learnCycle + 1 }; button.focus(); setLearn(true); }
  // 기능 : 이전 도움말의 닫기 의도가 재열린 창에 적용되지 않도록 동기 폐기한다.
  function closeLearn() { if (!entry.isCurrent() || !learnLife.current.open || learnCycle !== learnLife.current.cycle) return; learnLife.current = { open: false, cycle: learnCycle + 1 }; setLearn(false); }
  // 기능 : 이전 조회·권한·방문에서 남은 쓰기 진입을 실제 현재 버전과 구분한다.
  function canWrite() { const live = access.current; return entry.isCurrent() && store.getSnapshot().version === state.version && live.editable && !!live.data && !live.pending && !live.error; }
  // 기능 : 반복되는 같은 성공 문구도 별도 안내 수명으로 만든다.
  function setNotice(text: string) { setFeedback({ text, id: ++sequence.current }); }
  // 기능 : 현재 안내만 닫고 안내 밖의 사용자 초점을 보존한다.
  function dismissNotice() { if (!entry.isCurrent() || feedback.id !== sequence.current) return; const owned = document.activeElement === document.body || panel.current?.contains(document.activeElement); setNotice(""); if (owned) trigger.current?.focus(); }
  // 기능 : 현재 쓰기 가능한 수기 원본의 ID만 삭제 확인으로 전달한다.
  function requestDelete(value: LedgerIncome) { if (!canWrite()) return; const target = access.current.data?.incomes.find(item => item.id === value.id && item.source === "manual"); if (!target) return; setNotice(""); setDeleting(target); }
  // 기능 : 이전 방문의 완료 예약 초점을 정리한다.
  useEffect(function cleanupFocus() { return () => { if (focusFrame.current !== null) cancelAnimationFrame(focusFrame.current); }; }, [entry]);
  // 기능 : 신규 의도는 이전 안내를 지우고 입력 초안만 연다.
  function create() { if (!canWrite()) return; trigger.current?.focus(); setNotice(""); setCreated(null); onOpen(); }
  // 기능 : 삭제 완료 때 사라지는 확인창의 초점만 복구하고 외부 초점을 보존한다.
  function deleted() { if (!entry.isCurrent()) return; const owner = document.activeElement; const owned = owner === document.body || !!owner?.closest(".ledger-income-delete"); setDeleting(null); setCreated(null); setNotice("Your income has been deleted."); if (!owned) return; if (focusFrame.current !== null) cancelAnimationFrame(focusFrame.current); focusFrame.current = requestAnimationFrame(() => { focusFrame.current = null; if (entry.isCurrent() && (document.activeElement === document.body || document.activeElement === owner)) trigger.current?.focus(); }); }
  return <>{tab === "income" && <><div className="ledger-toolbar"><button onClick={event => openLearn(event.currentTarget)}><Info size={16} aria-hidden="true" /> Learn More</button><button ref={trigger} data-new-income className="ledger-primary" disabled={!editable || !data || pending || !!error} onClick={create}>New Income</button></div>{notice && <div ref={panel} className="ledger-notice ledger-income-notice" role="status"><CircleCheck size={16} aria-hidden="true" /><span>{notice}</span>{created && <button onClick={() => { if (entry.isCurrent() && feedback.id === sequence.current) onNavigate({ income: created }); }}>View income</button>}<button aria-label="Dismiss income notice" onClick={dismissNotice}>×</button></div>}{!error && view && <><div className="ledger-income-total" aria-label="Income total">Income · {period.currency} <strong>{ledgerMoney(view.manualMinor + view.paidMinor, period.currency)}</strong></div>{view.incomes.length ? <LedgerIncomes canDelete={canWrite} rows={view.incomes} editable={editable && !pending} onOpen={value => { if (entry.isCurrent() && !access.current.pending && !access.current.error) onNavigate({ income: value }); }} onDelete={requestDelete} /> : <div className="ledger-income-empty">{data?.incomes.length ? <p>No income in this period and currency.</p> : <><h2>No income yet.</h2><p>Payments for your invoices on Bonsai will be automatically displayed here.</p><p>You can also manually track any non-Bonsai income and it will be included on your bookkeeping totals.</p><small>This local preview reads saved mock invoice payments only. No bank sync or tax calculation.</small></>}</div>}</>}</>}
    {open && <IncomeEditor scope={scope} onClose={onClose} onSaved={value => { if (!entry.isCurrent()) return; onClose(); if (tab === "overview") { onNavigate({ tab: "income", income: value.id }); return; } setCreated(value.id); setNotice(`You created a new income.${value.day < period.from || value.day > period.to || value.currency !== period.currency ? " Outside the current period or currency." : ""}`); }} />}
    {deleting && <IncomeDelete key={deleting.id} scope={scope} row={deleting} onClose={() => setDeleting(null)} onDeleted={deleted} />}
    {id && data && !error && !pending && <Dialog className="ledger-income-detail" title="Income details" onClose={() => onNavigate({ income: null }, true)}>{row ? <article data-income-detail={row.id}><h3>{row.name}</h3><p>{ledgerMoney(row.amountMinor, row.currency)} · {ledgerDate(row.day)} · {row.tax === null ? "Tax label not supplied" : row.tax === "pre" ? "Pre-Tax" : "After-Tax"}</p><p>{row.source === "manual" ? "Manual income" : "Invoice payment · read only"}</p><small>{row.id}</small></article> : <p role="alert">Income unavailable. It may have been deleted or belong to another workspace.</p>}<button onClick={() => onNavigate({ income: null }, true)}>Close income</button></Dialog>}
    {learn && <Dialog title="Income in this preview" onClose={closeLearn}><p>Saved manual income and invoice payment records share the same period and currency totals. Each invoice payment is counted once by its receipt ID. Invoice payments cannot be edited or deleted here.</p><button onClick={closeLearn}>Close income information</button></Dialog>}
  </>;
}
