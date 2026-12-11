import { useLocale } from "@/lib/i18n/use-locale";
import { Button } from "@/components/ui/button";
import { useRef, useState, useEffect } from "react";
import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview";
import { useServiceStore } from "../data/service-context";
import { useServiceMutation } from "../hooks/use-service-mutation";
import { useServiceDraft } from "../hooks/use-service-draft";
import type { Service, ServiceCategory, ServiceCurrency, ServiceUnit } from "../model/service-types";

const issueKeys = {
  name: "service.nameIssue", description: "service.descriptionIssue", currency: "service.currencyIssue",
  unit: "service.unitIssue", categoryId: "service.categoryIssue", price: "service.priceIssue",
} as const;

// 기능 : 서비스 필드와 오류를 초안 hook에 연결하고 명시적 저장·취소만 전달한다.
export function ServiceEditor({ row, categories, scope, onClose, onSaved }: { row: Service | null; categories: ServiceCategory[]; scope: PreviewScope; onClose(): void; onSaved(row: Service): void }) {
  const { t } = useLocale();
  const editor = useServiceDraft(row, categories, scope, onClose, onSaved); const { draft, field, change, mutation } = editor;
  return <Dialog title={t({ key: row ? "service.edit" : "service.new" })} onClose={editor.close} className="service-editor">
    <form ref={editor.form} noValidate onSubmit={editor.submit} onCompositionStart={editor.composition.start}
      onCompositionEnd={editor.composition.end} onKeyDown={editor.keyDown}>
      <fieldset disabled={mutation.pending}>
        <label>{t({ key: "service.name" })}
          <input {...field("name")} aria-label={t({ key: "service.name" })} value={draft.name} maxLength={200} onChange={event => change("name", event.target.value)} />
        </label>
        <label>{t({ key: "service.description" })}
          <textarea {...field("description")} aria-label={t({ key: "service.descriptionName" })} value={draft.description} maxLength={10000}
            onChange={event => change("description", event.target.value)} />
        </label>
        <div className="service-price-fields">
          <label>{t({ key: "service.price" })}<input {...field("price")} aria-label={t({ key: "service.priceName" })} inputMode="decimal"
            value={draft.price} onChange={event => change("price", event.target.value)} /></label>
          <label>{t({ key: "service.currency" })}
            <select {...field("currency")} aria-label={t({ key: "service.currencyName" })} value={draft.currency}
              onChange={event => change("currency", event.target.value as ServiceCurrency)}>
              {["USD", "EUR", "GBP"].map(value => <option key={value}>{value}</option>)}
            </select>
          </label>
          <label>{t({ key: "service.unit" })}
            <select {...field("unit")} aria-label={t({ key: "service.unitName" })} value={draft.unit}
              onChange={event => change("unit", event.target.value as ServiceUnit)}>
              {(["fixed", "hour", "day", "item"] as const).map(unit => <option key={unit} value={unit}>{t({ key: `service.${unit}` })}</option>)}
            </select>
          </label>
        </div>
        <label>{t({ key: "service.category" })}
          <select {...field("categoryId")} aria-label={t({ key: "service.categoryName" })} value={draft.categoryId ?? ""}
            onChange={event => change("categoryId", event.target.value || null)}>
            <option value="">{t({ key: "service.uncategorized" })}</option>
            {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
        </label>
      </fieldset>
      {editor.error && <p id={editor.errorId} tabIndex={-1} role="alert" className="service-error">
        {t({ key: editor.issue ? issueKeys[editor.issue.field] : editor.committed ? "service.savedReadError" : "service.saveError" })}
      </p>}
      <div className="service-dialog-actions">
        <Button variant="secondary" onClick={editor.close}>{t({ key: "common.cancel" })}</Button>
        <Button type="submit" pending={mutation.pending} pendingLabel={{ key: "service.saving" }}>{t({ key: "service.save" })}</Button>
      </div>
    </form>
  </Dialog>;
}
// 기능 : 서비스 삭제 확인은 최초 ID·revision만 제거하고 복사된 문서값은 유지한다.
export function ServiceDelete({ row, scope, onClose, onDeleted }: { row: Service; scope: PreviewScope; onClose(): void; onDeleted(): void }) {
  const { t } = useLocale();
  const { store } = useServiceStore(); const mutation = useServiceMutation(); const [target] = useState(() => ({ ...row, submission: crypto.randomUUID() }));
  const error = useRef<HTMLParagraphElement>(null); const owner = useRef<Element | null>(null);
  // 기능 : 현재 삭제 대기만 취소하고 이전 닫기 이벤트는 거부한다.
  function close() { if (mutation.cancel()) onClose(); }
  // 기능 : 실패 후 같은 삭제 의도로 재시도하고 성공 시에만 목록으로 복귀한다.
  async function remove() { if (!mutation.current() || mutation.locked()) return; owner.current = document.activeElement; const result = await mutation.run(async signal => { await store.remove(scope, target.id, target.revision, target.submission, signal); return true; }); if (result && mutation.current()) onDeleted(); }
  // 기능 : 삭제 실패는 요청 소유 초점만 안내로 복구한다.
  useEffect(function focusFailure() { if (mutation.error && mutation.current() && (document.activeElement === owner.current || document.activeElement === document.body)) error.current?.focus(); }, [mutation.error, mutation]);
  return <Dialog title={t({ key: "service.delete" })} onClose={close}>
    <p>{t({ key: "service.deletePrompt", values: { name: target.name } })}</p>
    {mutation.error && <p ref={error} tabIndex={-1} role="alert">{t({ key: "service.deleteError" })}</p>}
    <div className="service-dialog-actions">
      <Button variant="secondary" onClick={close}>{t({ key: "common.cancel" })}</Button>
      <Button variant="danger" pending={mutation.pending} pendingLabel={{ key: "service.deleting" }} onClick={remove}>{t({ key: "service.delete" })}</Button>
    </div>
  </Dialog>;
}
