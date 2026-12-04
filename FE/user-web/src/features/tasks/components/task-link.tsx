import { useTaskEntry } from "../hooks/use-task-entry";
import { useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import type { MouseEvent, ReactNode } from "react";
import type { TaskStatus } from "../model/task-types";
// 기능 : 작업 패널 진입을 실제 URL 이력으로 남기고 수정키 링크와 단일 이동을 보존한다.
export function TaskLink({ id = "new", projectId, status, children, className, label }: { id?: string; projectId?: string; status?: TaskStatus; children: ReactNode; className?: string; label?: string }) {
  const location = useLocation(); const entry = useTaskEntry(); const entered = useRef(false); const frame = useRef(0);
  // 기능 : 새 방문에서는 이동을 허용하고 이전 방문의 중복 방지 예약을 정리한다.
  useEffect(function bindVisit() {
    entered.current = false;
    // 기능 : 제거된 링크의 예약을 취소한다.
    return function dispose() { cancelAnimationFrame(frame.current); };
  }, [entry.key]);
  // 기능 : 현재 방문의 일반 클릭만 한 번 이동시키고 새 탭의 기본 링크 동작을 유지한다.
  function open(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!entry.isCurrent() || event.detail > 1 || entered.current) { event.preventDefault(); return; }
    entered.current = true;
    // 기능 : 이동이 중단된 경우 다음 사용자 클릭을 허용한다.
    frame.current = requestAnimationFrame(function release() { entered.current = false; });
  }
  const params = new URLSearchParams(location.search);
  for (const key of ["create", "projectOrigin", "projectClient", "projectStage", "taskProject", "taskStatus", "applyTemplate", "templateProject"]) params.delete(key);
  params.set("task", id); if (projectId) params.set("taskProject", projectId); if (status) params.set("taskStatus", status);
  return <Link className={className} aria-label={label} to={{ pathname: location.pathname, search: params.toString(), hash: location.hash }} state={{ ...location.state, taskPanelEntry: true }} preventScrollReset onClick={open}>{children}</Link>;
}
