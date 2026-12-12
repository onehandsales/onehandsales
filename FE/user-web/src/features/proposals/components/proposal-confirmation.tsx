import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { useLocale } from "@/lib/i18n/use-locale";
import type { FormEvent, KeyboardEvent } from "react";
import type { ProposalNotice } from "../model/proposal-delivery-copy";
import type { Proposal } from "../model/proposal-types";
import { useProposalConfirmation } from "../hooks/use-proposal-confirmation";

// 기능 : 내부 수락·보관의 효과와 대상 문서를 확인하고 확정 후 조회 오류를 복구한다.
export function ProposalConfirmation({ proposal, action, onClose, onSaved }: {
  proposal: Proposal; action: "accept" | "archive"; onClose(): void; onSaved(row: Proposal, message: ProposalNotice): void;
}) {
  const { t, locale } = useLocale();
  const accepting = action === "accept";
  const state = useProposalConfirmation(proposal, accepting, onSaved, onClose);
  const { mutation, composition, original, selected } = state;

  // 기능 : 현재 확인의 저장 또는 확정 이력 조회를 실행한다.
  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); void state.submit(); }

  // 기능 : 조합을 마치는 Enter로 수락이나 보관을 확정하지 않게 한다.
  function keyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key === "Enter" && (composition.blocked() || event.nativeEvent.isComposing || event.keyCode === 229)) {
      composition.confirm();
      event.preventDefault();
    }
  }

  return <Dialog className={`proposal-confirmation ${accepting ? "proposal-accept" : "proposal-archive"}`}
    title={t({ key: accepting ? "proposalDelivery.acceptedTitle" : "proposalDelivery.archiveTitle" })} onClose={state.close}>
    <form ref={state.form} onSubmit={submit} onCompositionStart={composition.start} onCompositionEnd={composition.end} onKeyDown={keyDown}>
      <div className="proposal-delivery-review">
        <strong>{original.title}</strong>
        {state.saved ? <p role="status">{t({ key: "proposalDelivery.changeLookup" })}</p> :
          <p>{t({ key: accepting ? "proposalDelivery.acceptedIntro" : "proposalDelivery.archiveIntro" })}</p>}
        {!state.saved && accepting && <fieldset disabled={mutation.pending || !state.query.isCurrent() || state.query.isError}>
          <label>{t({ key: "proposalDelivery.packages" })}
            <select aria-label={t({ key: "proposalDelivery.packages" })} aria-invalid={!!state.invalid}
              aria-describedby={state.invalid ? state.errorId : undefined} multiple={original.packages.length > 1}
              value={original.packages.length > 1 ? selected : selected[0] ?? ""}
              onChange={event => state.change(Array.from(event.target.selectedOptions, option => option.value).filter(Boolean))}>
              <option value="">{t({ key: "proposalDelivery.choosePackage" })}</option>
              {original.packages.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
            </select>
          </label>
          <p className="proposal-local-note">{t({ key: "proposalDelivery.acceptedNote" })}</p>
        </fieldset>}
      </div>
      <p id={state.errorId} role={state.invalid || mutation.error ? "alert" : undefined} tabIndex={-1}>
        {state.invalid ? t({ key: "proposalDelivery.choosePackage" }) : mutation.error ?
          state.saved ? t({ key: "proposalDelivery.changeLookupError" }) : locale === "en" ? mutation.error : t({ key: "proposalDelivery.writeError" }) : null}
      </p>
      <footer className="proposal-delivery-footer">
        <Button variant="quiet" onClick={state.close}>{t({ key: "common.cancel" })}</Button>
        <Button type="submit" variant={!state.saved && !accepting ? "danger" : "primary"} pending={mutation.pending}
          pendingLabel={{ key: "proposalDelivery.confirmBusy" }}
          disabled={!state.saved && (!state.query.editable || !state.query.isCurrent() || state.query.isError || (accepting && !selected.length))}>
          {t({ key: state.saved ? "proposalDelivery.retryLookup" : accepting ? "proposal.markAccepted" : "proposalDelivery.archiveConfirm" })}
        </Button>
      </footer>
    </form>
  </Dialog>;
}
