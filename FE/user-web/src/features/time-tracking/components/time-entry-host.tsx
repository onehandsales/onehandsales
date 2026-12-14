import { useLocale } from "@/lib/i18n/use-locale";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Dialog } from "@/components/ui/dialog";
import { usePreviewEnvironment } from "@/features/preview";
import { useProjects } from "@/features/projects/data-access";
import { useTasks } from "@/features/tasks/data-access";
import { useTimeStore } from "../data/time-context";
import { ManualTimeForm } from "./manual-time-form";
import { useMemo } from "react";
import { useTimeEntry } from "../hooks/use-time-entry";
import { useTimeReadRetry } from "../hooks/use-time-read-retry";
// 기능 : 수동 입력 URL의 대상 ID를 검증하고 취소·성공을 서로 다른 이력 결과로 연결한다.
export function TimeEntryHost() {
  const { t, locale } = useLocale();
  const location = useLocation(); const navigate = useNavigate(); const [params] = useSearchParams(); const projects = useProjects(); const tasks = useTasks(); const { store, state } = useTimeStore(); const { state: preview } = usePreviewEnvironment();
  const entry = useTimeEntry(); const visit = useMemo(() => ({ key: entry.key, closed: false }), [entry.key]); const retry = useTimeReadRetry([projects, tasks], () => !visit.closed);
  // 기능 : 성공 후 시간 폼과 이전 작업 패널 표시만 제거하고 조회 문맥을 보존한다.
  function finish(saved = false) { if (!entry.isCurrent() || visit.closed) return; visit.closed = true; const next = new URLSearchParams(params); for (const key of ["timeEntry", "timeProject", "timeTask"]) next.delete(key); const navigationState = { ...location.state, timeEntryCreated: saved ? crypto.randomUUID() : undefined, timeEntryRevision: saved ? preview.revision : undefined }; delete navigationState.timeEntryOpened; delete navigationState.taskPanelEntry; void navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { replace: true, state: navigationState, preventScrollReset: true }); }
  // 기능 : 버튼 진입의 취소는 원래 작업 패널까지 복귀하고 직접 URL은 자기 쿼리만 정리한다.
  function close() { if (!entry.isCurrent() || visit.closed) return; if (location.state?.timeEntryOpened) { visit.closed = true; void navigate(-1); } else finish(); }
  if (state.scenario === "denied") return <Dialog title={t({ key: "taskDetail.addTimeEntry" })} onClose={close}><p role="alert">{t({ key: "taskDetail.timerAccess" })}</p></Dialog>;
  if (projects.isError || tasks.isError || !projects.data || !tasks.data) return <Dialog title={t({ key: "taskDetail.addTimeEntry" })} onClose={close}>{projects.isError || tasks.isError ? <div role="alert"><p>{locale === "en" ? projects.error?.message ?? tasks.error?.message : t({ key: "common.errorMessage" })}</p><button type="button" onClick={retry}>{t({ key: "taskDetail.timerRetry" })}</button></div> : <p role="status">{t({ key: "taskDetail.timerPreparing" })}</p>}</Dialog>;
  const projectId = params.get("timeProject") ?? ""; const taskId = params.get("timeTask") ?? ""; const project = projects.data.find(row => row.id === projectId); const task = tasks.data.find(row => row.id === taskId); const memberId = store.memberId(projects.scope);
  if (projectId && !project || taskId && (!task || task.projectId !== projectId) || !memberId) return <Dialog title={t({ key: "taskDetail.addTimeEntry" })} onClose={close}><p role="alert">{t({ key: "taskDetail.timerUnavailable" })}</p></Dialog>;
  return <ManualTimeForm initial={{ projectId, taskId, memberId, day: "2024-02-07", rate: "", note: "", hours: "00", minutes: "00", seconds: "00", withoutTimer: true }} scope={projects.scope} projects={projects.data} tasks={tasks.data} taskStore={tasks.store} ownMemberId={memberId} owner={preview.session?.role === "owner"} onClose={close} onSaved={() => finish(true)} />;
}
