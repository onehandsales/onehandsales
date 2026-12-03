import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import type { FormEvent } from "react";
import type { TeamRow } from "@/features/team";
import type { useInvitation } from "../hooks/use-invitation";
// 기능 : 원본의 고정 초대 이메일과 별도 계정 입력을 일반 가입 화면과 구분해 표시한다.
export function InvitationForm({ target, form }: { target: TeamRow; form: ReturnType<typeof useInvitation> }) {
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
  return <><div className={`invitation-avatar${avatarVisible ? "" : " is-empty"}`}><span aria-hidden="true">{avatarVisible ? initials : ""}</span><button type="button" aria-label={avatarVisible ? "Remove profile initials" : "Restore profile initials"} disabled={form.pending} onClick={() => { if (form.isCurrent()) setAvatarVisible(value => !value); }}>{avatarVisible ? "×" : "+"}</button></div><p className="invitation-target">Complete your account for<br /><strong>{target.email}</strong></p><div className="invitation-divider" />
    {form.account && !form.matches ? <div className="invitation-fields"><h2>Invitation email does not match</h2><p>You are signed in as {form.account.email}. Sign out to continue with the invited email.</p><button type="button" className="invitation-primary" disabled={form.pending} onClick={form.signOut}>Sign out and continue</button>{form.error && <p role="alert">{form.error}</p>}</div> : <form ref={fields} noValidate aria-busy={form.pending} className="invitation-fields" onSubmit={submit} onCompositionStart={() => { if (form.isCurrent()) composing.current = true; }} onCompositionEnd={() => { if (form.isCurrent()) composing.current = false; }} onKeyDown={event => { if (event.key === "Enter" && (composing.current || event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault(); }}>
      {form.matches ? <p>Accept as {form.account?.name}</p> : <><label htmlFor="invited-name">Full Name</label><input id="invited-name" aria-describedby={form.error ? "invitation-error" : undefined} aria-invalid={!!form.error} autoComplete="name" maxLength={100} placeholder="Jane Smith" value={form.name} onChange={event => form.edit("name", event.currentTarget.value)} required disabled={form.pending} /><label htmlFor="invited-password">Password</label><input id="invited-password" aria-describedby={form.error ? "invitation-error" : undefined} aria-invalid={!!form.error} type="password" autoComplete="new-password" placeholder="Password" maxLength={128} value={form.password} onChange={event => form.edit("password", event.currentTarget.value)} required disabled={form.pending} /></>}
      <button className="invitation-primary" type="submit" disabled={form.pending}>{form.pending ? "Accepting…" : "Accept Invitation"}</button>{form.error && <p role="alert" className="auth-error" id="invitation-error">{form.error}</p>}
    </form>}
    <p className="invitation-terms">By creating an account,<br />you accept our <Link to="/legal/terms">Terms &amp; Conditions</Link>.</p>

  </>;
}
