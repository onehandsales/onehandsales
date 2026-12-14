import { useLocale } from "@/lib/i18n/use-locale";
import { useEffect, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import { Link } from "react-router-dom";
import { Dialog } from "@/components/ui/dialog";
import { useTemplates } from "../hooks/use-templates";
import { useTemplateMutation } from "../hooks/use-template-mutation";
import type { TaskTemplate } from "../model/template-types";
import { useTemplateComposition } from "../hooks/use-template-composition";

// 기능 : 템플릿 컨테이너 이름의 생성·수정·취소를 구성 작업 저장과 분리한다.
export function TemplateNameDialog({ existing, onSaved, onClose }: { existing?: TaskTemplate; onSaved: (template: TaskTemplate) => void; onClose: () => void }) {
  const { t, locale } = useLocale();
  const query = useTemplates(); const mutation = useTemplateMutation(); const [name, setName] = useState(existing?.name ?? "");
  const [submission] = useState(() => crypto.randomUUID()); const [revision] = useState(existing?.revision ?? 0);
  const composition = useTemplateComposition(mutation.entry.key, mutation.entry.isCurrent);
  const draft = useRef(name); const root = useRef<HTMLFormElement>(null); const [focusRequest, setFocusRequest] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const focusOrigin = useRef<Element | null>(null); const cancelButton = useRef<HTMLButtonElement>(null);
  // 기능 : 제출·취소 제어에 남은 초점만 오류 입력으로 돌리고 다른 링크로 옮긴 초점은 보존한다.
  useEffect(function focusError() { if ((mutation.error || focusRequest) && !mutation.pending && mutation.entry.isCurrent() && (document.activeElement === document.body || document.activeElement === focusOrigin.current)) input.current?.focus(); setFocusRequest(false); }, [mutation.error, mutation.pending, focusRequest, mutation.entry]);
  // 기능 : 저장 직전 입력도 동기 초안에 반영하고 닫힌 방문과 진행 중 편집을 거부한다.
  function change(value: string) { if (!mutation.entry.isCurrent() || mutation.isPending()) return; draft.current = value; setName(value); }
  // 기능 : 한글 조합 확정 키로 템플릿 생성이나 모달 닫기를 실행하지 않는다.
  function handleKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if ((composition.blocked() || event.nativeEvent.isComposing || event.keyCode === 229) && ["Enter", "Escape"].includes(event.key)) { event.preventDefault(); event.stopPropagation(); }
  }
  // 기능 : 진행 저장만 취소하고 보존된 이름 입력으로 초점을 돌린다.
  function cancelSave() { if (mutation.cancel()) { focusOrigin.current = document.activeElement === cancelButton.current || document.activeElement === focusOrigin.current ? document.activeElement : null; setFocusRequest(true); } }
  // 기능 : 제출 순간의 이름과 대상 revision을 고정하고 성공한 ID로만 이동한다.
  async function submit(event: FormEvent) {
    event.preventDefault(); if (!mutation.entry.isCurrent() || composition.blocked() || mutation.isPending()) return;
    const snapshot = draft.current; focusOrigin.current = root.current?.closest('dialog')?.contains(document.activeElement) && !(document.activeElement instanceof HTMLAnchorElement) ? document.activeElement : null;
    const result = await mutation.run(signal => existing ? query.store.rename(query.scope, existing.id, revision, snapshot, signal) : query.store.create(query.scope, snapshot, submission, signal));
    if (result) onSaved(result);
  }
  // 기능 : 진행 중 저장을 취소하고 미저장 이름만 폐기한다.
  function close() { if (!mutation.entry.isCurrent()) return; onClose(); mutation.entry.lifetime.controller.abort(); }
  return <Dialog className="template-name-dialog template-dialog" title={t({ key: existing ? "taskTemplate.editTitle" : "taskTemplate.newTitle" })} onClose={close}>
    <form ref={root} onSubmit={submit} onKeyDown={handleKeyDown} onCompositionStart={composition.start} onCompositionEnd={composition.end} onBlur={composition.clear}><label>{t({ key: "taskTemplate.name" })}<input ref={input} autoComplete="off" placeholder={t({ key: "taskTemplate.nameHint" })} maxLength={120} value={name} disabled={mutation.pending || !query.editable} onChange={event => change(event.currentTarget.value)} aria-invalid={!!mutation.error} aria-describedby={mutation.error ? "template-name-error" : undefined} /></label>
      {mutation.error && <p id="template-name-error" role="alert">{locale === "en" ? mutation.error : t({ key: name.trim() ? "common.errorMessage" : "taskTemplate.nameError" })}</p>}
      <button type="submit" className="task-primary" disabled={mutation.pending || !query.editable}>{t({ key: mutation.pending ? "taskTemplate.saving" : existing ? "taskTemplate.saveName" : "taskTemplate.createName" })}</button>
      <button ref={cancelButton} className="template-form-cancel" type="button" onClick={mutation.pending ? cancelSave : close}>{t({ key: mutation.pending ? "taskTemplate.cancelSave" : "common.cancel" })}</button>
    </form><p className="template-dialog-support">{t({ key: "project.supportHint" })} <Link to="/support">{t({ key: "project.support" })}</Link></p>
  </Dialog>;
}
