import { LockKeyhole } from "lucide-react";
import type { PreviewScope } from "@/features/preview";
import { usePersonalPreference } from "../hooks/use-personal-preference";
import type { LedgerData } from "../model/bookkeeping-types";
// 기능 : 분류 그룹·잠금 상태와 거래를 변경하지 않는 개인 비용 표시 설정을 제공한다.
export function LedgerCategories({ data, scope, editable }: { data: LedgerData; scope: PreviewScope; editable: boolean }) {
  const preference = usePersonalPreference(scope); const { mutation, saved, toggle } = preference;
  const groups = [...new Set(data.categories.map(row => row.group))];
  return <section className="ledger-categories"><h3>Personal Expenses</h3><label className="ledger-personal"><input type="checkbox" checked={data.includePersonal} disabled={!editable || mutation.pending || preference.locked} onChange={event => void toggle(event.target.checked)} />Include "Personal" expenses in bookkeeping and expense reports</label>
    {mutation.error && <p role="alert">{mutation.error} <button disabled={mutation.pending} onClick={() => void preference.retry()}>Retry setting</button><button onClick={preference.cancel}>Cancel change</button></p>}{saved && <p role="status">{saved}</p>}
    {groups.map(group => <section key={group}><h3>{group}</h3>{data.categories.filter(row => row.group === group).map(row => <div className="ledger-category-row" key={row.id} data-category-id={row.id} style={{ borderLeftColor: row.color }}><strong>{row.name}</strong>{row.locked ? <LockKeyhole size={14} aria-label="Default category" /> : <span><button disabled title="Category editing requires further source analysis">Edit</button><button disabled title="Category deletion requires further source analysis">Delete</button></span>}</div>)}</section>)}
  </section>;
}
