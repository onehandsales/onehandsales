import { useEffect, useRef, useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { useMockAuth } from "@/features/mock-auth";
import { useAccountDeletion } from "../hooks/use-account-deletion";

// 기능 : 상위 프로필 초안을 건드리지 않고 계정 확인 진입과 별도 목 시나리오를 제공한다.
export function AccountDeletion({ disabled }: { disabled: boolean }) {
  const [open, setOpen] = useState(false); const { store, state } = useMockAuth(); const trigger = useRef<HTMLButtonElement>(null);
  // 기능 : 마우스·키보드 진입 모두 같은 버튼으로 모달 종료 초점을 복구한다.
  function enter() { trigger.current?.focus(); setOpen(true); }
  return <><section className="personal-delete-boundary"><div><h2>Delete Account</h2><p>Delete your account and data from Bonsai.</p></div><button ref={trigger} type="button" className="account-delete-trigger" disabled={disabled} onClick={enter}>Delete Account</button></section>
    <details className="company-local-note"><summary>Local account confirmation</summary><p>This preview confirms a local request and ends this tab’s session. Accounts, saved settings, documents and payments are preserved. Sample re-entry is not account recovery.</p><label>Account confirmation scenario<select value={state.scenario} onChange={event => { setOpen(false); store.setScenario(event.target.value as "normal" | "slow" | "fail-once"); }}><option value="normal">Normal</option><option value="slow">Slow</option><option value="fail-once">Fail once, then retry</option></select></label></details>
    {open && <AccountDeletionDialog key={state.scenario} onClose={() => setOpen(false)}/>}</>;
}

// 기능 : 원본 경고와 가상 입력을 구분하고 조합 중 제출·중복 확인을 차단한다.
function AccountDeletionDialog({ onClose }: { onClose: () => void }) {
  const form = useAccountDeletion(); const input = useRef<HTMLInputElement>(null); const submit = useRef<HTMLButtonElement>(null); const recovery = useRef<Element | null>(null);
  // 기능 : 반복 오류도 제출 초점을 복구하되 사용자가 닫기로 이동한 초점은 보존한다.
  useEffect(function recoverErrorFocus() {
    if (!form.pending && form.error && recovery.current) {
      const origin = recovery.current; recovery.current = null;
      if (document.activeElement === origin || document.activeElement === document.body) (form.requestId ? submit.current : input.current)?.focus();
    }
  }, [form.pending, form.error, form.errorRevision, form.requestId]);
  return <Dialog className="account-deletion-dialog" title="Confirm Account Deletion" onClose={() => { form.cancel(); onClose(); }}>
    <div className="account-deletion-warning"><p>Your projects, proposals, contracts, and invoices will be deleted.</p><p>Clients will still have access to their signed contracts and paid invoices for their records.</p></div>
    <p id="account-deletion-local" className="account-deletion-local">Local preview: the warning above reproduces the original screen. No account or document is deleted. Use <strong>DELETE-PREVIEW</strong> only, never a real password.</p>
    <form noValidate autoComplete="off" aria-busy={form.pending} onSubmit={event => { event.preventDefault(); recovery.current = document.activeElement; void form.submit(); }} onCompositionStart={() => { form.composing.current = true; }} onCompositionEnd={() => { form.composing.current = false; }} onKeyDown={event => { if (event.key === "Enter" && (form.composing.current || event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault(); }}>
      <label htmlFor="account-deletion-input" className="sr-only">Current Password — fictional confirmation only</label>
      <input ref={input} id="account-deletion-input" type="password" autoComplete="off" placeholder="Current Password" maxLength={32} value={form.value} disabled={form.pending} onChange={event => form.edit(event.target.value)} aria-invalid={!!form.error} aria-describedby={`account-deletion-local${form.error ? " account-deletion-error" : ""}`}/>
      {form.error && <p id="account-deletion-error" role="alert">{form.error}</p>}
      <button ref={submit} className="account-delete-confirm" type="submit" disabled={form.pending}>{form.pending ? "Confirming locally…" : form.error && form.requestId ? "Retry account confirmation" : "Yes, Delete My Account"}</button>
      {form.pending && <p role="status">Local confirmation in progress. Close to cancel.</p>}
    </form>
  </Dialog>;
}
