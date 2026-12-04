import type { ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useTimeEntry } from "../hooks/use-time-entry";
// 기능 : 기존 조회 문맥을 유지하며 대상 ID가 고정된 시간 입력 이력을 연다.
export function TimeEntryLink({ projectId = "", taskId = "", children, className, label }: { projectId?: string; taskId?: string; children: ReactNode; className?: string; label?: string }) {
  const location = useLocation(); const navigate = useNavigate(); const entry = useTimeEntry();
  // 기능 : 작업 패널을 시간 모달로 전환하되 취소는 이전 이력으로 복귀시킨다.
  function open() { if (!entry.isCurrent()) return; const params = new URLSearchParams(location.search); if (params.has("timeEntry")) return; for (const key of ["task", "taskProject", "taskStatus"]) params.delete(key); params.set("timeEntry", "new"); if (projectId) params.set("timeProject", projectId); else params.delete("timeProject"); if (taskId) params.set("timeTask", taskId); else params.delete("timeTask"); void navigate({ pathname: location.pathname, search: params.toString(), hash: location.hash }, { state: { ...location.state, timeEntryOpened: true }, preventScrollReset: true }); }
  return <button type="button" className={className} aria-label={label} onClick={open}>{children}</button>;
}
