import { teamErrorCopy } from "@/features/team";
import { useLocale } from "@/lib/i18n/use-locale";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import type { FormEvent } from "react";
import type { TeamRow } from "@/features/team";
import type { useInvitation } from "../hooks/use-invitation";
// 기능 : 원본의 고정 초대 이메일과 별도 계정 입력을 일반 가입 화면과 구분해 표시한다.
export function InvitationForm({ target, form }: { target: TeamRow; form: ReturnType<typeof useInvitation> }) {
  const { t } = useLocale();
  const [avatarVisible, setAvatarVisible] = useState(true); const composing = form.composing; const fields = useRef<HTMLFormElement>(null);
  // 기능 : 오류 뒤 폼 내부의 초점만 첫 오류 입력으로 돌리고 외부로 옮긴 초점은 보존한다.
  useEffect(function focusFailure() {
    if (!form.error || form.pending) return;
    const current = fields.current; const active = document.activeElement;
    if (current && (active === document.body || current.contains(active))) current.querySelector<HTMLElement>(!current.querySelector<HTMLInputElement>("#invited-name")?.value.trim() ? "#invited-name" : "#invited-password")?.focus({ preventScroll: true });
  }, [form.error, form.pending]);
  // 기능 : 한글 조합 중 Enter를 제출로 해석하지 않고 로컬 입력을 검사한다.
  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); if (!composing.current) void form.accept(); }
  const initials = (form.name || target.name).split(/\s+/).map(part => part[0]).slice(0, 2).join("").toUpperCase();
  return <><div className={`invitation-avatar${avatarVisible ? "" : " is-empty"}`}><span aria-hidden="true">{avatarVisible ? initials : ""}</span><button type="button" aria-label={avatarVisible ? t({ key: "team.removeInitial" }) : t({ key: "team.restoreInitial" })} disabled={form.pending} onClick={() => { if (form.isCurrent()) setAvatarVisible(value => !value); }}>{avatarVisible ? "×" : "+"}</button></div><p className="invitation-target">{t({ key: "team.invitedEmail", values: { email: target.email } })}</p><div className="invitation-divider" />
    {form.account && !form.matches ? <div className="invitation-fields"><h2>{t({ key: "team.otherAccount" })}</h2><p>{t({ key: "team.otherAccountHint", values: { email: form.account.email } })}</p><button type="button" className="invitation-primary" disabled={form.pending} onClick={form.signOut}>{t({ key: "team.logout" })}</button>{form.error && <p role="alert">{teamErrorCopy(form.error, { key: "team.errAccept" }, t)}</p>}</div> : <form ref={fields} noValidate aria-busy={form.pending} className="invitation-fields" onSubmit={submit} onCompositionStart={() => { if (form.isCurrent()) composing.current = true; }} onCompositionEnd={() => { if (form.isCurrent()) composing.current = false; }} onKeyDown={event => { if (event.key === "Enter" && (composing.current || event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault(); }}>
      {form.matches ? <p>{t({ key: "team.acceptAs", values: { name: form.account?.name ?? target.name } })}</p> : <><label htmlFor="invited-name">{t({ key: "team.fullName" })}</label><input id="invited-name" aria-describedby={form.error ? "invitation-error" : undefined} aria-invalid={!!form.error} autoComplete="name" maxLength={100} value={form.name} onChange={event => form.edit("name", event.currentTarget.value)} required disabled={form.pending} /><label htmlFor="invited-password">{t({ key: "team.password" })}</label><input id="invited-password" aria-describedby={form.error ? "invitation-error" : undefined} aria-invalid={!!form.error} type="password" autoComplete="new-password" placeholder={t({ key: "team.password" })} maxLength={128} value={form.password} onChange={event => form.edit("password", event.currentTarget.value)} required disabled={form.pending} /></>}
      <button className="invitation-primary" type="submit" disabled={form.pending}>{form.pending ? t({ key: "team.accepting" }) : t({ key: "team.accept" })}</button>{form.error && <p role="alert" className="auth-error" id="invitation-error">{teamErrorCopy(form.error, { key: "team.errAccept" }, t)}</p>}
    </form>}
    {!form.account && <p className="invitation-terms">{t({ key: "team.termsIntro" })} <Link to="/legal/terms">{t({ key: "team.terms" })}</Link></p>}

  </>;
}
