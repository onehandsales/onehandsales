import { useRef, useState, useEffect } from "react";
import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview";
import { useServiceStore } from "../data/service-context";
import { useServiceMutation } from "../hooks/use-service-mutation";
import { useServiceDraft } from "../hooks/use-service-draft";
import type { Service, ServiceCategory, ServiceCurrency, ServiceUnit } from "../model/service-types";

// 기능 : 서비스 필드와 오류를 초안 hook에 연결하고 명시적 저장·취소만 전달한다.
export function ServiceEditor({ row, categories, scope, onClose, onSaved }: { row: Service | null; categories: ServiceCategory[]; scope: PreviewScope; onClose(): void; onSaved(row: Service): void }) {
  const editor = useServiceDraft(row, categories, scope, onClose, onSaved); const { draft, field, change, mutation } = editor;
  return <Dialog title={row ? "Edit Service" : "New Service"} onClose={editor.close} className="service-editor">
    <form ref={editor.form} noValidate onSubmit={editor.submit} onCompositionStart={editor.composition.start} onCompositionEnd={editor.composition.end} onKeyDown={editor.keyDown}>
      <fieldset disabled={mutation.pending}><label>Service Name<input {...field('name')} aria-label="Service Name" value={draft.name} maxLength={200} onChange={event => change('name', event.target.value)} /></label>
        <label>Description<textarea {...field('description')} aria-label="Service Description" value={draft.description} maxLength={10000} onChange={event => change('description', event.target.value)} /></label>
        <div className="service-price-fields"><label>Price<input {...field('price')} aria-label="Service Price" inputMode="decimal" value={draft.price} onChange={event => change('price', event.target.value)} /></label>
          <label>Currency<select {...field('currency')} aria-label="Service Currency" value={draft.currency} onChange={event => change('currency', event.target.value as ServiceCurrency)}>{["USD","EUR","GBP"].map(value => <option key={value}>{value}</option>)}</select></label>
          <label>Unit<select {...field('unit')} aria-label="Service Unit" value={draft.unit} onChange={event => change('unit', event.target.value as ServiceUnit)}><option value="fixed">Fixed</option><option value="hour">Hour</option><option value="day">Day</option><option value="item">Item</option></select></label></div>
        <label>Category<select {...field('categoryId')} aria-label="Service Category" value={draft.categoryId ?? ""} onChange={event => change('categoryId', event.target.value || null)}><option value="">Uncategorized</option>{categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
      </fieldset>
      {editor.error && <p id={editor.errorId} tabIndex={-1} role="alert" className="service-error">{editor.error}</p>}
      <div className="service-dialog-actions"><button type="button" onClick={editor.close}>Cancel</button><button className="service-primary" type="submit" disabled={mutation.pending}>{mutation.pending ? "Saving…" : "Save Service"}</button></div>
    </form>
  </Dialog>;
}
// 기능 : 서비스 삭제 확인은 최초 ID·revision만 제거하고 복사된 문서값은 유지한다.
export function ServiceDelete({ row, scope, onClose, onDeleted }: { row: Service; scope: PreviewScope; onClose(): void; onDeleted(): void }) {
  const { store } = useServiceStore(); const mutation = useServiceMutation(); const [target] = useState(() => ({ ...row, submission: crypto.randomUUID() }));
  const error = useRef<HTMLParagraphElement>(null); const owner = useRef<Element | null>(null);
  // 기능 : 현재 삭제 대기만 취소하고 이전 닫기 이벤트는 거부한다.
  function close() { if (mutation.cancel()) onClose(); }
  // 기능 : 실패 후 같은 삭제 의도로 재시도하고 성공 시에만 목록으로 복귀한다.
  async function remove() { if (!mutation.current() || mutation.locked()) return; owner.current = document.activeElement; const result = await mutation.run(async signal => { await store.remove(scope, target.id, target.revision, target.submission, signal); return true; }); if (result && mutation.current()) onDeleted(); }
  // 기능 : 삭제 실패는 요청 소유 초점만 안내로 복구한다.
  useEffect(function focusFailure() { if (mutation.error && mutation.current() && (document.activeElement === owner.current || document.activeElement === document.body)) error.current?.focus(); }, [mutation.error, mutation]);
  return <Dialog title="Delete Service" onClose={close}><p>Delete “{target.name}” from your library? Existing document copies keep their values.</p>{mutation.error && <p ref={error} tabIndex={-1} role="alert">{mutation.error}</p>}<div className="service-dialog-actions"><button onClick={close}>Cancel</button><button disabled={mutation.pending} className="service-danger" onClick={remove}>{mutation.pending ? "Deleting…" : "Delete Service"}</button></div></Dialog>;
}
