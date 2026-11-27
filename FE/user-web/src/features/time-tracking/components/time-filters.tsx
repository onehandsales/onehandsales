import { useRef, useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { timeFilterError, type TimeFilters as Filters, type TimeRow } from "../model/time-report";
// 기능 : 미수록 필터 내부는 명시적 목 조건으로 입력하고 적용 전 초안을 분리한다.
export function TimeFilters({ initial, rows, onApply, onClose }: { initial: Filters; rows: TimeRow[]; onApply: (filters: Filters) => void; onClose: () => void }) {
  const [draft, setDraft] = useState(initial); const [error, setError] = useState(""); const composing = useRef(false); const errorRef = useRef<HTMLParagraphElement>(null);
  // 기능 : 필터 오류를 표시하고 초점을 안내로 연결한다.
  function apply() { const message = timeFilterError(draft); setError(message); if (message) requestAnimationFrame(() => errorRef.current?.focus()); else onApply(draft); }
  // 기능 : 같은 이름도 ID별 선택지로 보존한다.
  function choices(key: "project" | "task" | "member") { return [...new Map(rows.map(row => [row[`${key}Id`], key === "project" ? row.projectName : key === "task" ? row.taskTitle : row.memberName])).entries()].filter(([id]) => !!id); }
  return <Dialog title="Time filters" onClose={onClose} className="time-filters-dialog"><form onSubmit={event => { event.preventDefault(); if (!composing.current) apply(); }} onCompositionStart={() => { composing.current = true; }} onCompositionEnd={() => { composing.current = false; }} onBlur={() => { composing.current = false; }} onKeyDownCapture={event => { if ((composing.current || event.nativeEvent.isComposing || event.keyCode === 229) && ["Enter", "Escape"].includes(event.key)) { event.preventDefault(); event.stopPropagation(); } }}>
    {(["project", "task", "member"] as const).map(key => <label key={key}>{key === "project" ? "Project" : key === "task" ? "Task" : "Member"}<select aria-label={`Filter ${key}`} value={draft[key]} onChange={event => setDraft({ ...draft, [key]: event.target.value })}><option value="">All {key}s</option>{draft[key] && !choices(key).some(([id]) => id === draft[key]) && <option value={draft[key]}>Unavailable {key}</option>}{choices(key).map(([id, name]) => <option key={id} value={id}>{name || "Untitled"}</option>)}</select></label>)}
    <label>Billing status<select aria-label="Filter billing" value={draft.billing} onChange={event => setDraft({ ...draft, billing: event.target.value })}><option value="">All statuses</option><option value="unbilled">Unbilled</option><option value="billed">Billed</option><option value="nonbillable">Non-billable</option></select></label>
    <div><label>From<input type="date" aria-label="From date" min="1900-01-01" max="9999-12-31" value={draft.from} onChange={event => setDraft({ ...draft, from: event.target.value })} /></label><label>To<input type="date" aria-label="To date" min="1900-01-01" max="9999-12-31" value={draft.to} onChange={event => setDraft({ ...draft, to: event.target.value })} /></label></div>
    {error && <p ref={errorRef} tabIndex={-1} role="alert">{error}</p>}<footer><button type="button" onClick={onClose}>Cancel</button><button className="client-primary" type="submit">Apply filters</button></footer>
  </form></Dialog>;
}
