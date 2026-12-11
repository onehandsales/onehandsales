import { useLocale } from "@/lib/i18n/use-locale";
import { Dialog } from "@/components/ui/dialog";
import { ViewedObject } from "@/features/global-search";
import { useProjects } from "@/features/projects";
import { useEffect,useMemo,useRef } from "react";
import { useLocation,useNavigate,useSearchParams } from "react-router-dom";
import { useTaskEntry } from "../hooks/use-task-entry";
import { useTaskReadRetry } from "../hooks/use-task-read-retry";
import { useTasks } from "../hooks/use-tasks";
import { TaskPanelLifetime } from "../model/task-entry-context";
import type { Task,TaskStatus } from "../model/task-types";
import { taskStatuses } from "../model/task-types";
import { newTaskDraft } from "../model/task-values";
import { TaskPanel } from "./task-panel";
// 기능 : 작업 query를 접근 가능한 같은 원본에 연결하고 직접 URL·뒤로/앞으로·닫기를 실제 이력으로 처리한다.
export function TaskHost() {
  const { t, locale } = useLocale(); const [params] = useSearchParams(); const location = useLocation(); const navigate = useNavigate(); const query = useTasks(); const projects = useProjects(); const id = params.get("task") ?? ""; const projectId = params.get("taskProject") ?? ""; const candidate = params.get("taskStatus") as TaskStatus; const status = taskStatuses.includes(candidate) ? candidate : "To Do";
  const entry = useTaskEntry();
  const gate = useMemo(() => ({ key: entry.key, closed: false, controller: new AbortController() }), [entry.key]);
  // 기능 : 패널 요청을 닫기와 연결하고 StrictMode 재설정에서는 현재 수명을 복구한다.
  useEffect(function bindPanel() { if (gate.controller.signal.aborted && !gate.closed) gate.controller = new AbortController(); return function dispose() { gate.controller.abort(); }; }, [gate]);
  const panelLifetime = useMemo(() => ({ isCurrent: () => !gate.closed && entry.isCurrent(), get signal() { return gate.controller.signal; } }), [gate, entry]);
  const retry = useTaskReadRetry([query, projects], panelLifetime.isCurrent);
  const closeRef = useRef(close);
  // 기능 : 삭제 결과 처리에서는 가장 최근 이력 닫기를 사용한다.
  useEffect(function updateClose() { closeRef.current = close; });
  const seenRemoval = useRef(query.state.lifecycle?.sequence);
  // 기능 : 열린 대상이 방금 보관·삭제되면 원래 이력으로 닫되 이미 없는 ID의 새 진입은 안내를 유지한다.
  useEffect(function closeRemovedTarget() {
    const result = query.state.lifecycle; if (!result || result.sequence === seenRemoval.current) return; seenRemoval.current = result.sequence;
    if (result.id === id) closeRef.current();
  }, [query.state.lifecycle, id]);
  // 기능 : 패널 진입 이력이 있으면 원래 화면으로 돌아가고 직접 URL은 관련 query만 제거한다.
  function close() { if (!entry.isCurrent() || gate.closed) return; gate.closed = true; gate.controller.abort(); if ((location.state as { taskPanelEntry?: boolean } | null)?.taskPanelEntry) { void navigate(-1); return; } const next = new URLSearchParams(params); for (const key of ["task", "taskProject", "taskStatus"]) next.delete(key); void navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { replace: true, preventScrollReset: true, state: location.state }); }
  // 기능 : 첫 저장 이후 같은 이력의 초안 URL을 실제 작업 ID로 교체한다.
  function created(task: Task) { if (!panelLifetime.isCurrent()) return; const next = new URLSearchParams(params); next.set("task", task.id); next.delete("taskProject"); next.delete("taskStatus"); void navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { replace: true, preventScrollReset: true, state: location.state }); }
  if (query.isError || projects.isError || !query.data || !projects.data) return <Dialog title={t({ key: "taskWork.details" })} onClose={close}>{query.isError || projects.isError ? <div role="alert"><p>{locale === "en" ? query.error?.message ?? projects.error?.message : t({ key: "common.errorMessage" })}</p><button onClick={retry}>{t({ key: "taskWork.retryDetails" })}</button></div> : <p role="status">{t({ key: "taskWork.preparing" })}</p>}</Dialog>;
  if (query.state.scenario === "denied" || projects.state.scenario === "denied") return <Dialog title={t({ key: "taskWork.access" })} onClose={close}><p>{t({ key: "taskWork.restricted" })}</p><button onClick={close}>{t({ key: "taskWork.returnTasks" })}</button></Dialog>;
  const current = id === "new" ? null : query.store.current(query.scope, id); const invalid = id !== "new" && !current || id === "new" && projectId && !projects.data.some(project => project.id === projectId);
  if (invalid || query.state.scenario === "empty") return <Dialog title={t({ key: "taskWork.missing" })} onClose={close}><p>{t({ key: "taskWork.missingTask" })}</p><button onClick={close}>{t({ key: "taskWork.returnTasks" })}</button></Dialog>;
  return <TaskPanelLifetime.Provider value={panelLifetime}>{current && !query.isFetching && !projects.isFetching && <ViewedObject kind="Task" id={current.id}/>}<TaskPanel key={`${query.scope.actorId}:${query.scope.workspaceId}:${query.scope.revision}:${location.key}:${entry.lifetime.epoch}:${id}`} initial={current ?? newTaskDraft(projectId, status)} existing={current} fixedProject={!!projectId} projects={projects.data} onCreated={created} onClose={close} /></TaskPanelLifetime.Provider>;
}
