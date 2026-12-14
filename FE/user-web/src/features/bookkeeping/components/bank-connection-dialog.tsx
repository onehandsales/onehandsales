import { useLocale } from "@/lib/i18n/use-locale";
import { Dialog } from "@/components/ui/dialog";
import { Landmark } from "lucide-react";
import { useEffect,useId,useRef,type KeyboardEvent } from "react";
import { ledgerError } from "../model/ledger-presentation";
import type { useBankConnection } from "../hooks/use-bank-connection";

// 기능 : 소개 열람과 소유자의 실행 권한을 구분하고 취소·재시도의 초점을 모달 안에 유지한다.
export function BankConnectionDialog({ form, onClose }: { form: ReturnType<typeof useBankConnection>; onClose(): void }) {
  const { t, locale } = useLocale();
  const progress = useRef<HTMLDivElement>(null); const action = useRef<HTMLButtonElement>(null);
  const permissionId = useId();
  // 기능 : 진행 영역에 남은 초점만 결과 버튼으로 옮기며 사용자가 선택한 닫기 초점은 보존한다.
  useEffect(function finishFocus() { if (form.current() && ["failed", "unsupported"].includes(form.phase) && document.activeElement === progress.current) action.current?.focus(); }, [form.phase, form]);
  // 기능 : 조합 중·종료 직후·229 Enter의 암묵 실행을 현재 열기에서 차단한다.
  function keyDown(event: KeyboardEvent) { if (event.key === "Enter" && (event.nativeEvent.isComposing || event.keyCode === 229 || form.composing.current)) { event.preventDefault(); form.blockComposition(); } }
  // 기능 : 수락한 현재 시도에서 소유한 초점만 지속되는 진행 영역으로 옮긴다.
  function proceed() { const owner = document.activeElement; const owned = owner === document.body || owner === action.current || owner === progress.current; if (form.proceed() && owned && (document.activeElement === owner || document.activeElement === document.body)) progress.current?.focus(); }
  return <Dialog title={t({ key: "ledger.bankDialogTitle" })} className="ledger-plaid-dialog" onClose={onClose}>
    <div className="ledger-plaid-content" onCompositionStart={form.compositionStart} onCompositionEnd={form.compositionEnd} onKeyDown={keyDown}>
      <Landmark className="ledger-bank-icon" size={32} aria-hidden="true" />
      <p>{t({ key: "ledger.bankNotice" })}</p>
      <div ref={progress} tabIndex={-1} className="ledger-bank-progress" role="group" aria-label={t({ key: "ledger.bankConnection" })} data-bank-attempt={form.attempt?.id}>
        {!form.canContinue && <p id={permissionId}>{t({ key: "ledger.bankOwner" })}</p>}
        {form.phase === "pending" && <p role="status">{t({ key: "ledger.bankPending" })}</p>}
        {form.phase === "failed" && <p role="alert">{form.error ? ledgerError(locale, form.error) : t({ key: "ledger.bankFail" })}</p>}
        {form.phase === "unsupported" && <p role="status">{t({ key: "ledger.bankUnsupported" })}</p>}
        {form.phase === "unsupported" ? <button ref={action} className="ledger-plaid-action" onClick={onClose}>{t({ key: "ledger.bankReturn" })}</button> : <button ref={action} className="ledger-plaid-action" disabled={form.phase === "pending" || !form.canContinue} aria-busy={form.phase === "pending" || undefined} aria-describedby={!form.canContinue ? permissionId : undefined} onClick={proceed}>{form.phase === "failed" ? t({ key: "ledger.bankRetry" }) : t({ key: "ledger.bankContinue" })}</button>}
      </div>
    </div>
  </Dialog>;
}
