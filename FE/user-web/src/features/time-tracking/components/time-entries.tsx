import { useRef, useState } from "react";
import { ChevronDown, ChevronUp, MoreHorizontal } from "lucide-react";
import type { ReactNode } from "react";
import { useTimeEntry } from "../hooks/use-time-entry";
import { Link, useLocation } from "react-router-dom";
import { useLocale } from "@/lib/i18n/use-locale";
import { Dialog } from "@/components/ui/dialog";
import { TaskLink } from "@/features/tasks/components/task-link";
import { projectDate, projectDuration, projectMoney } from "@/features/projects/data-access";
import { timeBilling, timeTotals, type TimeRow } from "../model/time-report";
// 기능 : 시간의 프로젝트 이동에서 검색 복귀만 전달하고 시간 전용 필터와 생성 의도는 재생하지 않는다.
export function TimeProjectLink({ id, children, className }: { id: string; children: ReactNode; className?: string }) { const location = useLocation(); const entry = useTimeEntry(); return <Link className={className} to={`/app/projects/${encodeURIComponent(id)}?tab=Time+Tracking`} state={{ searchReturn: location.state?.searchReturn }} onClick={event => { if (!entry.isCurrent()) event.preventDefault(); }}>{children}</Link>; }
// 기능 : 시간 행의 원본 task ID가 유효할 때만 같은 조회 문맥의 상세 링크를 제공한다.
export function TimeTaskName({ row }: { row: TimeRow }) { const { t } = useLocale(); const title = row.taskTitle || row.note || t({ key: "projectDetail.noTask" }); return <>{row.taskAvailable ? <TaskLink id={row.taskId}>{title}</TaskLink> : <span>{title}</span>}{row.note && row.taskTitle && <small>{row.note}</small>}</>; }
// 기능 : 날짜별 그룹·합계와 개별 저장 ID를 목록으로 표시한다.
export function TimeEntries({ rows }: { rows: TimeRow[] }) {
  const { t, locale } = useLocale();
  const entry = useTimeEntry(); const [collapsed, setCollapsed] = useState<string[]>([]);
  const opened = useRef<{ id: string } | null>(null); const [selection, setSelection] = useState<typeof opened.current>(null); const selected = selection && opened.current === selection ? rows.find(row => row.id === selection.id) : null;
  // 기능 : 날짜 접기를 최신 표시 상태에 적용하고 이전 방문의 제어를 거부한다.
  function toggle(day: string) { if (entry.isCurrent()) setCollapsed(current => current.includes(day) ? current.filter(value => value !== day) : [...current, day]); }
  // 기능 : 행 안내를 고유 열기 의도로 구분하여 이전 닫기가 새 안내를 지우지 못하게 한다.
  function show(id: string) { if (!entry.isCurrent() || opened.current) return; const value = { id }; opened.current = value; setSelection(value); }
  // 기능 : 현재 행 안내의 닫기만 동기 확정한다.
  function close() { if (!entry.isCurrent() || !selection || opened.current !== selection) return; opened.current = null; setSelection(null); }
  const days = [...new Set(rows.map(row => row.day))].sort().reverse();
  const columns = ["time.description", "time.project", "time.value", "time.member", "time.duration", "time.actions"] as const;
  return <>
    <div className="time-table-scroll" tabIndex={0} role="region" aria-label={t({ key: "time.entries" })}>
      <table className="time-entry-table">
        <thead><tr>{columns.map((key, index) => <th key={key} scope="col">
          {index === columns.length - 1 ? <span className="sr-only">{t({ key })}</span> : t({ key })}
        </th>)}</tr></thead>
        {days.map(day => {
          const entries = rows.filter(row => row.day === day);
          const hidden = collapsed.includes(day);
          return <tbody key={day}>
            <tr className="time-day"><th colSpan={6} scope="rowgroup">
              <button type="button" aria-expanded={!hidden} onClick={() => toggle(day)}>
                <span>{day === "2024-02-07" ? t({ key: "time.today" }) : projectDate(day, locale)}</span>
                <span>{projectDuration(timeTotals(entries).seconds)} {hidden ? <ChevronDown size={18} aria-hidden="true" /> : <ChevronUp size={18} aria-hidden="true" />}</span>
              </button>
            </th></tr>
            {!hidden && entries.map(row => <tr key={row.id} data-time-entry-id={row.id} data-project-id={row.projectId} data-task-id={row.taskId}>
              <td><TimeTaskName row={row} /></td>
              <td><TimeProjectLink className="time-project-name" id={row.projectId}>
                <strong>{row.projectName}</strong><small>{row.clientName}</small>
              </TimeProjectLink></td>
              <td>{row.rateMissing ? "—" : projectMoney(row.amountMinor, "USD", locale)}</td>
              <td><span className="time-member" title={row.memberName} aria-label={row.memberName}>
                {row.memberName.replace(/\(preview\)/g, "").trim().split(/\s+/).map(word => word[0]).slice(0, 2).join("")}
              </span></td>
              <td>{projectDuration(row.seconds)}</td>
              <td><button type="button" aria-label={t({ key: "time.rowOptions", values: { name: row.taskTitle || row.note || t({ key: "projectDetail.noTask" }), seconds: row.seconds } })}
                onClick={() => show(row.id)}><MoreHorizontal size={20} aria-hidden="true" /></button></td>
            </tr>)}
          </tbody>;
        })}
      </table>
    </div>
    {selected && <Dialog title={t({ key: "time.record" })} onClose={close}>
      <p>{projectDate(selected.day, locale)} · {selected.memberName}</p>
      <p>{projectDuration(selected.seconds)} · {t({ key: "projectDetail.seconds", values: { value: selected.seconds } })}</p>
      <p>{t({ key: "time.rateDetail", values: { rate: selected.rateMissing ? t({ key: "time.rateNone" }) : projectMoney(selected.rateMinor, "USD", locale) } })}</p>
      <p>{t({ key: timeBilling(selected) === "nonbillable" ? "projectDetail.nonBillable" : timeBilling(selected) === "billed" ? "projectDetail.billed" : "projectDetail.unbilled" })}</p>
      {selected.note && <p>{selected.note}</p>}
      <p>{t({ key: "time.recordHint" })}</p>
    </Dialog>}
  </>;
}
