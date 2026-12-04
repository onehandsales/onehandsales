import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { CheckCircle2, MoreHorizontal, Pencil } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { useTemplateEntry } from "../hooks/use-template-entry";
import { useTemplateReadRetry } from "../hooks/use-template-read-retry";
import { useTemplates } from "../hooks/use-templates";
import type { TaskTemplate } from "../model/template-types";
import { TemplateNameDialog } from "./template-name-dialog";
import { TemplateTaskEditor } from "./template-task-editor";
import { TemplateFileCard } from "./template-files";

// 기능 : 빈 안내 그림은 실제 템플릿 데이터와 분리하고 이름 생성으로 진입한다.
function TemplateIntro({ onCreate, disabled }: { onCreate: () => void; disabled: boolean }) {
  return <div className="task-templates-intro"><img src="/images/bonsai/tasks-template-guide.png" alt="Illustration of reusable task templates" /><div><h2>Prefill Tasks With Templates</h2><p>Make the process of managing a new project easier by adding preset task lists. You can add or edit the tasks anytime as your process evolves.</p><button type="button" className="task-primary" disabled={disabled} onClick={onCreate}>New Template</button></div><p className="task-template-support">Have questions? <Link to="/support">Contact Support</Link></p></div>;
}
// 기능 : 실제 템플릿 ID와 편집 query를 목록·직접 주소·앞뒤 이력에 연결한다.
export function TemplateWorkspace() {
  const query = useTemplates(); const entry = useTemplateEntry(); const retry = useTemplateReadRetry([query]); const [params] = useSearchParams(); const location = useLocation(); const navigate = useNavigate();
  const [message, setMessage] = useState<{ text: string; entry: string; context: string; transition: boolean } | null>(null);
  const opening = useRef(false); const created = useRef<string | null>(null); const newTask = useRef<HTMLButtonElement>(null);
  const entryKey = entry.key; const dialogKey = `${query.scope.revision}:${location.key}`;
  const context = `${query.scope.revision}:${query.state.contextRevision}`;
  // 기능 : 성공 직후 복귀 한 번에만 안내를 넘기고 다음 방문이나 실행 범위에서는 폐기한다.
  useEffect(function bindMessage() { if (!message) return; if (message.context !== context) { setMessage(null); created.current = null; } else if (message.entry !== entryKey) setMessage(message.transition ? { ...message, entry: entryKey, transition: false } : null); }, [message, entryKey, context]);
  // 기능 : 현재 성공 결과를 복귀 방문에서 한 번 표시하도록 고정한다.
  function notify(text: string) { setMessage({ text, entry: entryKey, context, transition: true }); }
  const optionIntent = useRef<object | null>(null); const renderedOption = optionIntent.current;
  const [options, setOptions] = useState({ entryKey, open: false });
  // 이유 : 이력이 바뀌면 선택 창의 열림 의도를 폐기해 뒤로가기로 되살아나지 않게 한다.
  if (options.entryKey !== entryKey) setOptions({ entryKey, open: false });
  // 기능 : 선택 창을 새 의도로 열어 이전 창의 선택과 취소를 분리한다.
  function openOptions() { if (!entry.isCurrent() || optionIntent.current && options.open) return; optionIntent.current = {}; setOptions({ entryKey, open: true }); }
  // 기능 : 현재 열린 선택 창만 닫아 이전 닫기가 재열린 창을 지우지 않게 한다.
  function closeOptions() { if (!entry.isCurrent() || !renderedOption || optionIntent.current !== renderedOption) return; optionIntent.current = null; setOptions({ entryKey, open: false }); }
  // 기능 : 템플릿 소유의 진입 표식만 제거하고 외부 이력 상태는 보존한다.
  function retainedState() { const state = { ...location.state }; delete state.templateDialogEntry; return Object.keys(state).length ? state : null; }
  // 기능 : 새 이력에 도착한 뒤에만 다음 모달 진입을 허용한다.
  useEffect(function releaseOpening() { opening.current = false; optionIntent.current = null; }, [entryKey]);
  const requested = params.get("template"); const id = requested ?? query.data?.[0]?.id ?? ""; const action = params.get("templateDialog"); const taskId = params.get("templateTask");
  // 기능 : 빈 템플릿 생성으로 사라진 진입 버튼 대신 다음 작업 추가 버튼으로 초점을 이어 준다.
  useEffect(function focusCreatedTemplate() { if (created.current === id && !action && !query.isPending && newTask.current) { created.current = null; if (entry.isCurrent() && (document.activeElement === document.body || document.activeElement?.id === "main-content")) newTask.current.focus(); } }, [id, action, query.isPending, query.data, entry]);
  // 기능 : 편집 진입을 한 이력으로 추가하고 원래 템플릿·탭을 보존한다.
  function openDialog(kind: "new" | "rename" | "task", target?: string) {
    if (!entry.isCurrent() || opening.current || params.has("templateDialog") || params.has("templateTask")) return;
    opening.current = true;
    const next = new URLSearchParams(params); next.set("tab", "Templates"); next.delete("templateDialog"); next.delete("templateTask");
    if (id) next.set("template", id);
    if (kind === "task") next.set("templateTask", target ?? "new"); else next.set("templateDialog", kind);
    setOptions({ entryKey, open: false }); void navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { state: { ...location.state, templateDialogEntry: true }, preventScrollReset: true });
  }
  // 기능 : 모달 진입 이력이 있으면 복귀하고 직접 URL이면 편집 query만 제거한다.
  function closeDialog() {
    if (!entry.isCurrent()) return;
    if ((location.state as { templateDialogEntry?: boolean } | null)?.templateDialogEntry) { void navigate(-1); return; }
    const next = new URLSearchParams(params); next.delete("templateTask"); next.delete("templateDialog"); void navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { replace: true, state: retainedState(), preventScrollReset: true });
  }
  // 기능 : 성공한 템플릿 이름과 ID를 현재 이력에 반영하고 성공 안내를 표시한다.
  function named(template: TaskTemplate) { if (!entry.isCurrent()) return; if (action === "rename") closeDialog(); else { created.current = template.id; const next = new URLSearchParams(params); next.set("template", template.id); next.delete("templateDialog"); void navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { replace: true, state: retainedState(), preventScrollReset: true }); } notify(action === "new" ? "Task template successfully created." : "Task template updated."); }
  // 기능 : 저장 성공 뒤 편집 이력을 닫고 실제 결과만 안내한다.
  function saved(value: string) { if (!entry.isCurrent()) return; closeDialog(); notify(value); }
  // 기능 : 템플릿 선택은 별도 이력으로 남기고 이전 편집 초안을 폐기한다.
  function select(value: string) { if (!entry.isCurrent() || !optionIntent.current || optionIntent.current !== renderedOption) return; optionIntent.current = null; const next = new URLSearchParams(params); next.set("template", value); next.delete("templateTask"); next.delete("templateDialog"); void navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { state: retainedState(), preventScrollReset: true }); setOptions({ entryKey, open: false }); }
  // 기능 : 닫혔거나 교체된 선택 창에서는 새 템플릿 작성으로 이동하지 않는다.
  function createFromOptions() { if (!renderedOption || optionIntent.current !== renderedOption) return; optionIntent.current = null; openDialog("new"); }

  if (query.isPending) return <p className="template-read-state" role="status">Loading task templates…</p>;
  if (query.isError || query.state.scenario === "denied") return <div className="template-read-state" role="alert"><h2>Task templates unavailable</h2><p>{query.error?.message ?? "Task templates are unavailable in this local access scenario."}</p><button type="button" onClick={retry}>Retry templates</button></div>;
  const template = id ? query.data?.find(item => item.id === id) ?? query.store.current(query.scope, id) : null;
  const existingTask = template?.tasks.find(task => task.id === taskId);
  const returnParams = new URLSearchParams(params); returnParams.delete("template"); returnParams.delete("templateTask"); returnParams.delete("templateDialog");
  return <>
    {!query.editable && <p className="template-read-state">Only the workspace owner can edit task templates in this preview.</p>}
    {requested && !template ? <div className="template-read-state" role="alert"><h2>Task template unavailable</h2><p>This template is missing or outside this workspace.</p><Link to={{ pathname: location.pathname, search: returnParams.toString(), hash: location.hash }} state={retainedState()} preventScrollReset>Return to templates</Link></div> : template ? <div className="template-workspace">
      <header className="template-heading"><div><h2>{template.name}</h2><button type="button" aria-label="Edit template name" disabled={!query.editable} onClick={() => openDialog("rename")}><Pencil size={16} /></button><button type="button" aria-label="Template options" onClick={openOptions}><MoreHorizontal size={18} /></button></div><button ref={newTask} type="button" className="task-primary" disabled={!query.editable} onClick={() => openDialog("task")}>New Task</button></header>
      {!template.tasks.length ? <div className="task-template-empty">No tasks created yet.<br />Create a <button type="button" disabled={!query.editable} onClick={() => openDialog("task")}>new task</button>.</div> : <div className="template-task-list">{template.tasks.map(task => <details key={task.id} data-template-task-id={task.id}><summary>{task.title}</summary><div className="template-task-detail">{task.description && <p>{task.description}</p>}<div className="template-file-list">{task.files.map(file => <TemplateFileCard key={`${entryKey}:${file.id}`} entry={file} isCurrent={entry.isCurrent} />)}</div><ul>{task.subtasks.map(child => <li key={child.id}>{child.completed ? "✓" : "○"} {child.title}</li>)}</ul><button type="button" disabled={!query.editable} onClick={() => openDialog("task", task.id)}>Edit task</button></div></details>)}</div>}
    </div> : <TemplateIntro disabled={!query.editable} onCreate={() => openDialog("new")} />}
    {options.entryKey === entryKey && options.open && <Dialog title="Task templates" onClose={closeOptions}><nav aria-label="Choose task template">{query.data?.map(item => <button type="button" key={item.id} aria-current={id === item.id ? "true" : undefined} onClick={() => select(item.id)}>{item.name}</button>)}</nav><button type="button" className="task-primary" disabled={!query.editable} onClick={createFromOptions}>New Template</button></Dialog>}
    {action === "new" && <TemplateNameDialog key={dialogKey} onSaved={named} onClose={closeDialog} />}
    {action === "rename" && template && <TemplateNameDialog key={dialogKey} existing={template} onSaved={named} onClose={closeDialog} />}
    {taskId && template && (taskId === "new" || existingTask ? <TemplateTaskEditor key={dialogKey} templateId={template.id} existing={existingTask} onSaved={saved} onClose={closeDialog} /> : <Dialog title="Template task unavailable" onClose={closeDialog}><p>This template task is no longer available.</p><button type="button" onClick={closeDialog}>Return to template</button></Dialog>)}
    {message && message.context === context && <div className="template-feedback" role="status"><CheckCircle2 size={17} /><span>{message.text}</span><button type="button" aria-label="Dismiss template message" onClick={() => { if (entry.isCurrent()) setMessage(current => current === message ? null : current); }}>×</button></div>}
  </>;
}
