import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Dialog } from "@/components/ui/dialog";
import { useProjects } from "@/features/projects";
import { useTasks } from "@/features/tasks";
import { useTemplates } from "../hooks/use-templates";
import { useTemplateMutation } from "../hooks/use-template-mutation";
import { useTemplateApplyEntry } from "../hooks/use-template-apply-entry";
import { useTemplateReadRetry } from "../hooks/use-template-read-retry";
import { applyTaskTemplate } from "../data/apply-task-template";
// 기능 : 적용 선택·실패 초안을 URL 모달 수명에 묶고 실제 작업 원본으로 원자 복사한다.
export function TemplateApplyHost() {
  const templates = useTemplates(); const projects = useProjects(); const tasks = useTasks(); const entry = useTemplateApplyEntry(); const mutation = useTemplateMutation(entry);
  const [params] = useSearchParams(); const location = useLocation(); const navigate = useNavigate();
  const [templateId, setTemplateId] = useState(""); const [projectId, setProjectId] = useState(params.get("templateProject") ?? "");
  const selection = useRef({ templateId, projectId, submission: crypto.randomUUID() }); const closed = useRef(false); const root = useRef<HTMLFormElement>(null);
  const templateField = useRef<HTMLSelectElement>(null); const errorRef = useRef<HTMLParagraphElement>(null); const errorId = useId();
  const retriedChoices = useRef<Element | null>(null); const [focusCancelled, setFocusCancelled] = useState(false);
  const focusOrigin = useRef<Element | null>(null); const cancelButton = useRef<HTMLButtonElement>(null);
  // 기능 : 실행 범위가 바뀌면 저장 전 선택은 유지하되 이전 닫기·초점 의도를 폐기한다.
  useEffect(function resetIntent() { closed.current = false; retriedChoices.current = null; setFocusCancelled(false); }, [entry.key]);
  // 기능 : 현재 열려 있는 적용 창의 제어만 실행한다.
  function isOpen() { return !closed.current && entry.isCurrent(); }
  const retryReads = useTemplateReadRetry([templates, projects, tasks], isOpen);
  // 기능 : 적용·취소 제어의 초점만 복구하고 같은 모달 안에서 사용자가 옮긴 초점은 보존한다.
  useEffect(function focusError() { if (!entry.isCurrent() || closed.current || mutation.pending || (!mutation.error && !focusCancelled)) return; if (document.activeElement === document.body || document.activeElement === focusOrigin.current) (focusCancelled ? templateField.current : errorRef.current)?.focus(); setFocusCancelled(false); }, [mutation.error, mutation.pending, focusCancelled, entry]);
  const selected = templates.data?.find(row => row.id === templateId); const target = projects.data?.find(row => row.id === projectId);
  const error = templates.error || projects.error || tasks.error;
  const loading = templates.isPending || projects.isPending || tasks.isPending;
  const unavailable = templates.state.scenario === "denied" || projects.state.scenario === "denied" || tasks.state.scenario === "denied" || tasks.state.scenario === "empty";
  // 기능 : 선택지 재조회가 성공하면 사라진 재시도 버튼 대신 첫 선택으로 초점을 돌린다.
  useEffect(function focusRetriedChoices() { if (retriedChoices.current && !loading && !error && !unavailable) { const previous = retriedChoices.current; retriedChoices.current = null; if (entry.isCurrent() && !closed.current && (document.activeElement === document.body || document.activeElement === previous)) templateField.current?.focus(); } }, [loading, error, unavailable, entry]);
  // 기능 : 닫기·취소는 미완료 적용을 중단하고 원래 보드의 조건과 이력으로 복귀한다.
  function close() { if (!isOpen()) return; closed.current = true; entry.lifetime.controller.abort(); if ((location.state as { templateApplyEntry?: boolean } | null)?.templateApplyEntry) { void navigate(-1); return; } const next = new URLSearchParams(params); next.delete("applyTemplate"); next.delete("templateProject"); const state = { ...location.state }; delete state.templateApplyEntry; void navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { replace: true, state: Object.keys(state).length ? state : null, preventScrollReset: true }); }
  // 기능 : 적용 요청만 취소한 뒤 그대로 남은 템플릿 선택으로 초점을 복귀한다.
  function cancelCreation() { if (isOpen() && mutation.cancel()) { focusOrigin.current = document.activeElement === cancelButton.current || document.activeElement === focusOrigin.current ? document.activeElement : null; setFocusCancelled(true); } }
  // 기능 : 저장 중 선택 변경은 막고 새 선택을 동기 snapshot과 별도 적용 의도로 기록한다.
  function choose(kind: "template" | "project", value: string) { if (!isOpen() || mutation.isPending()) return; selection.current = { ...selection.current, [kind === "template" ? "templateId" : "projectId"]: value, submission: crypto.randomUUID() }; if (kind === "template") setTemplateId(value); else setProjectId(value); }
  // 기능 : 원본 snapshot을 작업 저장소에 전달하고 실제 생성 성공 때만 보드로 돌아간다.
  async function submit(event: FormEvent) { event.preventDefault(); if (!isOpen() || mutation.isPending() || loading || error || unavailable) return; const snapshot = { ...selection.current }; focusOrigin.current = root.current?.closest('dialog')?.contains(document.activeElement) && !(document.activeElement instanceof HTMLAnchorElement) ? document.activeElement : null; const result = await mutation.run(signal => applyTaskTemplate(templates.store, projects.store, tasks.store, templates.scope, snapshot.templateId, snapshot.projectId, snapshot.submission, signal)); if (result?.length && isOpen()) close(); }
  // 기능 : 실패한 선택지 조회만 다시 요청하며 이미 고른 ID는 유지한다.
  function retry() { if (!isOpen()) return; const previous = document.activeElement; if (retryReads()) retriedChoices.current = previous; }
  return <Dialog className="template-apply-dialog template-dialog" title="Select Task Template" onClose={close}>
    {loading ? <p className="template-apply-state" role="status">Loading templates and projects…</p> : error || unavailable ? <div className="template-apply-state" role="alert"><p>{error?.message ?? "Task templates cannot be applied in this access scenario."}</p><button type="button" onClick={retry}>Retry template choices</button><button type="button" onClick={close}>Return to task board</button></div> : <form ref={root} onSubmit={submit}>
      <div className="template-apply-fields"><p>Use one of your <Link to="/app/tasks?tab=Templates">Task Templates</Link> to add a preset list of Tasks to one of your projects.</p>
        <label>Template Name<select ref={templateField} aria-label="Template Name" className={templateId ? undefined : "is-empty"} value={templateId} disabled={mutation.pending} onChange={event => choose("template", event.currentTarget.value)}><option value="">Select...</option>{templates.data?.map((row, index) => <option key={row.id} value={row.id}>{row.name}{templates.data!.filter(other => other.name === row.name).length > 1 ? ` (${index + 1})` : ""}</option>)}</select></label>
        {!templates.data?.length && <p className="template-apply-note">No task templates yet. <Link to="/app/tasks?tab=Templates">Create a task template</Link>.</p>}
        {selected && !selected.tasks.length && <p className="template-apply-note" role="status">This template has no tasks. <Link to={`/app/tasks?tab=Templates&template=${encodeURIComponent(selected.id)}`}>Add template tasks</Link>.</p>}
        <label>Project<select aria-label="Template project" className={projectId ? undefined : "is-empty"} value={projectId} disabled={mutation.pending} onChange={event => choose("project", event.currentTarget.value)}><option value="">Select...</option>{projects.data?.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}</select></label>
        {!projects.data?.length && <p className="template-apply-note">No accessible projects are available.</p>}
        {projectId && !target && <p role="alert">This project is unavailable or outside your assigned scope.</p>}
        {templateId && !selected && <p role="alert">This task template is no longer available.</p>}
        {mutation.error && <p ref={errorRef} id={errorId} role="alert" tabIndex={-1}>{mutation.error}</p>}
      </div><footer className={`template-apply-footer${templateId && !target ? " is-incomplete" : ""}`}><button type="submit" className="task-primary" aria-describedby={mutation.error ? errorId : undefined} disabled={mutation.pending || !selected?.tasks.length || !target}>{mutation.pending ? "Creating tasks…" : "Create New Tasks"}</button><button ref={cancelButton} className="template-apply-cancel" type="button" disabled={!mutation.pending} style={{ visibility: mutation.pending ? "visible" : "hidden" }} onClick={cancelCreation}>Cancel creation</button></footer>
    </form>}<p className="template-dialog-support">Have questions? <Link to="/support">Contact Support</Link></p>
  </Dialog>;
}
