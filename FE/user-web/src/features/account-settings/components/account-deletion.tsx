import { personalErrorCopy } from "../model/personal-copy";
import { useLocale } from "@/lib/i18n/use-locale";
import { Dialog } from "@/components/ui/dialog";
import { useMockAuth } from "@/features/mock-auth";
import { useEffect,useRef,useState } from "react";
import { useAccountDeletion } from "../hooks/use-account-deletion";
import type { useAccountEntry } from "../hooks/use-account-entry";

// 기능 : 상위 프로필 초안을 건드리지 않고 계정 확인 진입과 별도 목 시나리오를 제공한다.
export function AccountDeletion({ disabled, entry, canConfirm }: { disabled: boolean; entry: ReturnType<typeof useAccountEntry>; canConfirm: () => boolean }) {
  const { t } = useLocale();
  const { store, state } = useMockAuth(); const trigger = useRef<HTMLButtonElement>(null);
  const key = `${entry.key}:${state.version}`; const sequence = useRef(0);
  const active = useRef<{ key: string; id: number } | null>(null); const [open, setOpen] = useState<typeof active.current>(null);
  // 기능 : 현재 방문과 인증 시나리오의 제어만 허용한다.
  function current() { return entry.isCurrent() && store.getSnapshot().version === state.version; }
  // 기능 : 동일 진입의 중복을 막고 사진/프로필의 동기 잠금을 먼저 검사한다.
  function enter() { if (!current() || !canConfirm() || (active.current?.key === key)) return; const next = { key, id: ++sequence.current }; active.current = next; trigger.current?.focus(); setOpen(next); }
  // 기능 : 현재 열린 확인창의 닫기만 적용한다.
  function close() { if (!current() || !open || active.current !== open) return; active.current = null; setOpen(null); }
  // 기능 : 조회 불가 전환에서는 열린 확인창의 의도도 폐기한다.
  useEffect(function discardUnavailable() { if (disabled) { active.current = null; setOpen(null); } }, [disabled]);
  // 기능 : 이전 시나리오 선택이 새 방문이나 모달을 초기화하지 못하게 한다.
  return <><section className="personal-delete-boundary"><div><h2>{t({ key: "personal.delete" })}</h2><p>{t({ key: "personal.deleteHint" })}</p></div><button ref={trigger} type="button" className="account-delete-trigger" disabled={disabled} onClick={enter}>{t({ key: "personal.delete" })}</button></section>

    {open && open.key === key && !disabled && <AccountDeletionDialog key={open.id} entry={entry} authVersion={state.version} canConfirm={canConfirm} isCurrent={() => current() && active.current === open} canRestoreFocus={() => current() && canConfirm()} onClose={close}/>}</>;
}

// 기능 : 원본 경고와 가상 입력을 구분하고 조합 중 제출·중복 확인을 차단한다.
function AccountDeletionDialog({ onClose, canRestoreFocus, ...context }: Parameters<typeof useAccountDeletion>[0] & { onClose: () => void; canRestoreFocus: () => boolean }) {
  const { t } = useLocale();
  const form = useAccountDeletion(context); const input = useRef<HTMLInputElement>(null); const submit = useRef<HTMLButtonElement>(null); const recovery = useRef<Element | null>(null);
  // 기능 : 반복 오류도 제출 초점을 복구하되 사용자가 닫기로 이동한 초점은 보존한다.
  useEffect(function recoverErrorFocus() {
    if (form.current() && !form.pending && form.error && recovery.current) {
      const origin = recovery.current; recovery.current = null;
      if (document.activeElement === origin || document.activeElement === document.body) (form.requestId ? submit.current : input.current)?.focus();
    }
  }, [form.pending, form.error, form.errorRevision, form.requestId, form]);
  return <Dialog className="account-deletion-dialog" title={t({ key: "personal.deleteConfirm" })} canRestoreFocus={canRestoreFocus} onClose={() => { if (form.cancel()) onClose(); }}>
    <div className="account-deletion-warning"><p>{t({ key: "personal.deleteNotice" })}</p></div>

    <form noValidate autoComplete="off" aria-busy={form.pending} onSubmit={event => { event.preventDefault(); recovery.current = document.activeElement; void form.submit(); }} onCompositionStart={form.composition.start} onCompositionEnd={form.composition.end} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) form.composition.clear(); }} onKeyDown={event => { if (event.key === "Enter" && (form.composition.blocked() || event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault(); }}>
      <label htmlFor="account-deletion-input">{t({ key: "personal.deletePassword" })}</label>
      <input ref={input} id="account-deletion-input" type="password" autoComplete="off" placeholder={t({ key: "personal.deletePassword" })} maxLength={128} value={form.value} disabled={form.pending} onChange={event => form.edit(event.target.value)} aria-invalid={!!form.error} aria-describedby={form.error ? "account-deletion-error" : undefined}/>
      {form.error && <p id="account-deletion-error" role="alert">{personalErrorCopy(form.error, { key: "personal.errDelete" }, t)}</p>}
      <button ref={submit} className="account-delete-confirm" type="submit" disabled={form.pending}>{form.pending ? t({ key: "personal.confirming" }) : form.error && form.requestId ? t({ key: "personal.deleteRetry" }) : t({ key: "personal.deleteYes" })}</button>
      {form.pending && <p role="status">{t({ key: "personal.deletePending" })}</p>}
    </form>
  </Dialog>;
}
