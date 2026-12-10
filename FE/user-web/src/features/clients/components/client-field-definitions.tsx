import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { useLocale } from "@/lib/i18n/use-locale";
import { clientFieldLabel } from "../model/client-display";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useEffect,useId,useLayoutEffect,useRef,useState,type KeyboardEvent } from "react";
import { useClientAction } from "../hooks/use-client-action";
import { useClients } from "../hooks/use-clients";
import type { ClientField } from "../model/client-edits";
// 기능 : 필드 정의의 저장 행과 새 편집 행을 분리하고 Done·취소·삭제를 같은 ID에 적용한다.
export function ClientFieldDefinitions({ fields }: { fields: ClientField[] }) {
  const { t, locale } = useLocale();
  const { store, scope } = useClients(); const action = useClientAction(); const add = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null); const composing = useRef(false);
  const section = useRef<HTMLElement>(null); const returnField = useRef<string | null>(null); const restoreFocus = useRef(false); const errorId = useId();
  const [draft, setDraft] = useState<{ id: string; name: string; revision: number; isNew: boolean } | null>(null);
  const deletedFocus = useRef<{ id: string; owned: boolean } | null>(null);
  const [deleting, setDeleting] = useState<ClientField | null>(null);
  const isCurrent = action.isCurrent;
  // 기능 : 새 행을 중복으로 만들지 않고 현재 입력으로 포커스를 이동한다.
  function start(field?: ClientField) { if (!action.isCurrent()) return; if (draft) { input.current?.focus(); return; } action.cancel(); composing.current = false; returnField.current = field?.id ?? null; setDraft({ id: field?.id ?? `${scope.workspaceId}:client-field-${crypto.randomUUID()}`, name: field ? clientFieldLabel(field, locale) : "", revision: field?.revision ?? 0, isNew: !field }); }
  // 기능 : 저장하지 않은 행과 지연 요청·조합 상태를 함께 폐기한다.
  function cancel() { if (!action.isCurrent()) return; action.cancel(); composing.current = false; restoreFocus.current = document.activeElement === document.body || !!section.current?.querySelector("form")?.contains(document.activeElement); setDraft(null); }
  // 기능 : 입력 행이 표시 행으로 돌아온 뒤 원래 편집 버튼 또는 추가 버튼에 초점을 돌린다.
  useLayoutEffect(function restoreEditorFocus() {
    if (draft || !restoreFocus.current) return;
    restoreFocus.current = false;
    const row = Array.from(section.current?.querySelectorAll<HTMLElement>("[data-field-id]") ?? []).find(value => value.dataset.fieldId === returnField.current);
    if (isCurrent() && document.activeElement === document.body) (row?.querySelector<HTMLButtonElement>("button") ?? add.current)?.focus();
  }, [draft, isCurrent]);
  // 기능 : 삭제된 호출 행이 실제 조회에서 사라진 뒤 유실된 초점만 필드 추가로 복구한다.
  useEffect(function restoreDeletedFieldFocus() {
    const deleted = deletedFocus.current;
    if (!deleted || deleting || fields.some(field => field.id === deleted.id)) return;
    deletedFocus.current = null;
    if (deleted.owned && isCurrent() && document.activeElement === document.body && !document.querySelector("dialog[open]")) add.current?.focus({ preventScroll: true });
  }, [deleting, fields, isCurrent]);
  // 기능 : 한글 조합 중 확정·취소 키를 막고 일반 Escape만 편집 취소로 처리한다.
  function handleKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (!action.isCurrent()) { event.preventDefault(); return; }
    if ((event.key === "Enter" || event.key === "Escape") && (composing.current || event.nativeEvent.isComposing || event.keyCode === 229)) { event.preventDefault(); event.stopPropagation(); return; }
    if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); cancel(); }
  }
  // 기능 : 필드 이름만 저장하고 연락처 이메일이나 고객별 값은 변경하지 않는다.
  function save() { if (!action.isCurrent() || !draft || composing.current) return; if (!draft.name.trim() || fields.some(field => field.id !== draft.id && field.name.toLocaleLowerCase() === draft.name.trim().toLocaleLowerCase())) input.current?.focus(); void action.run(signal => store.edit(scope, { kind: draft.isNew ? "add-field" : "rename-field", id: draft.id, name: draft.name, revision: draft.revision }, signal), cancel); }
  // 기능 : 확인한 정의와 연결 값만 제거하고 실패하면 확인 화면을 유지한다.
  function remove() { if (!action.isCurrent() || !deleting) return; void action.run(signal => store.edit(scope, { kind: "delete-field", id: deleting.id, revision: deleting.revision }, signal), () => { action.cancel(); const ownsFocus = document.activeElement === document.body || !!document.activeElement?.closest("dialog"); deletedFocus.current = { id: deleting.id, owned: ownsFocus }; setDeleting(null); }); }
  // 기능 : 현재 방문의 삭제 확인만 닫고 이전 모달의 취소는 새 요청에 전달하지 않는다.
  function closeDelete() { if (!action.isCurrent()) return; action.cancel(); setDeleting(null); }
  const rows = draft?.isNew ? [draft, ...fields] : fields;
  return <section ref={section} className="client-fields-section" aria-label={t({ key: "clientField.definitions" })}>
    <div className="client-panel-title"><h2>{t({ key: "clientField.title" })}</h2><Button ref={add} className="client-primary" onClick={() => start()}>{t({ key: "clientField.add" })}</Button></div>
    <div className="client-definition-table"><header><span>{t({ key: "clientField.name" })}</span><span>{t({ key: "clientField.count", values: { count: fields.length + (draft?.isNew ? 1 : 0) } })}<span className="sr-only">; {t({ key: "clientField.saved", values: { count: fields.length } })}{draft?.isNew ? `, ${t({ key: "clientField.unsaved" })}` : ""}</span></span></header>
      {rows.map(field => draft?.id === field.id ? <div key={field.id} className="client-definition-edit"><form onCompositionStart={() => { if (action.isCurrent()) composing.current = true; }} onCompositionEnd={() => { if (action.isCurrent()) composing.current = false; }} onKeyDown={handleKeyDown} onSubmit={event => { event.preventDefault(); save(); }}><Field ref={input} autoFocus label={{ key: "clientField.name" }} labelHidden aria-invalid={action.error?.key === "clientEdit.fieldName" || action.error?.key === "clientEdit.duplicateField" || undefined} aria-describedby={action.error ? errorId : undefined} maxLength={100} value={draft.name} onChange={event => { if (action.isCurrent()) setDraft(value => value && { ...value, name: event.target.value }); }} disabled={action.pending} /><div><Button variant="quiet" onClick={cancel}>{t({ key: "common.cancel" })}</Button><Button type="submit" pending={action.pending} pendingLabel={{ key: "common.saving" }}>{t({ key: "clientField.done" })}</Button></div></form></div> : <div key={field.id} data-field-id={field.id}><span className="client-field-name">{clientFieldLabel(field, locale)}</span><button aria-label={t({ key: "clientField.edit", values: { name: clientFieldLabel(field, locale) } })} disabled={!!draft || action.pending} onClick={() => start(field)}>{t({ key: "clientDetail.edit" })}</button><button className="client-delete" aria-label={t({ key: "clientField.delete", values: { name: clientFieldLabel(field, locale) } })} disabled={!!draft || action.pending} onClick={() => { if (action.isCurrent()) { action.cancel(); setDeleting(field); } }}>{t({ key: "clientField.deleteButton" })}</button></div>)}
    </div>{action.error && !deleting && <p id={errorId} role="alert" className="client-error">{t(action.error)}</p>}
    {deleting && <ConfirmDialog title={{ key: "clientField.deleteTitle" }} description={{ key: "clientField.deleteDescription", values: { name: clientFieldLabel(deleting, locale) } }} confirmLabel={{ key: "clientField.deleteAction" }} danger pending={action.pending} cancelWhilePending onClose={closeDelete} onConfirm={remove}>{action.error && <p role="alert" className="client-error">{t(action.error)}</p>}</ConfirmDialog>}
  </section>;
}
