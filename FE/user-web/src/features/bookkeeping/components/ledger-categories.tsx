import { ledgerError } from "../model/ledger-presentation";
import { groupLabels } from "../model/ledger-labels";
import { useLocale } from "@/lib/i18n/use-locale";
import { LockKeyhole } from "lucide-react";
import type { PreviewScope } from "@/features/preview";
import { usePersonalPreference } from "../hooks/use-personal-preference";
import type { LedgerData } from "../model/bookkeeping-types";
// 기능 : 분류 그룹·잠금 상태와 거래를 변경하지 않는 개인 비용 표시 설정을 제공한다.
export function LedgerCategories({ data, scope, editable }: { data: LedgerData; scope: PreviewScope; editable: boolean }) {
  const { t, locale } = useLocale();
  const preference = usePersonalPreference(scope); const { mutation, saved, toggle } = preference;
  const groups = [...new Set(data.categories.map(row => row.group))];
  return <section className="ledger-categories"><h3>{t({ key: "ledger.personalExpenses" })}</h3><label className="ledger-personal"><input type="checkbox" checked={data.includePersonal} disabled={!editable || mutation.pending || preference.locked} onChange={event => void toggle(event.target.checked)} />{t({ key: "ledger.personalSetting" })}</label>
    {mutation.error && <p role="alert">{ledgerError(locale, mutation.error)} <button disabled={mutation.pending} onClick={() => void preference.retry()}>{t({ key: "ledger.retrySetting" })}</button><button onClick={preference.cancel}>{t({ key: "ledger.cancelChange" })}</button></p>}{saved && <p role="status">{t({ key: "ledger.personalSaved" })}</p>}
    {groups.map(group => <section key={group}><h3>{groupLabels[group] ? t({ key: groupLabels[group] }) : group}</h3>{data.categories.filter(row => row.group === group).map(row => <div className="ledger-category-row" key={row.id} data-category-id={row.id} style={{ borderLeftColor: row.color }}><strong>{row.name}</strong>{row.locked ? <LockKeyhole size={14} aria-label={t({ key: "ledger.defaultCategory" })} /> : <span><button disabled title={t({ key: "ledger.editCategoryUnavailable" })}>{t({ key: "ledger.edit" })}</button><button disabled title={t({ key: "ledger.deleteCategoryUnavailable" })}>{t({ key: "ledger.delete" })}</button></span>}</div>)}</section>)}
  </section>;
}
