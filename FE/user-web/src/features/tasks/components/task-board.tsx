import { Button } from "@/components/ui/button";
import { formatDateOnly } from "@/lib/i18n/formatters";
import { useLocale } from "@/lib/i18n/use-locale";
import { readTaskBucket, taskBucketLabels, taskStatusLabel } from "../model/task-status-labels";
import { invitationAccess,usePreviewEnvironment } from "@/features/preview";
import { Columns3,ListFilter,Plus,Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useLocation,useSearchParams } from "react-router-dom";
import { useTaskBoardScroll } from "../hooks/use-task-board-scroll";
import { useTaskDirectory } from "../hooks/use-task-directory";
import { useTaskReadRetry } from "../hooks/use-task-read-retry";
import { useTasks } from "../hooks/use-tasks";
import { taskStatusStyle } from "../model/task-status-values";
import { taskStatuses } from "../model/task-types";
import { taskInitials,taskReferenceDay } from "../model/task-values";
import { TaskActions } from "./task-actions";
import { TaskFilters } from "./task-filters";
import { TaskLink } from "./task-link";
import { TaskNotice } from "./task-notice";
import { TaskTemplateLink } from "./task-template-link";
// 기능 : 전체·프로젝트 작업을 같은 원본의 세 열로 표시하고 검색·필터를 URL에 보존한다.
export function TaskBoard({ projectId }: { projectId?: string }) {
  const { t, locale } = useLocale();
  const { state: preview } = usePreviewEnvironment(); const invited = !!invitationAccess(preview);
  const query = useTasks();
  const board = useTaskBoardScroll(query.scope, !!query.data && !query.isError);
  const [params] = useSearchParams();
  const location = useLocation();
  const directory = useTaskDirectory();
  const updateFilters = directory.update;
  const value = params.get("taskQ") ?? "";
  const searchField = useRef<HTMLInputElement>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [notice, setNotice] = useState(false);
  const selectedStatus = taskStatuses.find(status => status === params.get("taskStage")) ?? "";
  const selectedProject = params.get("taskProjectFilter") ?? "";
  const bucket = readTaskBucket(params.get("taskBucket"));
  // 기능 : 이력 이동 시 검색 조합·미적용 필터와 안내를 폐기한다.
  useEffect(function discardMovedDrafts() { setFilterOpen(false); setNotice(false); }, [location.key, directory.scopeKey]);
  const retry = useTaskReadRetry([query]);
  const source = (query.data ?? []).filter(task => !projectId || task.projectId === projectId); const matches = source.filter(task => (!selectedStatus || task.status === selectedStatus) && (!selectedProject || task.projectId === selectedProject) && `${task.title} ${task.projectName} ${task.assigneeName ?? ""}`.toLowerCase().includes(value.trim().toLowerCase()) && (!bucket || (bucket === "Completed" ? task.status === "Done" : task.status !== "Done" && (bucket === "Upcoming" ? !task.dueDate || task.dueDate > taskReferenceDay : bucket === "Due Today" ? task.dueDate === taskReferenceDay : bucket === "Overdue" ? !!task.dueDate && task.dueDate < taskReferenceDay : false))));
  const definitions = query.state.scenario === "denied" ? [] : query.store.statuses(query.scope).items;
  const projects = [...new Map(source.map(task => [task.projectId, task.projectName])).entries()];
  const hasFilters = !!(selectedStatus || selectedProject || bucket);
  const bucketKey = bucket && taskBucketLabels[bucket];

  // 기능 : 현재 보드의 필터만 지우고 제거되는 지우기 버튼 대신 검색에 초점을 둔다.
  function clearFilters(summaryOnly = false) {
    if (!directory.isCurrent()) return;
    updateFilters(summaryOnly ? { taskBucket: "" } : { taskQ: "", taskStage: "", taskProjectFilter: "", taskBucket: "" });
    searchField.current?.focus();
  }

  // 기능 : 고정 목 기준일의 상대 표현과 협업자 달력 날짜를 현재 언어로 보여준다.
  function dueLabel(day: string) {
    if (!day) return t({ key: "taskWork.noDue" });
    if (!invited && day === taskReferenceDay) return t({ key: "taskWork.today" });
    if (!invited && day === "2024-02-06") return t({ key: "taskWork.yesterday" });
    return formatDateOnly(locale, day, { month: "short", day: "2-digit" });
  }

  return <div className={`task-board-content${projectId ? " is-project" : ""}`}>
    {query.isPending ? <p role="status">{t({ key: "taskWork.loading" })}</p> : query.isError ? <div role="alert">
      <h2>{t({ key: "taskWork.unavailable" })}</h2>
      <p>{locale === "en" ? query.error.message : t({ key: "common.errorMessage" })}</p>
      <Button variant="secondary" onClick={retry}>{t({ key: "taskWork.retry" })}</Button>
    </div> : <>
      <div className="task-toolbar">
        <div className="task-new-group">
          <TaskLink projectId={projectId} className="task-primary"><Plus size={18} aria-hidden="true" />{t({ key: "taskWork.new" })}</TaskLink>
          {!invited && <TaskTemplateLink projectId={projectId} />}
        </div>
        <div className="task-query-tools">
          <label className="task-search">
            <Search size={18} aria-hidden="true" />
            <input ref={searchField} aria-label={t({ key: "taskWork.search" })} placeholder={t({ key: "taskWork.find" })} value={directory.value}
              onChange={event => directory.change(event.currentTarget.value)} onCompositionStart={directory.start} onCompositionEnd={event => directory.finish(event.currentTarget.value)} />
          </label>
          <Button variant="secondary" className="task-toolbar-button" aria-pressed={hasFilters} onClick={() => { if (directory.isCurrent()) setFilterOpen(true); }}>
            <ListFilter size={18} aria-hidden="true" /> {t({ key: "project.filters" })}
          </Button>
          <Button variant="quiet" className="task-toolbar-button" onClick={() => directory.isCurrent() && setNotice(true)}>
            <Columns3 size={17} aria-hidden="true" /> {t({ key: "taskWork.board" })}
          </Button>
          {(value || hasFilters) && <Button variant="quiet" onClick={() => clearFilters()}>{t({ key: "project.clear" })}</Button>}
        </div>
      </div>
      {bucketKey && <div className="task-bucket">
        {t({ key: bucketKey })}<button type="button" aria-label={t({ key: "taskWork.clearBucket" })} onClick={() => clearFilters(true)}>×</button>
      </div>}
      {!matches.length && <p role="status" className="task-empty">{t({ key: value || hasFilters ? "taskWork.noMatch" : "taskWork.empty" })}</p>}
      <div className="task-board" ref={board} role="region" aria-label={t({ key: "taskWork.boardRegion" })} tabIndex={0}>
        {definitions.map(definition => {
          const stage = taskStatusLabel(locale, definition);
          const cards = matches.filter(task => task.status === definition.id);
          return <section key={definition.id} aria-label={stage}>
            <header className="task-column-heading">
              <h2 className="task-column-title" style={taskStatusStyle(definition)}><span aria-hidden="true" style={{ color: definition.color }}>●</span>{stage}</h2>
              <span>{cards.length}</span>
            </header>
            {cards.map(task => <article key={task.id} data-task-id={task.id} className="task-card">
              <TaskLink id={task.id} label={t({ key: "taskWork.open", values: { name: task.title } })}>
                <strong>{task.title}</strong>
                {!projectId && <span>{task.projectName}</span>}
                <div>
                  <span className={(invited || task.status !== "Done") && task.dueDate && task.dueDate < taskReferenceDay ? "task-overdue" : ""}>{dueLabel(task.dueDate)}</span>
                  {task.assigneeName && <span className="task-avatar" title={task.assigneeName}>{taskInitials(task.assigneeName)}</span>}
                </div>
              </TaskLink>
              <TaskActions key={`${location.key}:${task.id}`} task={task} label={t({ key: "taskWork.actions", values: { name: task.title } })} />
            </article>)}
            <TaskLink projectId={projectId} status={definition.id} className="task-add-row" label={t({ key: "taskWork.newIn", values: { status: stage } })}>
              <Plus size={18} aria-hidden="true" />{t({ key: "taskWork.new" })}
            </TaskLink>
          </section>;
        })}
      </div>
    </>}
    {filterOpen && <TaskFilters status={selectedStatus} project={selectedProject} definitions={definitions} projects={projects} fixedProject={!!projectId} onClose={() => setFilterOpen(false)}
      onApply={values => { setFilterOpen(false); updateFilters(values); }} />}
    {notice && <TaskNotice title={t({ key: "taskWork.views" })} label={t({ key: "taskWork.returnBoard" })} onClose={() => setNotice(false)}><p>{t({ key: "taskWork.boardOnly" })}</p></TaskNotice>}
  </div>;
}
