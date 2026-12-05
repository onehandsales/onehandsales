import { useEffect, useId, useRef, type KeyboardEvent } from "react";
import { LockKeyhole, ShieldCheck } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import type { useBankConnection } from "../hooks/use-bank-connection";

// 기능 : 원본 Plaid 격자 표식을 로컬 벡터로 표시하고 외부 자산 요청을 하지 않는다.
function PlaidMark() {
  return <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.3" aria-hidden="true"><path d="m5 3 7-2 18 18-2 7-7 3L2 10Z"/><path d="m20 1 7 2 3 7L11 29l-7-3-2-7Z"/><path d="m7 2 22 22M2 8l22 22M25 2 3 24M30 8 8 30"/></svg>;
}
// 기능 : 소개 열람과 소유자의 실행 권한을 구분하고 취소·재시도의 초점을 모달 안에 유지한다.
export function BankConnectionDialog({ form, onClose }: { form: ReturnType<typeof useBankConnection>; onClose(): void }) {
  const progress = useRef<HTMLDivElement>(null); const action = useRef<HTMLButtonElement>(null);
  const permissionId = useId();
  // 기능 : 진행 영역에 남은 초점만 결과 버튼으로 옮기며 사용자가 선택한 닫기 초점은 보존한다.
  useEffect(function finishFocus() { if (form.current() && ["failed", "unsupported"].includes(form.phase) && document.activeElement === progress.current) action.current?.focus(); }, [form.phase, form]);
  // 기능 : 조합 중·종료 직후·229 Enter의 암묵 실행을 현재 열기에서 차단한다.
  function keyDown(event: KeyboardEvent) { if (event.key === "Enter" && (event.nativeEvent.isComposing || event.keyCode === 229 || form.composing.current)) { event.preventDefault(); form.blockComposition(); } }
  // 기능 : 수락한 현재 시도에서 소유한 초점만 지속되는 진행 영역으로 옮긴다.
  function proceed() { const owner = document.activeElement; const owned = owner === document.body || owner === action.current || owner === progress.current; if (form.proceed() && owned && (document.activeElement === owner || document.activeElement === document.body)) progress.current?.focus(); }
  return <Dialog title="PLAID" className="ledger-plaid-dialog" onClose={onClose}>
    <span className="ledger-plaid-brand" aria-hidden="true"><PlaidMark /></span>
    <div className="ledger-plaid-content" onCompositionStart={form.compositionStart} onCompositionEnd={form.compositionEnd} onKeyDown={keyDown}>
      <div className="ledger-plaid-logos" aria-hidden="true"><svg viewBox="0 0 34 34"><path fill="#56aa2c" d="M10 1h16a7 7 0 0 1 7 7v25H8a7 7 0 0 1-7-7V10h7v16h18V8H17v11h-7Zm3 11h10v11H13Z"/></svg><span><PlaidMark /></span></div>
      <h3>Share your account data<br />with Bonsai using <strong>Plaid</strong></h3>
      <div className="ledger-plaid-benefit"><ShieldCheck aria-hidden="true" /><div><h4>Share your data securely</h4><p>You’ll be taken to your bank to authenticate and share your data.</p></div></div>
      <div className="ledger-plaid-benefit"><LockKeyhole aria-hidden="true" /><div><h4>You’re always in control</h4><p>Plaid doesn’t store your login details and you can stop sharing your data at any time.</p></div></div>
      <div ref={progress} tabIndex={-1} className="ledger-bank-progress" role="group" aria-label="Local bank connection attempt" data-bank-attempt={form.attempt?.id}>
        {!form.canContinue && <p id={permissionId}>Only the workspace owner can continue a bank connection in this preview.</p>}
        {form.phase === "pending" && <p role="status">Preparing local connection preview…</p>}
        {form.phase === "failed" && <p role="alert">{form.error || "The local connection attempt failed. No bank account was connected. Retry keeps the same attempt."}</p>}
        {form.phase === "unsupported" && <p role="status">Bank authentication is not available in this local preview. No bank account is connected and no data has been shared.</p>}
        {form.phase === "unsupported" ? <button ref={action} className="ledger-plaid-action" onClick={onClose}>Back to bank connections</button> : <button ref={action} className="ledger-plaid-action" disabled={form.phase === "pending" || !form.canContinue} aria-busy={form.phase === "pending" || undefined} aria-describedby={!form.canContinue ? permissionId : undefined} onClick={proceed}>{form.phase === "failed" ? "Retry connection" : "Continue"}</button>}
      </div>
    </div>
  </Dialog>;
}
