import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview";
import { categoryPalette } from "../model/bookkeeping-values";
import type { LedgerCategory } from "../model/bookkeeping-types";
import { useCategoryDraft } from "../hooks/use-category-draft";
// 기능 : 원본 이름·팔레트·Save 구조를 표시하고 저장 의도를 초안 hook에 전달한다.
export function CategoryEditor({ scope, onSaved, onClose }: { scope: PreviewScope; onSaved(row: LedgerCategory): void; onClose(): void }) {
  const form = useCategoryDraft(scope, onSaved, onClose);
  return <Dialog title="New Category" onClose={form.close} className="ledger-category-dialog">
    <form onSubmit={event => { event.preventDefault(); void form.submit(); }} onCompositionStart={() => { form.composing.current = true; }} onCompositionEnd={() => { form.composing.current = false; }} onKeyDown={event => { if (event.key === "Enter" && (form.composing.current || event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault(); }}>
      <fieldset disabled={form.mutation.pending || form.locked}><input aria-label="Category name" placeholder="Design Resources" value={form.draft.name} maxLength={200} onChange={event => form.change({ name: event.target.value })} />
        <div className="ledger-palette" role="group" aria-label="Category color">{categoryPalette.map((column, index) => <div key={index}>{column.map(color => <button type="button" key={color} style={{ backgroundColor: color }} aria-label={`Color ${color}`} aria-pressed={form.draft.color === color} onClick={() => form.change({ color })}>{form.draft.color === color ? "✓" : ""}</button>)}</div>)}</div>
      </fieldset>
      {form.mutation.error && <p role="alert">{form.mutation.error}</p>}
      <button className="ledger-primary" type="submit" disabled={form.mutation.pending}>{form.mutation.pending ? "Saving…" : form.locked ? "Retry Save Category" : "Save Category"}</button>
    </form>
  </Dialog>;
}
