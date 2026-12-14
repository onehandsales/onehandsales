import { displayLedgerMoney, displayLedgerDate } from "../model/ledger-presentation";
import { useLocale } from "@/lib/i18n/use-locale";
import { useEffect, useRef, useState } from "react";
import { ArrowLeftRight } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import type { LedgerIncome } from "../model/bookkeeping-types";
// 기능 : 수기 수입 메뉴와 진입점 초점을 관리하고 열린 메뉴에도 읽기 전용 상태를 적용한다.
function IncomeMenu({ row, disabled, canDelete, onDelete }: { row: LedgerIncome; disabled: boolean; canDelete(): boolean; onDelete(row: LedgerIncome): void }) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false); const root = useRef<HTMLDivElement>(null); const trigger = useRef<HTMLButtonElement>(null);
  const life = useRef({ open: false, cycle: 0 }); const cycle = life.current.cycle; const blocked = useRef(disabled); blocked.current = disabled;
  // 기능 : 현재 열린 메뉴와 쓰기 상태만 항목 실행·닫기를 허용한다.
  function current() { return canDelete() && !blocked.current && life.current.open && cycle === life.current.cycle; }
  // 기능 : 메뉴 닫기는 이전 항목 수명을 동기 폐기한다.
  function close(focus = false) { if (!current()) return; life.current = { open: false, cycle: cycle + 1 }; setOpen(false); if (focus && (document.activeElement === document.body || root.current?.contains(document.activeElement))) trigger.current?.focus(); }
  // 기능 : 새 메뉴 열기마다 이전 Delete의 수명을 분리한다.
  function toggle() { if (!canDelete() || blocked.current || cycle !== life.current.cycle) return; if (life.current.open) close(); else { life.current = { open: true, cycle: cycle + 1 }; setOpen(true); } }
  // 기능 : 조회 중·읽기 전용 전환에서 메뉴를 닫고 이전 실행을 폐기한다.
  useEffect(function restrict() { if (disabled) { life.current = { open: false, cycle: life.current.cycle + 1 }; setOpen(false); } }, [disabled]);
  // 기능 : 행 밖 클릭은 메뉴 수명을 종료하고 다른 행의 초점을 유지한다.
  useEffect(function outside() { if (!open) return; function dismiss(event: PointerEvent) { if (cycle === life.current.cycle && !root.current?.contains(event.target as Node)) { life.current = { open: false, cycle: cycle + 1 }; setOpen(false); } } document.addEventListener("pointerdown", dismiss); return () => document.removeEventListener("pointerdown", dismiss); }, [open, cycle]);
  return <div ref={root} className="ledger-menu" onKeyDown={event => { if (event.key === "Escape" && current()) { event.stopPropagation(); close(true); } }}><button ref={trigger} data-income-menu={row.id} aria-label={t({ key: "ledger.incomeOptions", values: { name: row.name } })} aria-expanded={open} disabled={disabled} onClick={toggle}>•••</button>{open && <div><button disabled title={t({ key: "ledger.incomeEditLater" })}>{t({ key: "ledger.editIncome" })}</button><button disabled={disabled} onClick={() => { if (!current()) return; trigger.current?.focus(); close(); onDelete(row); }}>{t({ key: "ledger.deleteIncome" })}</button></div>}</div>;
}
// 기능 : 출처 ID를 유지하는 수입 목록과 수기 전용 삭제 진입을 표시한다.
export function LedgerIncomes({ rows, editable, canDelete, onOpen, onDelete }: { rows: LedgerIncome[]; editable: boolean; canDelete(): boolean; onOpen(id: string): void; onDelete(row: LedgerIncome): void }) {
  const { t, locale } = useLocale();
  const location = useLocation(); const sorted = [...rows].sort((a, b) => b.day.localeCompare(a.day) || a.id.localeCompare(b.id));
  return <div className="ledger-table-scroll" role="region" aria-label={t({ key: "ledger.income" })} tabIndex={0}><table className="ledger-table ledger-incomes"><thead><tr><th>{t({ key: "ledger.name" })}</th><th>{t({ key: "ledger.amount" })}</th><th>{t({ key: "ledger.date" })}</th><th>{t({ key: "ledger.tax" })}</th><th><span className="sr-only">{t({ key: "ledger.options" })}</span></th></tr></thead><tbody>{sorted.map(row => <tr key={row.id} data-income-id={row.id} data-receipt-id={row.receiptId ?? undefined}><td>{row.invoiceId ? <Link to={`/app/invoices/${encodeURIComponent(row.invoiceId)}`} state={{ ledgerReturn: { workspaceId: row.workspaceId, pathname: location.pathname, search: location.search, hash: location.hash, state: location.state } }}>{row.name}</Link> : <button className="ledger-row-link" data-income-open={row.id} onClick={event => { event.currentTarget.focus(); onOpen(row.id); }}><ArrowLeftRight size={14} aria-hidden="true" />{row.name}</button>}<small>{row.source === "invoice" ? t({ key: "ledger.sourceInvoice" }) : t({ key: "ledger.sourceManual" })}</small></td><td><strong>{displayLedgerMoney(locale, row.amountMinor, row.currency)}</strong></td><td>{displayLedgerDate(locale, row.day)}</td><td>{row.tax === null ? "—" : row.tax === "pre" ? t({ key: "ledger.preTax" }) : t({ key: "ledger.afterTax" })}</td><td>{row.source === "manual" && <IncomeMenu row={row} disabled={!editable} canDelete={canDelete} onDelete={onDelete} />}</td></tr>)}</tbody></table></div>;
}
