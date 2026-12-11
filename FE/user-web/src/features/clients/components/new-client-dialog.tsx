import { Popover } from "@/components/ui/popover";
import { useLocale } from "@/lib/i18n/use-locale";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Form } from "@/components/ui/form";
import { useId, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode, type SyntheticEvent } from "react";
import { useClientEntry } from "../hooks/use-client-entry";
import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview";
import type { ClientCompany, ClientStore, ClientTag } from "../model/client-types";
import { useClientCreation } from "../hooks/use-client-creation";
import { clientFailureMessage, clientTagLabel } from "../model/client-display";
import { clientDraftIssue } from "../model/client-types";
type ClientDialogProps = { store: ClientStore; scope: PreviewScope; tags: ClientTag[]; onClose: () => void; onCreated: (value: ClientCompany) => void; preparation?: ReactNode };
// 기능 : 고객 생성 초안을 방문·범위별로 격리하고 준비 상태와 편집 모달의 수명은 유지한다.
export function NewClientDialog(props: ClientDialogProps) {
  const entry = useClientEntry();
  return <ClientDialogForm key={entry.key} {...props} entry={entry} />;
}
// 기능 : 공통 입력·버튼을 기존 고객 validator와 태그 선택·방문별 취소/제출에 연결한다.
function ClientDialogForm({ store, scope, tags, onClose, onCreated, preparation, entry }: ClientDialogProps & { entry: ReturnType<typeof useClientEntry> }) {
  const { t, locale } = useLocale();
  const form = useClientCreation(store, scope, onCreated, entry); const composing = useRef(false); const [tagOpen, setTagOpen] = useState(false);
  const tagTrigger = useRef<HTMLButtonElement>(null); const errorId = useId(); const tagsId = useId();
  const invalid = form.failure?.kind === "validation" ? form.failure.issue.field : undefined;
  const error = form.failure ? t(form.failure.kind === "validation" ? { key: `clients.${form.failure.issue.code}` } : clientFailureMessage(form.failure.reason, "create")) : null;
  const errorNode = error ? <p id={errorId} role="alert" className="client-error">{error}</p> : null;
  // 기능 : 태그 선택만 닫고 모달의 입력과 진입 초점을 보존한다.
  function closeTags() { if (!form.isActive()) return; setTagOpen(false); tagTrigger.current?.focus(); }
  // 기능 : 바깥 포인터/초점 이동은 현재 선택한 대상의 초점을 유지하며 태그 팝오버만 닫는다.
  function hideTags() { if (form.isActive()) setTagOpen(false); }
  // 기능 : 이전 방문의 제어 이벤트가 새 폼과 모달에 영향을 주지 않게 차단한다.
  function guard(event: SyntheticEvent) { if (!form.isActive()) { event.preventDefault(); event.stopPropagation(); } }
  // 기능 : 명시적 닫기에서 저장을 먼저 취소하고 현재 호출자에게만 복귀한다.
  function close() { if (!form.isActive()) return; form.cancel(); onClose(); }
  // 기능 : 조합 확정 키를 차단하고 태그 선택의 Escape를 모달 취소와 분리한다.
  function handleKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if ((event.key === "Enter" || event.key === "Escape") && (composing.current || event.nativeEvent.isComposing || event.keyCode === 229)) { event.preventDefault(); event.stopPropagation(); return; }
    if (event.key === "Escape" && tagOpen) { event.preventDefault(); event.stopPropagation(); closeTags(); }
  }
  // 기능 : 같은 검증 결과로 오류 입력에 초점을 주고 조합·중복 제출은 저장하지 않는다.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!form.isActive() || preparation || composing.current || form.pending) return;
    const issue = clientDraftIssue(form.draft);
    if (issue) event.currentTarget.querySelector<HTMLInputElement>(`input[name="${issue.field}"]`)?.focus();
    void form.submit();
  }
  return <Dialog className="client-dialog client-create-sheet" title={t({ key: "clients.new" })} description={t({ key: "clients.noNotification" })} onClose={close} footer={!preparation && <><Button variant="secondary" onClick={close}>{t({ key: "common.cancel" })}</Button><Button type="submit" form="new-client-form" pending={form.pending} pendingLabel={{ key: "common.saving" }}>{t({ key: "clients.add" })}</Button></>}>
    {preparation || <Form id="new-client-form" noValidate pending={form.pending} onClickCapture={guard} onChangeCapture={guard} onKeyDownCapture={guard} data-has-input={!!(form.draft.companyName || form.draft.contactName || form.draft.email)} onSubmit={handleSubmit} onCompositionStart={() => { if (form.isActive()) composing.current = true; }} onCompositionEnd={() => { if (form.isActive()) composing.current = false; }} onKeyDown={handleKeyDown}>
      <fieldset className="client-create-group"><legend>{t({ key: "workspace.contactInfo" })}</legend>
      <Field label={{ key: "clients.contactName" }} name="contactName" aria-invalid={invalid === "contactName" || undefined} aria-describedby={invalid === "contactName" ? errorId : undefined} placeholder={t({ key: "clients.namePlaceholder" })} required maxLength={200} value={form.draft.contactName} disabled={form.pending} onChange={event => { const contactName = event.currentTarget.value; form.setDraft(current => ({ ...current, contactName })); }} />
      {invalid === "contactName" && errorNode}
      <Field label={{ key: "clients.email" }} name="email" aria-invalid={invalid === "email" || undefined} aria-describedby={invalid === "email" ? errorId : undefined} type="email" placeholder="jane@smith.com" required maxLength={254} value={form.draft.email} disabled={form.pending} onChange={event => { const email = event.currentTarget.value; form.setDraft(current => ({ ...current, email })); }} />
      {invalid === "email" && errorNode}
      </fieldset>
      <fieldset className="client-create-group"><legend>{t({ key: "workspace.companyInfo" })}<span className="client-optional">{t({ key: "workspace.optional" })}</span></legend>
      <Field label={{ key: "clients.companyName" }} name="companyName" aria-invalid={invalid === "companyName" || undefined} aria-describedby={invalid === "companyName" ? errorId : undefined} placeholder={t({ key: "clients.companyPlaceholder" })} maxLength={200} value={form.draft.companyName} disabled={form.pending} onChange={event => { const companyName = event.currentTarget.value; form.setDraft(current => ({ ...current, companyName })); }} />
      {invalid === "companyName" && errorNode}
      <fieldset disabled={form.pending}><legend>{t({ key: "clients.tags" })}</legend><div className="client-tag-selection">{tags.filter(tag => form.draft.tagIds.includes(tag.id)).map(tag => <span className="client-tag" key={tag.id}>{clientTagLabel(tag, locale)}</span>)}<button ref={tagTrigger} type="button" className="client-text-action" aria-controls={tagOpen ? tagsId : undefined} aria-expanded={tagOpen} onClick={() => setTagOpen(value => !value)}>{t({ key: form.draft.tagIds.length ? "clients.editTags" : "clients.addTag" })}</button></div>
      {tagOpen && <Popover id={tagsId} className="client-tag-popover" label={t({ key: "clients.tags" })} anchorRef={tagTrigger} onClose={hideTags} initialFocus="first">{!tags.length && <p>{t({ key: "clients.noTags" })}</p>}{tags.map(tag => <label key={tag.id}><input type="checkbox" checked={form.draft.tagIds.includes(tag.id)} onChange={event => { const checked = event.currentTarget.checked; form.setDraft(current => ({ ...current, tagIds: checked ? [...current.tagIds, tag.id] : current.tagIds.filter(id => id !== tag.id) })); }} />{clientTagLabel(tag, locale)}</label>)}<Button variant="quiet" onClick={closeTags}>{t({ key: "common.confirm" })}</Button></Popover>}</fieldset>
      </fieldset>
      {!invalid && errorNode}
    </Form>}
  </Dialog>;
}
