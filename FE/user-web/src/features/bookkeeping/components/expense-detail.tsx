import { Link } from "react-router-dom";
import { Dialog } from "@/components/ui/dialog";
import type { LedgerCategory,LedgerExpense } from "../model/bookkeeping-types";
import { ledgerDate,ledgerMoney } from "../model/bookkeeping-values";
import { ExpenseImage } from "./expense-editor";
// 기능 : 저장 ID로 다시 읽은 비용만 표시하고 범위 밖 비용 수정·삭제를 실행하지 않는다.
export function ExpenseDetail({ row, categories, onClose, projectName, projectLoading }: { row?: LedgerExpense; projectName?: string; projectLoading?: boolean; categories: LedgerCategory[]; onClose(): void }) {
  return <Dialog title={row?.name ?? "Expense unavailable"} onClose={onClose} className="ledger-expense-detail">{row ? <div data-saved-expense-id={row.id}><dl><dt>Amount</dt><dd>{ledgerMoney(row.amountMinor, row.currency)}</dd><dt>Date</dt><dd>{ledgerDate(row.day)}</dd><dt>Category</dt><dd>{categories.find(value => value.id === row.categoryId)?.name ?? "Uncategorized"}</dd><dt>Type</dt><dd>{row.personal ? "Personal" : "Business"} · {row.billable ? "Billable" : "Non-billable"}</dd><dt>Project</dt><dd>{row.projectId ? projectName ? <Link to={`/app/projects/${encodeURIComponent(row.projectId)}`}>{projectName}</Link> : projectLoading ? "Loading project…" : "Project unavailable" : "None"}</dd><dt>Repeat Every</dt><dd>{row.recurring ? `${row.recurring.interval} ${row.recurring.unit}` : "Not recurring"}</dd></dl>{row.attachment ? <ExpenseImage attachment={row.attachment} /> : row.hasReceipt ? <p>Receipt unavailable.</p> : null}<p className="ledger-preserve-lines">{row.note}</p></div> : <p role="alert">This expense is unavailable in the current workspace.</p>}<button onClick={onClose}>Back to expenses</button></Dialog>;
}
