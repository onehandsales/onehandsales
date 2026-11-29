import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import type { LedgerIncome } from "../model/bookkeeping-types";
import { ledgerDate, ledgerMoney } from "../model/bookkeeping-values";
// 기능 : 수기 수입 메뉴와 진입점 초점을 관리하고 열린 메뉴에도 읽기 전용 상태를 적용한다.
function IncomeMenu({ row, disabled, onDelete }: { row: LedgerIncome; disabled: boolean; onDelete(row: LedgerIncome): void }) {
  const [open, setOpen] = useState(false); const root = useRef<HTMLDivElement>(null); const trigger = useRef<HTMLButtonElement>(null);
  // 기능 : 행 밖 클릭은 메뉴만 닫고 다른 행의 삭제 의도로 바꾸지 않는다.
  useEffect(function outside() { if (!open) return; function close(event: PointerEvent) { if (!root.current?.contains(event.target as Node)) setOpen(false); } document.addEventListener("pointerdown", close); return () => document.removeEventListener("pointerdown", close); }, [open]);
  return <div ref={root} className="ledger-menu" onKeyDown={event => { if (event.key === "Escape") { event.stopPropagation(); setOpen(false); trigger.current?.focus(); } }}><button ref={trigger} data-income-menu={row.id} aria-label={`Income options ${row.name}`} aria-expanded={open} disabled={disabled} onClick={() => setOpen(!open)}>•••</button>{open && <div><button disabled title="Income editing requires a later scope">Edit Income</button><button disabled={disabled} onClick={() => { trigger.current?.focus(); setOpen(false); onDelete(row); }}>Delete Income</button></div>}</div>;
}
// 기능 : 출처 ID를 유지하는 수입 목록과 수기 전용 삭제 진입을 표시한다.
export function LedgerIncomes({ rows, editable, onOpen, onDelete }: { rows: LedgerIncome[]; editable: boolean; onOpen(id: string): void; onDelete(row: LedgerIncome): void }) {
  const location = useLocation(); const sorted = [...rows].sort((a, b) => b.day.localeCompare(a.day) || a.id.localeCompare(b.id));
  return <div className="ledger-table-scroll"><table className="ledger-table ledger-incomes"><thead><tr><th>Name</th><th>Amount</th><th>Date</th><th>Tax</th><th><span className="sr-only">Options</span></th></tr></thead><tbody>{sorted.map(row => <tr key={row.id} data-income-id={row.id} data-receipt-id={row.receiptId ?? undefined}><td>{row.invoiceId ? <Link to={`/app/invoices/${encodeURIComponent(row.invoiceId)}`} state={{ ledgerReturn: { workspaceId: row.workspaceId, pathname: location.pathname, search: location.search, hash: location.hash, state: location.state } }}>{row.name}</Link> : <button className="ledger-row-link" data-income-open={row.id} onClick={event => { event.currentTarget.focus(); onOpen(row.id); }}>{row.name}</button>}<small>{row.source === "invoice" ? "Invoice payment · read only" : "Manual income"}</small></td><td><strong>{ledgerMoney(row.amountMinor, row.currency)}</strong></td><td>{ledgerDate(row.day)}</td><td>{row.tax === null ? "—" : row.tax === "pre" ? "Pre-Tax" : "After-Tax"}</td><td>{row.source === "manual" && <IncomeMenu row={row} disabled={!editable} onDelete={onDelete} />}</td></tr>)}</tbody></table></div>;
}
