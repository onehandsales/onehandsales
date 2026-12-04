import { useRef, useState, Fragment } from "react";
import { ChevronDown, ChevronUp, MoreHorizontal } from "lucide-react";
import type { ReactNode } from "react";
import { useTimeEntry } from "../hooks/use-time-entry";
import { Link, useLocation } from "react-router-dom";
import { Dialog } from "@/components/ui/dialog";
import { TaskLink } from "@/features/tasks/components/task-link";
import { projectDuration } from "@/features/projects/model/project-settings";
import { projectDate, projectMoney } from "@/features/projects/model/project-view";
import { timeBilling, timeTotals, type TimeRow } from "../model/time-report";
// 기능 : 시간의 프로젝트 이동에서 검색 복귀만 전달하고 시간 전용 필터와 생성 의도는 재생하지 않는다.
export function TimeProjectLink({ id, children, className }: { id: string; children: ReactNode; className?: string }) { const location = useLocation(); const entry = useTimeEntry(); return <Link className={className} to={`/app/projects/${encodeURIComponent(id)}?tab=Time+Tracking`} state={{ searchReturn: location.state?.searchReturn }} onClick={event => { if (!entry.isCurrent()) event.preventDefault(); }}>{children}</Link>; }
// 기능 : 시간 행의 원본 task ID가 유효할 때만 같은 조회 문맥의 상세 링크를 제공한다.
export function TimeTaskName({ row }: { row: TimeRow }) { const title = row.taskTitle || row.note || "No task"; return <>{row.taskAvailable ? <TaskLink id={row.taskId}>{title}</TaskLink> : <span>{title}</span>}{row.note && row.taskTitle && <small>{row.note}</small>}</>; }
// 기능 : 날짜별 그룹·합계와 개별 저장 ID를 목록으로 표시한다.
export function TimeEntries({ rows }: { rows: TimeRow[] }) {
  const entry = useTimeEntry(); const [collapsed, setCollapsed] = useState<string[]>([]);
  const opened = useRef<{ id: string } | null>(null); const [selection, setSelection] = useState<typeof opened.current>(null); const selected = selection && opened.current === selection ? rows.find(row => row.id === selection.id) : null;
  // 기능 : 날짜 접기를 최신 표시 상태에 적용하고 이전 방문의 제어를 거부한다.
  function toggle(day: string) { if (entry.isCurrent()) setCollapsed(current => current.includes(day) ? current.filter(value => value !== day) : [...current, day]); }
  // 기능 : 행 안내를 고유 열기 의도로 구분하여 이전 닫기가 새 안내를 지우지 못하게 한다.
  function show(id: string) { if (!entry.isCurrent() || opened.current) return; const value = { id }; opened.current = value; setSelection(value); }
  // 기능 : 현재 행 안내의 닫기만 동기 확정한다.
  function close() { if (!entry.isCurrent() || !selection || opened.current !== selection) return; opened.current = null; setSelection(null); }
   const days = [...new Set(rows.map(row => row.day))].sort().reverse();
  return <><div className="time-table-scroll"><table className="time-entry-table"><thead><tr>{["Task / Description", "Project", "Value", "Member", "Time", ""].map((label, index) => <th key={index} scope="col">{label || <span className="sr-only">Options</span>}</th>)}</tr></thead><tbody>{days.map(day => { const entries = rows.filter(row => row.day === day); const hidden = collapsed.includes(day); return <Fragment key={day}><tr className="time-day"><th colSpan={6} scope="rowgroup"><button aria-expanded={!hidden} onClick={() => toggle(day)}><span>{day === "2024-02-07" ? "Today" : new Intl.DateTimeFormat("en-US", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(day + "T00:00:00Z"))}</span><span>{projectDuration(timeTotals(entries).seconds)} {hidden ? <ChevronDown size={18} /> : <ChevronUp size={18} />}</span></button></th></tr>{!hidden && entries.map(row => <tr key={row.id} data-time-entry-id={row.id} data-project-id={row.projectId} data-task-id={row.taskId}><td><TimeTaskName row={row} /></td><td><TimeProjectLink className="time-project-name" id={row.projectId}><i />{row.projectName} - {row.clientName}</TimeProjectLink></td><td>{row.rateMissing ? "—" : projectMoney(row.amountMinor, "USD")}</td><td><span className="time-member" title={row.memberName} aria-label={row.memberName}>{row.memberName.replace(/\(preview\)/g, "").trim().split(/\s+/).map(word => word[0]).slice(0, 2).join("")}</span></td><td>{projectDuration(row.seconds)}</td><td><button aria-label={`Time entry options: ${row.taskTitle || row.note || "No task"}, ${row.seconds} seconds`} onClick={() => show(row.id)}><MoreHorizontal size={20} /></button></td></tr>)}</Fragment>; })}</tbody></table></div>{selected && <Dialog title="Time entry" onClose={close}><p>{projectDate(selected.day)} · {selected.memberName}</p><p>{projectDuration(selected.seconds)} · {selected.seconds} seconds</p><p>Hourly rate: {selected.rateMissing ? "Not set" : projectMoney(selected.rateMinor, "USD")}</p><p>{timeBilling(selected) === "nonbillable" ? "Non-billable" : timeBilling(selected) === "billed" ? "Billed" : "Unbilled"}</p>{selected.note && <p>{selected.note}</p>}<p>Editing and deleting time entries are not available.</p></Dialog>}</>;
}
