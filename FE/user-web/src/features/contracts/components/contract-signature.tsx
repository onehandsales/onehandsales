import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n/use-locale";
import { useId } from "react";
import { Dialog } from "@/components/ui/dialog";
import { useContractSignature } from "../hooks/use-contract-signature";
import type { Contract } from "../model/contract-types";
// 기능 : 이름 입력 미리보기와 작성자 목 서명 확정을 분리하고 이탈·IME·중복을 차단한다.
export function ContractSignatureDialog({row,onClose,onDone}:{row:Contract;onClose():void;onDone():void}) {
  const { t } = useLocale();
  const draft = useContractSignature(row, onClose, onDone);
  const errorId = useId();
  const composition = draft.composition;
  return <Dialog title={t({ key: "contract.sign" })} className="contract-sign-dialog" onClose={draft.close}>
    <form onCompositionStart={composition.start} onCompositionEnd={composition.end}
      onKeyDown={event => {
        if (event.key === "Enter" && (composition.blocked() || event.nativeEvent.isComposing || event.keyCode === 229)) {
          composition.confirm(); event.preventDefault();
        }
      }} onSubmit={event => { event.preventDefault(); void draft.confirm(); }}>
      <fieldset disabled={!draft.ready} className="contract-step-fieldset">
        <div className="contract-sign-columns">
          <div>
            <label>{t({ key: "contract.legalName" })}
              <input ref={draft.input} aria-label={t({ key: "contract.signatureName" })} aria-invalid={Boolean(draft.invalid)}
                aria-describedby={draft.message ? errorId : undefined} autoComplete="off" placeholder={row.authorName}
                value={draft.name} maxLength={200} onChange={event => draft.change(event.target.value)} />
            </label>
            <p>{t({ key: "contract.signer", values: { name: row.authorName, email: row.authorEmail } })}</p>
            {draft.message && <p id={errorId} ref={draft.error} className="contract-error" tabIndex={-1} role="alert">
              {t({ key: draft.invalid ? "contract.signatureInvalid" : "contract.saveError" })}
            </p>}
          </div>
          <div className="contract-sign-preview">
            <header>{t({ key: "contract.author" })}</header>
            <span className="contract-sign-script" data-signature-preview>{draft.name.trim()}</span>
            <span>{row.basics.throughCompany ? row.basics.companyName : row.basics.representative}</span>
          </div>
        </div>
      </fieldset>
      <footer className="contract-step-actions">
        <Button variant="secondary" onClick={draft.close}>{t({ key: "common.cancel" })}</Button>
        <Button className="contract-primary" type="submit" disabled={!draft.ready || !draft.name.trim()}
          pending={draft.pending} pendingLabel={{ key: "common.saving" }}>{t({ key: "contract.confirmSignature" })}</Button>
      </footer>
    </form>
  </Dialog>;
}
