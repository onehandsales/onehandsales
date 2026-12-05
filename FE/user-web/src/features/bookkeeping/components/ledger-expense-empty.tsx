import type { MouseEvent } from "react";
import { Link, type To } from "react-router-dom";
// 기능 : 전체 비용 없음 안내에서 수동 등록과 은행 소개 링크를 분리하고 조회 문맥을 유지한다.
export function LedgerExpenseEmpty({ onCreate, disabled, bankTarget, returnState, onBankEnter }: { onCreate(): void; onBankEnter(): boolean; disabled: boolean; bankTarget: To; returnState: unknown }) {
  // 기능 : 이전 빈 안내의 은행 링크는 새 방문의 주소를 바꾸지 않는다.
  function enterBank(event: MouseEvent<HTMLAnchorElement>) { if (!onBankEnter()) event.preventDefault(); }
  return <section className="ledger-expense-empty"><div className="ledger-empty-art" aria-hidden="true"><div><h3>Import Expenses</h3><p>November 2022</p><p>Business Lunch <span>Business Meals</span></p><p>Monthly Internet Bill <span>Office</span></p><p>Transfer from Balance to Taxes <span>Tax</span></p></div><aside><h3>Accounts</h3><p>✓ Wells Fargo</p><p>✓ Chase</p><p>✓ Visa Credit Card</p></aside></div><div><h2>Expense Tracking &amp; Reimbursement</h2><p>Track expenses, add them to invoices and get reimbursed by your client. Connect a bank account for even easier management.</p><Link className="ledger-primary" data-bank-entry="empty" onClick={enterBank} to={bankTarget} state={returnState}>Connect Bank Account</Link><button className="ledger-primary" disabled={disabled} onClick={onCreate}>Add Expense Manually</button><small className="ledger-bank-support">Have questions? <Link to="/support">Contact Support</Link></small></div></section>;
}
