import { displayLedgerMoney, displayLedgerDate } from "../model/ledger-presentation";
import { useLocale } from "@/lib/i18n/use-locale";
import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview";
import { CircleCheck,Info } from "lucide-react";
import { useEffect,useRef,useState } from "react";
import { useBookkeepingStore } from "../data/bookkeeping-context";
import { useBookkeepingEntry } from "../hooks/use-bookkeeping-entry";
import type { LedgerTab } from "../hooks/use-bookkeeping-navigation";
import type { LedgerData,LedgerIncome,LedgerPeriod } from "../model/bookkeeping-types";
import {  ledgerView } from "../model/bookkeeping-values";
import { IncomeDelete } from "./income-delete";
import { IncomeEditor } from "./income-editor";
import { LedgerIncomes } from "./ledger-incomes";
// 기능 : 수입 목록·쓰기·삭제·직접 조회의 UI 상태를 저장된 장부 데이터와 분리한다.
export function IncomeWorkspace({ data, scope, pending, error, editable, tab, period, incomeId, onNavigate, open, onOpen, onClose }: { data?: LedgerData; scope: PreviewScope; pending: boolean; error: boolean; editable: boolean; tab: LedgerTab; period: LedgerPeriod; incomeId: string | null; onNavigate(patch: Record<string, string | null>, replace?: boolean): void; open: boolean; onOpen(): void; onClose(): void }) {
  const { t, locale } = useLocale();
  const entry = useBookkeepingEntry(); const { store, state } = useBookkeepingStore(); const access = useRef({ data, pending, error, editable }); access.current = { data, pending, error, editable };
  const [feedback, setFeedback] = useState<{ kind: "" | "created" | "deleted"; outside: boolean; id: number }>({ kind: "", outside: false, id: 0 });
  const notice = feedback.kind === "created" ? [t({ key: "ledger.incomeCreated" }), feedback.outside ? t({ key: "ledger.outsidePeriod" }) : ""].filter(Boolean).join(" ") : feedback.kind === "deleted" ? t({ key: "ledger.incomeDeleted" }) : ""; const sequence = useRef(0); const panel = useRef<HTMLDivElement>(null); const focusFrame = useRef<number | null>(null); const [created, setCreated] = useState<string | null>(null); const [deleting, setDeleting] = useState<LedgerIncome | null>(null); const [learn, setLearn] = useState(false); const trigger = useRef<HTMLButtonElement>(null);
  const id = incomeId; const row = data?.incomes.find(value => value.id === id); const view = data ? ledgerView(data, period) : null;
  const learnLife = useRef({ open: false, cycle: 0 }); const learnCycle = learnLife.current.cycle;
  // 기능 : 현재 방문의 도움말 진입만 허용하고 각 열기를 별도 수명으로 구분한다.
  function openLearn(button: HTMLButtonElement) { if (!entry.isCurrent() || learnLife.current.open || learnCycle !== learnLife.current.cycle) return; learnLife.current = { open: true, cycle: learnCycle + 1 }; button.focus(); setLearn(true); }
  // 기능 : 이전 도움말의 닫기 의도가 재열린 창에 적용되지 않도록 동기 폐기한다.
  function closeLearn() { if (!entry.isCurrent() || !learnLife.current.open || learnCycle !== learnLife.current.cycle) return; learnLife.current = { open: false, cycle: learnCycle + 1 }; setLearn(false); }
  // 기능 : 이전 조회·권한·방문에서 남은 쓰기 진입을 실제 현재 버전과 구분한다.
  function canWrite() { const live = access.current; return entry.isCurrent() && store.getSnapshot().version === state.version && live.editable && !!live.data && !live.pending && !live.error; }
  // 기능 : 반복되는 같은 성공 문구도 별도 안내 수명으로 만든다.
  function setNotice(kind: typeof feedback.kind, outside = false) { setFeedback({ kind, outside, id: ++sequence.current }); }
  // 기능 : 현재 안내만 닫고 안내 밖의 사용자 초점을 보존한다.
  function dismissNotice() { if (!entry.isCurrent() || feedback.id !== sequence.current) return; const owned = document.activeElement === document.body || panel.current?.contains(document.activeElement); setNotice(""); if (owned) trigger.current?.focus(); }
  // 기능 : 현재 쓰기 가능한 수기 원본의 ID만 삭제 확인으로 전달한다.
  function requestDelete(value: LedgerIncome) { if (!canWrite()) return; const target = access.current.data?.incomes.find(item => item.id === value.id && item.source === "manual"); if (!target) return; setNotice(""); setDeleting(target); }
  // 기능 : 이전 방문의 완료 예약 초점을 정리한다.
  useEffect(function cleanupFocus() { return () => { if (focusFrame.current !== null) cancelAnimationFrame(focusFrame.current); }; }, [entry]);
  // 기능 : 신규 의도는 이전 안내를 지우고 입력 초안만 연다.
  function create() { if (!canWrite()) return; trigger.current?.focus(); setNotice(""); setCreated(null); onOpen(); }
  // 기능 : 삭제 완료 때 사라지는 확인창의 초점만 복구하고 외부 초점을 보존한다.
  function deleted() { if (!entry.isCurrent()) return; const owner = document.activeElement; const owned = owner === document.body || !!owner?.closest(".ledger-income-delete"); setDeleting(null); setCreated(null); setNotice("deleted"); if (!owned) return; if (focusFrame.current !== null) cancelAnimationFrame(focusFrame.current); focusFrame.current = requestAnimationFrame(() => { focusFrame.current = null; if (entry.isCurrent() && (document.activeElement === document.body || document.activeElement === owner)) trigger.current?.focus(); }); }
  return <>{tab === "income" && <><div className="ledger-toolbar"><button onClick={event => openLearn(event.currentTarget)}><Info size={16} aria-hidden="true" /> {t({ key: "ledger.learn" })}</button><button ref={trigger} data-new-income className="ledger-primary" disabled={!editable || !data || pending || !!error} onClick={create}>{t({ key: "ledger.newIncome" })}</button></div>{notice && <div ref={panel} className="ledger-notice ledger-income-notice" role="status"><CircleCheck size={16} aria-hidden="true" /><span>{notice}</span>{created && <button onClick={() => { if (entry.isCurrent() && feedback.id === sequence.current) onNavigate({ income: created }); }}>{t({ key: "ledger.openIncome" })}</button>}<button aria-label={t({ key: "ledger.incomeDismiss" })} onClick={dismissNotice}>×</button></div>}{!error && view && <><div className="ledger-income-total" aria-label={t({ key: "ledger.incomeTotal" })}>{t({ key: "ledger.income" })} · {period.currency} <strong>{displayLedgerMoney(locale, view.manualMinor + view.paidMinor, period.currency)}</strong></div>{view.incomes.length ? <LedgerIncomes canDelete={canWrite} rows={view.incomes} editable={editable && !pending} onOpen={value => { if (entry.isCurrent() && !access.current.pending && !access.current.error) onNavigate({ income: value }); }} onDelete={requestDelete} /> : <div className="ledger-income-empty">{data?.incomes.length ? <p>{t({ key: "ledger.incomePeriodEmpty" })}</p> : <><h2>{t({ key: "ledger.incomeEmpty" })}</h2><p>{t({ key: "ledger.invoiceHelp" })}</p><p>{t({ key: "ledger.manualHelp" })}</p></>}</div>}</>}</>}
    {open && <IncomeEditor scope={scope} onClose={onClose} onSaved={value => { if (!entry.isCurrent()) return; onClose(); if (tab === "overview") { onNavigate({ tab: "income", income: value.id }); return; } setCreated(value.id); setNotice("created", value.day < period.from || value.day > period.to || value.currency !== period.currency); }} />}
    {deleting && <IncomeDelete key={deleting.id} scope={scope} row={deleting} onClose={() => setDeleting(null)} onDeleted={deleted} />}
    {id && data && !error && !pending && <Dialog className="ledger-income-detail" title={t({ key: "ledger.incomeDetail" })} onClose={() => onNavigate({ income: null }, true)}>{row ? <article data-income-detail={row.id}><h3>{row.name}</h3><p>{displayLedgerMoney(locale, row.amountMinor, row.currency)} · {displayLedgerDate(locale, row.day)} · {row.tax === null ? t({ key: "ledger.taxUnspecified" }) : row.tax === "pre" ? t({ key: "ledger.preTax" }) : t({ key: "ledger.afterTax" })}</p><p>{row.source === "manual" ? t({ key: "ledger.sourceManual" }) : t({ key: "ledger.sourceInvoice" })}</p></article> : <p role="alert">{t({ key: "ledger.incomeUnavailable" })}</p>}<button onClick={() => onNavigate({ income: null }, true)}>{t({ key: "ledger.closeIncome" })}</button></Dialog>}
    {learn && <Dialog title={t({ key: "ledger.incomeInfo" })} onClose={closeLearn}><p>{t({ key: "ledger.incomeHelp" })}</p><button onClick={closeLearn}>{t({ key: "ledger.closeIncomeInfo" })}</button></Dialog>}
  </>;
}
