import { Image, Repeat2 } from "lucide-react";
import { Link } from "react-router-dom";
import type { LedgerCategory, LedgerExpense, LedgerIncome } from "../model/bookkeeping-types";
import { ledgerDate, ledgerMoney } from "../model/bookkeeping-values";
// 기능 : 비용 원본 ID와 분류 ID로 읽기 목록을 표시한다.
export function LedgerExpenses({ rows, categories, onOpen }: { rows: LedgerExpense[]; categories: LedgerCategory[]; onOpen(id: string): void }) {
  return <div className="ledger-table-scroll"><table className="ledger-table"><thead><tr><th>Name</th><th>Date</th><th>Category</th><th>Amount</th><th><span className="sr-only">Details</span></th></tr></thead><tbody>{rows.map(row => { const category = categories.find(value => value.id === row.categoryId); return <tr key={row.id} data-expense-id={row.id}><td><button className="ledger-row-link" data-expense-open={row.id} onClick={event => { event.currentTarget.focus(); onOpen(row.id); }}>{row.name}</button><small>{row.billable ? "Billable" : "Non-billable"}</small></td><td>{ledgerDate(row.day)}</td><td><span className="ledger-badge" style={{ color: category?.color, background: `${category?.color ?? "#777777"}15` }}>{category?.name ?? "Uncategorized"}</span></td><td><strong>{ledgerMoney(row.amountMinor, row.currency)}</strong></td><td>{row.hasReceipt && <Image size={17} aria-label="Local attachment reference" />}{row.recurring && <Repeat2 size={18} aria-label={`Repeats every ${row.recurring.interval} ${row.recurring.unit}`} />}</td></tr>; })}</tbody></table></div>;
}
// 기능 : 수기 수입과 청구서 입금을 출처 ID로 구분하고 청구서 읽기 경로에 연결한다.
export function LedgerIncomes({ rows }: { rows: LedgerIncome[] }) {
  return <div className="ledger-table-scroll"><table className="ledger-table"><thead><tr><th>Name</th><th>Amount</th><th>Date</th><th>Tax</th></tr></thead><tbody>{rows.map(row => <tr key={row.id} data-income-id={row.id} data-receipt-id={row.receiptId ?? undefined}><td>{row.invoiceId ? <Link to={`/app/invoices/${encodeURIComponent(row.invoiceId)}`} state={{ fromBookkeeping: true }}>{row.name}</Link> : <strong>{row.name}</strong>}<small>{row.source === "invoice" ? "Invoice payment · read only" : "Manual income"}</small></td><td>{ledgerMoney(row.amountMinor, row.currency)}</td><td>{ledgerDate(row.day)}</td><td>{row.tax === "pre" ? "Pre-Tax" : "After-Tax"}</td></tr>)}</tbody></table></div>;
}
