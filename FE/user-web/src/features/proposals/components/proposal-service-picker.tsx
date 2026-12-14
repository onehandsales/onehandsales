import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { useLocale } from "@/lib/i18n/use-locale";
import { servicePrice, useServices } from "@/features/services";
import type { Proposal } from "../model/proposal-types";
import { useProposals } from "../hooks/use-proposals";
import { useProposalMutation } from "../hooks/use-proposal-mutation";

// 기능 : 제안서 통화에 맞는 현재 서비스와 저장 의도를 선택해 독립 스냅샷으로 추가한다.
export function ProposalServicePicker({ proposal, onClose }: { proposal: Proposal; onClose(row?: Proposal): void }) {
  const { t, locale } = useLocale();
  const services = useServices();
  const query = useProposals();
  const mutation = useProposalMutation();
  const [search, setSearch] = useState("");
  const [selection, setSelection] = useState<{ id: string; revision: number; submission: string } | null>(null);
  const attempt = useRef(selection);
  const rows = (services.data?.services ?? []).filter(row => row.currency === proposal.currency);
  const visible = rows.filter(row => `${row.name} ${row.description}`.toLowerCase().includes(search.trim().toLowerCase()));
  const selectable = services.isCurrent() && !services.isError && !services.isFetching && !services.isPlaceholderData && mutation.current();
  const selected = selection && visible.some(row => row.id === selection.id && row.revision === selection.revision);
  const current = query.data?.proposals.find(row => row.id === proposal.id);
  const conflict = query.isSuccess && !query.isFetching && !query.isPlaceholderData && current?.revision !== proposal.revision;
  const canSave = query.isCurrent() && !query.isError && !conflict;

  // 기능 : 닫힌 열기의 저장 요청과 이전 이벤트를 취소한다.
  function close() { if (mutation.close()) onClose(); }

  // 기능 : 현재 목록의 ID와 차수만 선택하고 다음 저장의 재시도 키를 정한다.
  function choose(id: string, revision: number) {
    if (!selectable || !services.isCurrent() || mutation.locked()) return;
    const next = { id, revision, submission: crypto.randomUUID() };
    attempt.current = next;
    setSelection(next);
  }

  // 기능 : 재시도는 같은 선택과 저장 식별자를 사용하고 저장에 성공한 문서만 전달한다.
  async function add() {
    if (!selection || attempt.current !== selection || !selected || !services.isCurrent() || !query.isCurrent() || !canSave || mutation.locked()) return;
    const row = await mutation.run(signal => query.store.addService(query.scope, proposal.id, proposal.revision,
      selection.id, selection.revision, selection.submission, signal));
    if (row && mutation.close()) onClose(row);
  }

  return <Dialog className="proposal-service-picker" title={t({ key: "service.addToProposal" })} onClose={close}>
    <p className="dialog__description">{t({ key: "service.proposalCurrency" })}</p>
    <label className="service-template-search">
      <input aria-label={t({ key: "service.search" })} placeholder={t({ key: "service.searchHint" })} value={search} disabled={mutation.pending}
        onChange={event => setSearch(event.target.value)} />
    </label>
    {services.isError ? <div role="alert" ref={services.status} tabIndex={-1}><p>{t({ key: "common.errorMessage" })}</p>
      <Button variant="secondary" onClick={services.retry}>{t({ key: "service.retry" })}</Button></div> :
      services.isPending || services.isPlaceholderData || services.isFetching ? <p role="status">{t({ key: "service.loading" })}</p> :
      !visible.length ? <p role="status">{t({ key: rows.length ? "service.noMatch" : "service.empty" })}</p> :
      <fieldset className="proposal-service-options" disabled={!selectable || mutation.pending}>
        <legend className="sr-only">{t({ key: "service.title" })}</legend>
        {visible.map(row => <label key={row.id}>
          <input type="radio" name="proposal-service" checked={selection?.id === row.id && selection.revision === row.revision}
            onChange={() => choose(row.id, row.revision)} />
          <span><strong>{row.name}</strong>{row.description && <small>{row.description}</small>}</span><b>{servicePrice(row, locale)}</b>
        </label>)}
      </fieldset>}
    <div ref={query.status} tabIndex={-1}>
      {query.isError && <div role="alert"><p>{t({ key: "proposal.readError" })}</p>
        <Button variant="secondary" onClick={() => void query.retry()}>{t({ key: "proposal.retry" })}</Button></div>}
      {query.isFetching && !query.isError && !mutation.pending && <p role="status">{t({ key: "proposal.loading" })}</p>}
    </div>
    {conflict && <p role="alert" className="service-error">{t({ key: "proposal.editConflict" })}</p>}
    {mutation.error && !conflict && <p role="alert" className="service-error">{t({ key: "service.saveError" })}</p>}
    <div className="service-dialog-actions">
      <Button variant="secondary" onClick={close}>{t({ key: "common.cancel" })}</Button>
      <Button pending={mutation.pending} pendingLabel={{ key: "service.saving" }} disabled={!selected || !selectable || !canSave} onClick={() => void add()}>
        {t({ key: "service.addSelected" })}
      </Button>
    </div>
  </Dialog>;
}
