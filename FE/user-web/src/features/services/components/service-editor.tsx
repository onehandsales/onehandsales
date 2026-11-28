import { useRef, useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview";
import { useServiceStore } from "../data/service-context";
import { useServiceMutation } from "../hooks/use-service-mutation";
import type { Service, ServiceCategory, ServiceCurrency, ServiceUnit } from "../model/service-types";
import { serviceDraft } from "../model/service-values";

// 기능 : 서비스 초안을 명시적 Save에서만 저장하고 취소·IME·실패를 보존한다.
export function ServiceEditor({ row, categories, scope, onClose, onSaved }: { row: Service | null; categories: ServiceCategory[]; scope: PreviewScope; onClose(): void; onSaved(row: Service): void }) {
  const { store } = useServiceStore(); const mutation = useServiceMutation(); const [draft, setDraft] = useState(() => serviceDraft(row ?? undefined)); const [submission] = useState(() => crypto.randomUUID()); const composing = useRef(false);
  // 기능 : 저장 중 닫기도 실제 저장 취소로 연결한다.
  function close() { mutation.cancel(); onClose(); }
  // 기능 : 검증한 초안의 저장 결과를 같은 ID로 재조회한 뒤 부모에게 전달한다.
  async function submit() { const result = await mutation.run(async signal => { const saved = await store.save(scope, row?.id ?? null, row?.revision ?? 0, draft, submission, signal); const found = store.current(scope, saved.id); if (!found) throw new Error("Saved service could not be found. Please retry."); return found; }); if (result) onSaved(result); }
  return <Dialog title={row ? "Edit Service" : "New Service"} onClose={close} className="service-editor">
    <form onSubmit={event => { event.preventDefault(); if (!composing.current) void submit(); }} onCompositionStart={() => { composing.current = true; }} onCompositionEnd={() => { composing.current = false; }} onKeyDown={event => { if (event.key === "Enter" && (event.nativeEvent.isComposing || composing.current || event.keyCode === 229)) event.preventDefault(); }}>
      <fieldset disabled={mutation.pending}><label>Service Name<input aria-label="Service Name" value={draft.name} maxLength={200} onChange={event => setDraft({ ...draft, name: event.target.value })} /></label>
        <label>Description<textarea aria-label="Service Description" value={draft.description} maxLength={10000} onChange={event => setDraft({ ...draft, description: event.target.value })} /></label>
        <div className="service-price-fields"><label>Price<input aria-label="Service Price" inputMode="decimal" value={draft.price} onChange={event => setDraft({ ...draft, price: event.target.value })} /></label>
          <label>Currency<select aria-label="Service Currency" value={draft.currency} onChange={event => setDraft({ ...draft, currency: event.target.value as ServiceCurrency })}>{["USD","EUR","GBP"].map(value => <option key={value}>{value}</option>)}</select></label>
          <label>Unit<select aria-label="Service Unit" value={draft.unit} onChange={event => setDraft({ ...draft, unit: event.target.value as ServiceUnit })}><option value="fixed">Fixed</option><option value="hour">Hour</option><option value="day">Day</option><option value="item">Item</option></select></label></div>
        <label>Category<select aria-label="Service Category" value={draft.categoryId ?? ""} onChange={event => setDraft({ ...draft, categoryId: event.target.value || null })}><option value="">Uncategorized</option>{categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
      </fieldset>
      {mutation.error && <p role="alert" className="service-error">{mutation.error}</p>}
      <div className="service-dialog-actions"><button type="button" onClick={close}>Cancel</button><button className="service-primary" type="submit" disabled={mutation.pending}>{mutation.pending ? "Saving…" : "Save Service"}</button></div>
    </form>
  </Dialog>;
}
// 기능 : 서비스 삭제 확인은 해당 ID·revision만 제거하고 복사된 문서값은 유지한다.
export function ServiceDelete({ row, scope, onClose, onDeleted }: { row: Service; scope: PreviewScope; onClose(): void; onDeleted(): void }) {
  const { store } = useServiceStore(); const mutation = useServiceMutation(); const [submission] = useState(() => crypto.randomUUID());
  // 기능 : 삭제 대기 중 취소를 즉시 반영한다.
  function close() { mutation.cancel(); onClose(); }
  // 기능 : 실패 후 같은 삭제 의도로 재시도하고 성공 시에만 목록으로 복귀한다.
  async function remove() { const result = await mutation.run(async signal => { await store.remove(scope, row.id, row.revision, submission, signal); return true; }); if (result) onDeleted(); }
  return <Dialog title="Delete Service" onClose={close}><p>Delete “{row.name}” from your library? Existing document copies keep their values.</p>{mutation.error && <p role="alert">{mutation.error}</p>}<div className="service-dialog-actions"><button onClick={close}>Cancel</button><button disabled={mutation.pending} className="service-danger" onClick={() => void remove()}>{mutation.pending ? "Deleting…" : "Delete Service"}</button></div></Dialog>;
}
