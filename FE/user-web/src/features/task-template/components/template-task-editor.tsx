import { useLocale } from "@/lib/i18n/use-locale";
import type { Message } from "@/lib/i18n/translate";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import { Link } from "react-router-dom";
import { Dialog } from "@/components/ui/dialog";
import { useTemplates } from "../hooks/use-templates";
import { useTemplateMutation } from "../hooks/use-template-mutation";
import { copyTemplateTask, emptyTemplateTask } from "../model/template-values";
import type { TemplateTask } from "../model/template-types";
import { TemplateFiles } from "./template-files";
import { useTemplateComposition } from "../hooks/use-template-composition";
import { TemplateSubtasks } from "./template-subtasks";

// 기능 : 구성 작업·첨부·하위 초안을 상위 Save Task에서 확정하고 전체 취소를 제공한다.
export function TemplateTaskEditor({ templateId, existing, onSaved, onClose }: { templateId: string; existing?: TemplateTask; onSaved: (message: Message) => void; onClose: () => void }) {
  const { t, locale } = useLocale();
  const query = useTemplates(); const mutation = useTemplateMutation(); const [draft, setDraft] = useState(() => existing ? copyTemplateTask(existing) : emptyTemplateTask());
  const [reading, setReading] = useState(false); const [, setChildDirty] = useState(false); const [localError, setLocalError] = useState(""); const [deleting, setDeleting] = useState(false);
  const [submission] = useState(() => crypto.randomUUID()); const composition = useTemplateComposition(mutation.entry.key, mutation.entry.isCurrent); const locked = mutation.pending || !query.editable; const [revision] = useState(existing?.revision ?? 0);
  const form = useRef<HTMLFormElement>(null); const errorId = useId(); const error = localError || mutation.error;
  const currentDraft = useRef(draft); const readingRef = useRef(false); const childDirtyRef = useRef(false);
  const deleteIntent = useRef<AbortController | null>(null); const renderedDelete = deleteIntent.current; const [focusRequest, setFocusRequest] = useState(false);
  const focusOrigin = useRef<Element | null>(null); const cancelButton = useRef<HTMLButtonElement>(null);
  // 기능 : 실행 범위가 바뀌면 삭제 확인 요청과 초점 의도를 폐기하고 같은 편집기의 초안은 보존한다.
  useEffect(function clearTransientIntent() {
    deleteIntent.current?.abort(); deleteIntent.current = null; setDeleting(false); setFocusRequest(false);
    // 기능 : 편집기 정리에서는 삭제 확인의 취소 신호와 참조도 해제한다.
    return function disposeDelete() { deleteIntent.current?.abort(); deleteIntent.current = null; };
  }, [mutation.entry.key]);
  const titleInvalid = !!error && (!draft.title.trim() || draft.title.trim().length > 200); const descriptionInvalid = !!error && draft.description.length > 4000;
  // 기능 : 렌더 전 요청 잠금과 삭제 확인을 포함해 현재 편집 가능 여부를 판정한다.
  function canEdit() { return mutation.entry.isCurrent() && !mutation.isPending() && query.editable && !deleteIntent.current; }
  // 기능 : 같은 처리 구간의 입력과 비동기 첨부를 최신 초안에 합쳐 저장 snapshot을 유지한다.
  function change(patch: Partial<typeof draft>) { if (!canEdit()) return; currentDraft.current = { ...currentDraft.current, ...patch }; setDraft(currentDraft.current); }
  // 기능 : 이미지 읽기 잠금을 렌더 이전에도 적용하고 종료 뒤 정상 저장을 허용한다.
  const isCurrent = mutation.entry.isCurrent;
  const handleReading = useCallback(function handleReading(value: boolean) { if (!isCurrent()) return; readingRef.current = value; setReading(value); }, [isCurrent]);
  // 기능 : 저장·취소 제어의 초점만 오류 입력으로 복구하고 사용자가 옮긴 다른 초점은 보존한다.
  useEffect(function focusError() {
    if (deleting || (!error && !focusRequest) || mutation.pending || !mutation.entry.isCurrent()) return;
    const selector = focusRequest ? 'input[name="title"]' : localError ? '[data-template-subtask-input]' : '[aria-invalid="true"], [role="alert"]';
    if (document.activeElement === document.body || document.activeElement === focusOrigin.current) form.current?.querySelector<HTMLElement>(selector)?.focus(); setFocusRequest(false);
  }, [error, localError, mutation.pending, focusRequest, mutation.entry, deleting]);
  // 기능 : 하위 초안이 해소되면 상위 저장을 막던 안내도 함께 정리한다.
  function handleChildDraft(dirty: boolean) { if (!canEdit()) return; childDirtyRef.current = dirty; setChildDirty(dirty); if (!dirty) setLocalError(""); }
  // 기능 : 제목·설명의 조합 확정 키를 저장이나 모달 닫기 명령으로 처리하지 않는다.
  function handleKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if ((composition.blocked() || event.nativeEvent.isComposing || event.keyCode === 229) && ["Enter", "Escape"].includes(event.key)) { event.preventDefault(); event.stopPropagation(); }
  }
  // 기능 : 저장 요청만 취소한 뒤 보존된 작업 제목으로 초점을 복귀한다.
  function cancelSave() { if (mutation.cancel()) { focusOrigin.current = document.activeElement === cancelButton.current || document.activeElement === focusOrigin.current ? document.activeElement : null; setFocusRequest(true); } }
  // 기능 : 하위 미확정 입력을 조용히 버리지 않고 전체 구성 작업을 원자 저장한다.
  async function submit(event: FormEvent) {
    event.preventDefault(); if (!canEdit() || composition.blocked() || readingRef.current) return;
    focusOrigin.current = form.current?.closest('dialog')?.contains(document.activeElement) && !(document.activeElement instanceof HTMLAnchorElement) ? document.activeElement : null;
    if (childDirtyRef.current) { setLocalError("Save or cancel the subtask input before saving this task."); return; }
    setLocalError(""); const result = await mutation.run(signal => query.store.saveTask(query.scope, templateId, existing?.id ?? null, revision, currentDraft.current, submission, signal));
    if (result) onSaved({ key: "taskTemplate.taskSaved" });
  }
  // 기능 : 미저장 작업 전체와 진행 요청을 폐기하고 템플릿으로 돌아간다.
  function close() { if (!mutation.entry.isCurrent()) return; onClose(); mutation.entry.lifetime.controller.abort(); }
  // 기능 : 저장되지 않은 새 구성 작업은 폐기하고 기존 항목은 별도 확인을 연다.
  function askDelete() { if (!canEdit() || readingRef.current) return; if (existing) { deleteIntent.current = new AbortController(); setDeleting(true); } else close(); }
  // 기능 : 현재 확인의 취소 신호로 구성 작업 삭제를 중단하고 같은 확인의 성공만 반영한다.
  async function remove() {
    if (!existing || !mutation.entry.isCurrent() || !renderedDelete || deleteIntent.current !== renderedDelete) return;
    const intent = renderedDelete;
    const result = await mutation.run(async signal => {
      try { await query.store.deleteTask(query.scope, templateId, existing.id, revision, AbortSignal.any([signal, intent.signal])); return true; }
      catch (reason) { if (intent.signal.aborted) return false; throw reason; }
    });
    if (result && !intent.signal.aborted && deleteIntent.current === intent) onSaved({ key: "taskTemplate.taskDeleted" });
  }
  // 기능 : 진행 상태 렌더 이전에도 현재 삭제 요청을 취소하고 기존 편집 초안은 보존한다.
  function cancelDelete() { if (!mutation.entry.isCurrent() || !renderedDelete || deleteIntent.current !== renderedDelete) return; renderedDelete.abort(); deleteIntent.current = null; mutation.cancel(); setDeleting(false); }
  return <Dialog className="template-editor-dialog template-dialog" title={t({ key: "taskTemplate.taskEditor" })} onClose={close}>
    <form ref={form} onSubmit={submit} onKeyDown={handleKeyDown} onCompositionStart={composition.start} onCompositionEnd={composition.end} onBlur={composition.clear}>
      <div className="template-editor-fields"><label>{t({ key: "taskTemplate.taskTitle" })}<input name="title" aria-invalid={titleInvalid} aria-describedby={titleInvalid ? errorId : undefined} placeholder={t({ key: "taskTemplate.taskHint" })} maxLength={200} value={draft.title} disabled={locked} onChange={event => change({ title: event.currentTarget.value })} /></label>
        <label>{t({ key: "taskTemplate.taskDescription" })}<textarea aria-invalid={descriptionInvalid} aria-describedby={descriptionInvalid ? errorId : undefined} aria-label={t({ key: "taskTemplate.taskDescription" })} placeholder={t({ key: "taskWork.descriptionHint" })} maxLength={4000} value={draft.description} disabled={locked} onChange={event => change({ description: event.currentTarget.value })} /></label>
        <TemplateFiles files={draft.files} disabled={locked} onChange={files => change({ files })} onReading={handleReading} isCurrent={mutation.entry.isCurrent} isLocked={() => !canEdit()} entryKey={mutation.entry.key} />
        <TemplateSubtasks items={draft.subtasks} disabled={locked} parentErrorId={localError ? errorId : undefined} isCurrent={mutation.entry.isCurrent} isLocked={() => !canEdit()} entryKey={mutation.entry.key} onChange={subtasks => { change({ subtasks }); setLocalError(""); }} onDraftChange={handleChildDraft} />
        {error && <p id={errorId} role="alert" tabIndex={-1}>{locale === "en" ? error : t({ key: localError ? "taskTemplate.childFirst" : titleInvalid ? "taskWork.titleError" : descriptionInvalid ? "projectDetail.descriptionError" : "common.errorMessage" })}</p>}
      </div><footer className="template-editor-footer"><button type="button" className="template-form-cancel" onClick={close}>{t({ key: "common.cancel" })}</button>{existing && <button type="button" className="template-danger" disabled={locked || reading} onClick={askDelete}>{t({ key: "taskTemplate.deleteTask" })}</button>}<button ref={cancelButton} type="button" className="template-cancel-save" style={{ visibility: mutation.pending ? "visible" : "hidden" }} disabled={!mutation.pending} onClick={cancelSave}>{t({ key: "taskTemplate.cancelSave" })}</button><button type="submit" className="task-primary" disabled={locked || reading}>{t({ key: mutation.pending ? "taskTemplate.saving" : "taskTemplate.saveTask" })}</button></footer>
    </form><p className="template-dialog-support">{t({ key: "project.supportHint" })} <Link to="/support">{t({ key: "project.support" })}</Link></p>
    {deleting && <Dialog title={t({ key: "taskTemplate.deleteTitle" })} onClose={cancelDelete}><p>{t({ key: "taskTemplate.deleteConfirm", values: { name: existing?.title ?? "" } })}</p>{mutation.error && <p role="alert">{locale === "en" ? mutation.error : t({ key: "common.errorMessage" })}</p>}<button type="button" onClick={cancelDelete}>{t({ key: "common.cancel" })}</button><button type="button" disabled={mutation.pending} onClick={() => void remove()}>{t({ key: mutation.pending ? "taskTemplate.deleting" : "taskTemplate.deleteConfirmAction" })}</button></Dialog>}
  </Dialog>;
}
