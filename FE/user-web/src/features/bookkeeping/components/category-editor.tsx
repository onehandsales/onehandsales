import { Dialog } from "@/components/ui/dialog";
import { useId } from "react";
import type { PreviewScope } from "@/features/preview";
import { categoryPalette } from "../model/bookkeeping-values";
import type { LedgerCategory } from "../model/bookkeeping-types";
import { useCategoryDraft } from "../hooks/use-category-draft";
// 기능 : 원본 이름·팔레트·Save 구조를 표시하고 저장 의도를 초안 hook에 전달한다.
export function CategoryEditor({ scope, onSaved, onClose }: { scope: PreviewScope; onSaved(row: LedgerCategory): void; onClose(): void }) {
  const form = useCategoryDraft(scope, onSaved, onClose); const errorId = useId();
  return <Dialog title="New Category" onClose={form.close} className="ledger-category-dialog">
    <form onSubmit={event => { event.preventDefault(); void form.submit(); }} onCompositionStart={form.compositionStart} onCompositionEnd={form.compositionEnd} onKeyDown={form.keyDown}>
      <fieldset disabled={form.mutation.pending || form.locked}><input ref={form.name} aria-label="Category name" aria-invalid={form.invalid === "name" || undefined} aria-describedby={form.invalid === "name" ? errorId : undefined} placeholder="Design Resources" value={form.draft.name} maxLength={200} onChange={event => form.change({ name: event.target.value })} />
        <div ref={form.palette} className="ledger-palette" role="group" aria-label="Category color" aria-invalid={form.invalid === "color" || undefined} aria-describedby={form.invalid === "color" ? errorId : undefined}>{categoryPalette.map((column, index) => <div key={index}>{column.map(color => <button type="button" key={color} style={{ backgroundColor: color }} aria-label={`Color ${color}`} aria-describedby={form.invalid === "color" ? errorId : undefined} aria-pressed={form.draft.color === color} onClick={() => form.change({ color })}>{form.draft.color === color ? "✓" : ""}</button>)}</div>)}</div>
      </fieldset>
      {form.mutation.error && <p id={errorId} role="alert">{form.mutation.error}</p>}
      <button className="ledger-primary" type="submit" disabled={form.mutation.pending}>{form.mutation.pending ? "Saving…" : form.locked ? "Retry Save Category" : "Save Category"}</button>
    </form>
  </Dialog>;
}
