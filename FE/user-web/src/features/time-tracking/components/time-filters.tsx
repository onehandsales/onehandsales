import { useEffect, useId, useRef, useState } from "react";
import { useTimeComposition } from "../hooks/use-time-composition";
import { useTimeEntry } from "../hooks/use-time-entry";
import { Dialog } from "@/components/ui/dialog";
import { timeFilterError, type TimeFilters as Filters, type TimeRow } from "../model/time-report";
// 기능 : 미수록 필터 내부는 명시적 목 조건으로 입력하고 적용 전 초안을 분리한다.
export function TimeFilters({ initial, rows, onApply, onClose, isCurrent }: { initial: Filters; rows: TimeRow[]; onApply: (filters: Filters) => void; onClose: () => void; isCurrent: () => boolean }) {
  const [draft, setDraft] = useState(initial); const latest = useRef(draft); const [error, setError] = useState("");
  const entry = useTimeEntry(); const composition = useTimeComposition(entry.key, isCurrent);
  const errorRef = useRef<HTMLParagraphElement>(null); const errorId = useId(); const owner = useRef<Element | null>(null);
  // 기능 : 연속 필터 변경을 최신 초안에 병합하되 닫힌 창의 입력은 거부한다.
  function change(patch: Partial<Filters>) { if (!isCurrent()) return; latest.current = { ...latest.current, ...patch }; setDraft(latest.current); }
  // 기능 : 현재 창의 확정 입력만 검증하고 적용하며 오류 초점의 소유권을 기록한다.
  function apply() { if (!isCurrent() || composition.blocked()) return; const message = timeFilterError(latest.current); owner.current = document.activeElement; setError(message); if (!message) onApply(latest.current); }
  // 기능 : 예약 프레임 없이 오류 표시 뒤 현재 소유자에게만 초점을 제공한다.
  useEffect(function errorFocus() { if (error && isCurrent() && (document.activeElement === owner.current || document.activeElement === document.body)) errorRef.current?.focus(); }, [error, isCurrent]);
  // 기능 : 같은 이름도 ID별 선택지로 보존한다.
  function choices(key: "project" | "task" | "member") { return [...new Map(rows.map(row => [row[`${key}Id`], key === "project" ? row.projectName : key === "task" ? row.taskTitle : row.memberName])).entries()].filter(([id]) => !!id); }
  return <Dialog title="Time filters" onClose={onClose} className="time-filters-dialog"><form aria-describedby={error ? errorId : undefined} onSubmit={event => { event.preventDefault(); apply(); }} onCompositionStart={composition.start} onCompositionEnd={composition.end} onBlur={composition.clear} onKeyDownCapture={event => { if ((composition.blocked() || event.nativeEvent.isComposing || event.keyCode === 229) && ["Enter", "Escape"].includes(event.key)) { event.preventDefault(); event.stopPropagation(); } }}>
    {(["project", "task", "member"] as const).map(key => <label key={key}>{key === "project" ? "Project" : key === "task" ? "Task" : "Member"}<select aria-label={`Filter ${key}`} value={draft[key]} onChange={event => change({ [key]: event.target.value })}><option value="">All {key}s</option>{draft[key] && !choices(key).some(([id]) => id === draft[key]) && <option value={draft[key]}>Unavailable {key}</option>}{choices(key).map(([id, name]) => <option key={id} value={id}>{name || "Untitled"}</option>)}</select></label>)}
    <label>Billing status<select aria-label="Filter billing" value={draft.billing} onChange={event => change({ billing: event.target.value })}><option value="">All statuses</option><option value="unbilled">Unbilled</option><option value="billed">Billed</option><option value="nonbillable">Non-billable</option></select></label>
    <div><label>From<input type="date" aria-label="From date" min="1900-01-01" max="9999-12-31" value={draft.from} onChange={event => change({ from: event.target.value })} /></label><label>To<input type="date" aria-label="To date" min="1900-01-01" max="9999-12-31" value={draft.to} onChange={event => change({ to: event.target.value })} /></label></div>
    {error && <p id={errorId} ref={errorRef} tabIndex={-1} role="alert">{error}</p>}<footer><button type="button" onClick={onClose}>Cancel</button><button className="client-primary" type="submit">Apply filters</button></footer>
  </form></Dialog>;
}
