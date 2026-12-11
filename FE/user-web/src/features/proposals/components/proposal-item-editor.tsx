import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { useLocale } from "@/lib/i18n/use-locale";
import { useProposalComposition } from "../hooks/use-proposal-composition";
import { useProposalMutation } from "../hooks/use-proposal-mutation";
import { useProposals } from "../hooks/use-proposals";
import type { Proposal, ProposalItemDraft, ProposalPackage } from "../model/proposal-types";
import { proposalItemIssue } from "../model/proposal-values";

// 기능 : 프로젝트 제안서의 한 항목을 독립 초안으로 편집하고 현재 방문에서만 저장한다.
export function ProposalItemEditor({ proposal, item, onClose }: { proposal: Proposal; item: ProposalPackage; onClose(row?: Proposal): void }) {
  const { t } = useLocale();
  const query = useProposals();
  const mutation = useProposalMutation();
  const composition = useProposalComposition(mutation.entry.key, mutation.current);
  const [draft, setDraft] = useState<ProposalItemDraft>({ title: item.title, description: item.description ?? "", price: (item.amountMinor / 100).toFixed(2) });
  const [issue, setIssue] = useState<ReturnType<typeof proposalItemIssue>>(null);
  const form = useRef<HTMLFormElement>(null);
  const latest = useRef(draft);
  const submission = useRef<string | null>(null);
  const current = query.data?.proposals.find(row => row.id === proposal.id);
  const conflict = query.isSuccess && !query.isFetching && !query.isPlaceholderData && current?.revision !== proposal.revision;
  const canSave = query.isCurrent() && !query.isError && !conflict;

  // 기능 : 실제 편집만 저장 식별자를 갱신하고 재시도 중에는 같은 초안을 유지한다.
  function change(field: keyof ProposalItemDraft, value: string) {
    if (!mutation.current() || mutation.locked()) return;
    latest.current = { ...latest.current, [field]: value };
    submission.current = null;
    setDraft(latest.current);
    setIssue(null);
  }

  // 기능 : 취소하면 같은 방문의 저장 요청을 중단하고 원래 편집 화면으로 복귀한다.
  function close() { if (mutation.close()) onClose(); }

  // 기능 : 오류 필드의 초점을 복구하고 허용된 현재 문서 차수에서만 저장을 실행한다.
  async function save() {
    if (!canSave || !query.isCurrent() || !mutation.current() || mutation.locked() || composition.blocked()) return;
    const snapshot = { ...latest.current };
    const error = proposalItemIssue(snapshot);
    setIssue(error);
    if (error) {
      const field = form.current?.elements.namedItem(error.field);
      if (field instanceof HTMLElement) field.focus();
      return;
    }
    const id = submission.current ??= crypto.randomUUID();
    const row = await mutation.run(signal => query.store.saveItem(query.scope, proposal.id, proposal.revision, item.id, snapshot, id, signal));
    if (row && mutation.close()) onClose(row);
  }

  const fields = [["title", "proposal.itemName"], ["description", "proposal.itemDescription"], ["price", "proposal.itemPrice"]] as const;
  return <Dialog className="proposal-item-editor" title={t({ key: "proposal.editItem", values: { name: item.title } })} onClose={close}>
    <form ref={form} noValidate onSubmit={event => { event.preventDefault(); void save(); }}
      onCompositionStart={composition.start} onCompositionEnd={composition.end}
      onKeyDown={event => { if (event.key === "Enter" && (event.nativeEvent.isComposing || event.keyCode === 229)) { event.preventDefault(); composition.confirm(); } }}>
      <fieldset disabled={mutation.pending}>
        {fields.map(([field, key]) => {
          const props = {
            name: field, value: draft[field], "aria-invalid": issue?.field === field || undefined,
            "aria-describedby": issue?.field === field ? "proposal-item-error" : undefined,
          };
          return <label key={field}>{t({ key })}
            {field === "description" ? <textarea {...props} maxLength={10000} onChange={event => change(field, event.target.value)} /> :
              <input {...props} maxLength={field === "title" ? 200 : 12} inputMode={field === "price" ? "decimal" : undefined}
                onChange={event => change(field, event.target.value)} />}
          </label>;
        })}
      </fieldset>
      <div ref={query.status} tabIndex={-1}>
        {query.isError && <div role="alert"><p>{t({ key: "proposal.readError" })}</p>
          <Button variant="secondary" onClick={() => void query.retry()}>{t({ key: "proposal.retry" })}</Button></div>}
        {query.isFetching && !query.isError && !mutation.pending && <p role="status">{t({ key: "proposal.loading" })}</p>}
      </div>
      {conflict && <p className="proposal-error" role="alert">{t({ key: "proposal.editConflict" })}</p>}
      {(issue || mutation.error && !conflict) && <p id="proposal-item-error" className="proposal-error" role="alert">
        {t({ key: issue?.key ?? "proposal.failed" })}
      </p>}
      <div className="service-dialog-actions">
        <Button variant="secondary" onClick={close}>{t({ key: "common.cancel" })}</Button>
        <Button type="submit" disabled={!canSave} pending={mutation.pending} pendingLabel={{ key: "common.saving" }}>{t({ key: "proposal.itemSave" })}</Button>
      </div>
    </form>
  </Dialog>;
}
