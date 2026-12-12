import { useRef } from "react";
import { Link } from "react-router-dom";
import { Dialog } from "@/components/ui/dialog";
import { useLocale } from "@/lib/i18n/use-locale";
import type { LedgerCategory, LedgerExpense } from "../model/bookkeeping-types";
import { displayLedgerDate, displayLedgerMoney } from "../model/ledger-presentation";
import { unitLabels } from "../model/ledger-labels";
import { canEditExpense } from "../model/expense-values";
import { ExpenseImage } from "./expense-editor";

type Props = {
  row?: LedgerExpense;
  projectName?: string;
  projectLoading?: boolean;
  focusEdit?: boolean;
  categories: LedgerCategory[];
  onClose(): void;
  onEdit?: (row: LedgerExpense) => void;
};

// 기능 : 같은 비용의 저장 데이터와 프로젝트 링크를 표시하고 편집 가능한 경우에만 입력 단계로 연결한다.
export function ExpenseDetail({ row, categories, onClose, onEdit, projectName, projectLoading, focusEdit }: Props) {
  const { t, locale } = useLocale();
  const edit = useRef<HTMLButtonElement>(null);
  const category = categories.find(value => value.id === row?.categoryId);
  return <Dialog title={row?.name ?? t({ key: "ledger.unavailableExpense" })} onClose={onClose} initialFocusRef={focusEdit ? edit : undefined} className="ledger-expense-detail">
    {row ? <div data-saved-expense-id={row.id}>
      <p className="ledger-detail-amount">{displayLedgerMoney(locale, row.amountMinor, row.currency)} <small>{row.currency}</small></p>
      <dl>
        <dt>{t({ key: "ledger.date" })}</dt><dd>{displayLedgerDate(locale, row.day)}</dd>
        <dt>{t({ key: "ledger.category" })}</dt><dd>{category?.name ?? t({ key: "ledger.uncategorized" })}</dd>
        <dt>{t({ key: "ledger.type" })}</dt>
        <dd>{t({ key: row.personal ? "ledger.personal" : "ledger.business" })} · {t({ key: row.billable ? "ledger.billable" : "ledger.nonBillableRow" })}</dd>
        <dt>{t({ key: "ledger.project" })}</dt>
        <dd>{!row.projectId ? t({ key: "ledger.none" })
          : projectName ? <Link to={`/app/projects/${encodeURIComponent(row.projectId)}`}>{projectName}</Link>
            : t({ key: projectLoading ? "ledger.loadingProject" : "ledger.unavailableProject" })}</dd>
        <dt>{t({ key: "ledger.repeatEvery" })}</dt>
        <dd>{row.recurring
          ? t({ key: "ledger.recurrence", values: { count: row.recurring.interval, unit: t({ key: unitLabels[row.recurring.unit] }) } })
          : t({ key: "ledger.noRecurrence" })}</dd>
      </dl>
      {row.attachment ? <ExpenseImage attachment={row.attachment} /> : row.hasReceipt && <p>{t({ key: "ledger.receiptUnavailable" })}</p>}
      {row.note && <p className="ledger-preserve-lines">{row.note}</p>}
      {!canEditExpense(row) && <p>{t({ key: "ledger.editBilled" })}</p>}
    </div> : <p role="alert">{t({ key: "ledger.expenseMissing" })}</p>}
    <footer className="ledger-detail-actions">
      <button type="button" onClick={onClose}>{t({ key: "ledger.backExpenses" })}</button>
      {row && onEdit && canEditExpense(row) && <button ref={edit} className="ledger-primary" type="button" onClick={() => onEdit(row)}>{t({ key: "ledger.editExpense" })}</button>}
    </footer>
  </Dialog>;
}
