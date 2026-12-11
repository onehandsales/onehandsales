import { useEffect, useId, useRef, useState } from "react";
import { useTimeComposition } from "../hooks/use-time-composition";
import { useTimeEntry } from "../hooks/use-time-entry";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n/use-locale";
import { Dialog } from "@/components/ui/dialog";
import { timeFilterIssue, type TimeFilters as Filters, type TimeRow } from "../model/time-report";
const relations = [
  ["project", "time.project", "time.filterProject", "time.allProjects"],
  ["task", "time.task", "time.filterTask", "time.allTasks"],
  ["member", "time.member", "time.filterMember", "time.allMembers"],
] as const;

// 기능 : 미수록 필터 내부는 명시적 목 조건으로 입력하고 적용 전 초안을 분리한다.
export function TimeFilters({ initial, rows, onApply, onClose, isCurrent }: { initial: Filters; rows: TimeRow[]; onApply: (filters: Filters) => void; onClose: () => void; isCurrent: () => boolean }) {
  const { t } = useLocale();
  const [draft, setDraft] = useState(initial); const latest = useRef(draft); const [error, setError] = useState<ReturnType<typeof timeFilterIssue>>("");
  const entry = useTimeEntry(); const composition = useTimeComposition(entry.key, isCurrent);
  const errorRef = useRef<HTMLParagraphElement>(null); const errorId = useId(); const owner = useRef<Element | null>(null);
  // 기능 : 연속 필터 변경을 최신 초안에 병합하되 닫힌 창의 입력은 거부한다.
  function change(patch: Partial<Filters>) {
    if (!isCurrent()) return;
    const next = { ...latest.current, ...patch };
    latest.current = next;
    setDraft(next);
    if (error) setError(timeFilterIssue(next));
  }
  // 기능 : 현재 창의 확정 입력만 검증하고 적용하며 오류 초점의 소유권을 기록한다.
  function apply() { if (!isCurrent() || composition.blocked()) return; const message = timeFilterIssue(latest.current); owner.current = document.activeElement; setError(message); if (!message) onApply(latest.current); }
  // 기능 : 예약 프레임 없이 오류 표시 뒤 현재 소유자에게만 초점을 제공한다.
  useEffect(function errorFocus() { if (error && isCurrent() && (document.activeElement === owner.current || document.activeElement === document.body)) errorRef.current?.focus(); }, [error, isCurrent]);
  // 기능 : 같은 이름도 ID별 선택지로 보존한다.
  function choices(key: "project" | "task" | "member") { return [...new Map(rows.map(row => [row[`${key}Id`], key === "project" ? row.projectName : key === "task" ? row.taskTitle : row.memberName])).entries()].filter(([id]) => !!id); }
  const invalidDates = error === "time.badDate" || error === "time.dateOrder";
  const invalidBilling = error === "time.billingError";
  return <Dialog title={t({ key: "time.filtersTitle" })} onClose={onClose} className="time-filters-dialog">
    <form aria-describedby={error ? errorId : undefined} onSubmit={event => { event.preventDefault(); apply(); }}
      onCompositionStart={composition.start} onCompositionEnd={composition.end} onBlur={composition.clear} onKeyDownCapture={event => {
        if ((composition.blocked() || event.nativeEvent.isComposing || event.keyCode === 229) && ["Enter", "Escape"].includes(event.key)) {
          event.preventDefault(); event.stopPropagation();
        }
      }}>
      {relations.map(([field, label, accessibleName, all]) => {
        const options = choices(field);
        return <label key={field}>{t({ key: label })}
          <select aria-label={t({ key: accessibleName })} value={draft[field]} onChange={event => change({ [field]: event.target.value })}>
            <option value="">{t({ key: all })}</option>
            {draft[field] && !options.some(([id]) => id === draft[field]) && <option value={draft[field]}>{t({ key: "time.unavailable" })}</option>}
            {options.map(([id, name]) => <option value={id} key={id}>{name || t({ key: "time.untitled" })}</option>)}
          </select>
        </label>;
      })}
      <label>{t({ key: "time.billing" })}
        <select aria-label={t({ key: "time.filterBilling" })} aria-invalid={invalidBilling || undefined} aria-describedby={invalidBilling ? errorId : undefined} value={draft.billing} onChange={event => change({ billing: event.target.value })}>
          <option value="">{t({ key: "time.allStatuses" })}</option>
          <option value="unbilled">{t({ key: "projectDetail.unbilled" })}</option>
          <option value="billed">{t({ key: "projectDetail.billed" })}</option>
          <option value="nonbillable">{t({ key: "projectDetail.nonBillable" })}</option>
        </select>
      </label>
      <div className="time-filter-period">
        {(["from", "to"] as const).map(field => {
          const label = t({ key: field === "from" ? "time.fromDate" : "time.toDate" });
          return <label key={field}>{label}<input type="date" aria-label={label} min="1900-01-01" max="9999-12-31" value={draft[field]}
            aria-invalid={invalidDates || undefined} aria-describedby={invalidDates ? errorId : undefined}
            onChange={event => change({ [field]: event.target.value })} /></label>;
        })}
      </div>
      {error && <p id={errorId} ref={errorRef} tabIndex={-1} role="alert">{t({ key: error })}</p>}
      <footer><Button variant="secondary" onClick={onClose}>{t({ key: "common.cancel" })}</Button>
        <Button type="submit">{t({ key: "time.apply" })}</Button></footer>
    </form>
  </Dialog>;
}
