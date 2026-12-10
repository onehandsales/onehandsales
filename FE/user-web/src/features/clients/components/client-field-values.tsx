import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { useLocale } from "@/lib/i18n/use-locale";
import { clientFieldLabel } from "../model/client-display";
import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { Link } from "react-router-dom";
import { useClients } from "../hooks/use-clients";
import { useClientAction } from "../hooks/use-client-action";
import type { ClientData } from "../model/client-types";
import type { ClientField, ClientFieldValue } from "../model/client-edits";
// 기능 : 한 고객·한 정의의 값 초안을 저장값과 분리하고 최신 버전에서만 Done을 반영한다.
function ClientFieldValueRow({ clientId, field, saved }: { clientId: string; field: ClientField; saved?: ClientFieldValue }) {
  const { t, locale } = useLocale();
  const { store, scope } = useClients(); const action = useClientAction(); const composing = useRef(false); const editButton = useRef<HTMLButtonElement>(null);
  const [draft, setDraft] = useState<{ value: string; revision: number; fieldRevision: number } | null>(null);
  const restoreFocus = useRef(false); const row = useRef<HTMLDivElement>(null); const errorId = useId();
  const isCurrent = action.isCurrent;
  // 기능 : 현재 값 편집을 취소하고 저장값 표시로 돌아간다.
  function cancel() { if (!action.isCurrent()) return; action.cancel(); composing.current = false; restoreFocus.current = document.activeElement === document.body || !!row.current?.contains(document.activeElement); setDraft(null); }
  // 기능 : 저장값 표시가 복구된 뒤에만 초점을 옮겨 이탈 후 예약된 초점 이동을 남기지 않는다.
  useLayoutEffect(function restoreEditorFocus() { if (!draft && restoreFocus.current) { restoreFocus.current = false; if (isCurrent() && document.activeElement === document.body) editButton.current?.focus(); } }, [draft, isCurrent]);
  // 기능 : 조합 중 Escape·Enter를 소비하고 일반 Escape만 현재 값 초안을 폐기한다.
  function handleKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (!action.isCurrent()) { event.preventDefault(); return; }
    if ((event.key === "Enter" || event.key === "Escape") && (composing.current || event.nativeEvent.isComposing || event.keyCode === 229)) { event.preventDefault(); event.stopPropagation(); return; }
    if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); cancel(); }
  }
  // 기능 : 이 고객의 이 필드 값만 저장하고 다른 고객·연락처 값은 보존한다.
  function save() { if (!action.isCurrent() || !draft || composing.current) return; void action.run(signal => store.edit(scope, { kind: "field-value", clientId, fieldId: field.id, ...draft }, signal), cancel); }
  return <div ref={row} className="client-field-row" data-field-id={field.id}>{draft ? <form className="client-value-form" onCompositionStart={() => { if (action.isCurrent()) composing.current = true; }} onCompositionEnd={() => { if (action.isCurrent()) composing.current = false; }} onKeyDown={handleKeyDown} onSubmit={event => { event.preventDefault(); save(); }}><Field label={clientFieldLabel(field, locale)} autoFocus aria-describedby={action.error ? errorId : undefined} value={draft.value} maxLength={1000} disabled={action.pending} onChange={event => { if (action.isCurrent()) setDraft(value => value && { ...value, value: event.target.value }); }} /><div><Button variant="quiet" onClick={cancel}>{t({ key: "common.cancel" })}</Button><Button type="submit" pending={action.pending} pendingLabel={{ key: "common.saving" }}>{t({ key: "clientField.done" })}</Button></div></form> : <>{clientFieldLabel(field, locale)}<button ref={editButton} className="client-text-action" aria-label={t({ key: "clientField.editValue", values: { name: clientFieldLabel(field, locale) } })} onClick={() => { if (!action.isCurrent()) return; action.cancel(); composing.current = false; setDraft({ value: saved?.value ?? "", revision: saved?.revision ?? 0, fieldRevision: field.revision }); }}>{t({ key: "clientDetail.edit" })}</button>{saved?.value && <p className="client-field-value">{saved.value}</p>}</>}{action.error && <p id={errorId} role="alert" className="client-error">{t(action.error)}</p>}</div>;
}
// 기능 : 정의 순서로 고객별 값만 조회하고 별도의 회사 주소는 후속 근거 경계를 유지한다.
export function ClientFieldValues({ clientId, data, onUnavailable }: { clientId: string; data: ClientData; onUnavailable: (name: string) => void }) {
  const { t } = useLocale();
  return <section className="client-additional"><div className="client-panel-title"><h2>{t({ key: "clientField.additional" })}</h2><Link className="client-pill" to="/app/clients?tab=settings">{t({ key: "clientField.editFields" })}</Link></div>{data.fields.map(field => <ClientFieldValueRow key={field.id} clientId={clientId} field={field} saved={data.fieldValues.find(value => value.clientId === clientId && value.fieldId === field.id)} />)}<div className="client-field-row client-address">{t({ key: "clientField.address" })}<button className="client-text-action" onClick={() => onUnavailable("Client address")}>{t({ key: "clientField.addAddress" })}</button></div></section>;
}
