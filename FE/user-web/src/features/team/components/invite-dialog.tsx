import { Button } from "@/components/ui/button";
import { teamErrorCopy } from "../model/team-copy";
import { useLocale } from "@/lib/i18n/use-locale";
import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview/model/preview-types";
import { inviteError } from "../model/team-types";
import type { InviteDraft, TeamStore } from "../model/team-types";
import { useTeamAction } from "../hooks/use-team-action";
import { ProjectPicker } from "./project-picker";
import { useTeamEntry } from "../hooks/use-team-entry";
// 기능 : 초대 입력은 모달에만 보관하고 성공한 Pending 행은 저장소에 명시적으로 생성한다.
export function InviteDialog({ store, scope, onClose, onSuccess }: { store: TeamStore; scope: PreviewScope; onClose: () => void; onSuccess: () => void }) {
  const { t } = useLocale();
  const entry = useTeamEntry();
  const [draft, setDraft] = useState<InviteDraft>({ email: "", role: "", projectIds: [] }); const action = useTeamAction(entry); const composing = useRef(false); const [emailTouched, setEmailTouched] = useState(false);
  const emailError = emailTouched && inviteError({ ...draft, role: "Collaborator" });
  // 기능 : 조합 중 Enter와 중복 제출을 제외하고 제출 시점 초안을 고정한다.
  function submit(event: FormEvent) { event.preventDefault(); if (!entry.isCurrent() || composing.current || action.pending) return; const error = inviteError(draft); if (error) { action.setError(error); setEmailTouched(true); event.currentTarget.querySelector<HTMLElement>(inviteError({ ...draft, role: "Collaborator" }) ? "input" : "select")?.focus(); return; } void action.run(signal => store.invite(scope, draft, signal), onSuccess); }
  // 기능 : 현재 초대 모달의 요청을 한 번만 종료한 뒤 상위 URL로 복귀한다.
  function close() { if (action.cancel()) onClose(); }
  return <Dialog description={t({ key: "team.inviteIntro" })} className="team-dialog team-invite-dialog" title={t({ key: "team.invite" })} onClose={close} footer={<Button type="submit" form="team-invite-form" className="team-primary" pending={action.pending} pendingLabel={{ key: "team.inviting" }} disabled={!!inviteError(draft)}>{ draft.role ? t({ key: draft.role === "Collaborator" ? "team.inviteCollaborator" : "team.invitePartner" }) : t({ key: "team.inviteTeam" })}</Button>}>
    <form id="team-invite-form" className="team-invite-fields" noValidate aria-busy={action.pending} aria-describedby={action.error ? "team-invite-error" : undefined} onSubmit={submit} onCompositionStart={() => { if (entry.isCurrent()) composing.current = true; }} onCompositionEnd={() => { if (entry.isCurrent()) composing.current = false; }} onKeyDown={event => { if (event.key === "Enter" && (!entry.isCurrent() || event.nativeEvent.isComposing || composing.current || event.keyCode === 229)) event.preventDefault(); }}>
      <label>{t({ key: "team.email" })}<input type="email" autoComplete="off" placeholder="john@yourcompany.com" maxLength={254} value={draft.email} disabled={action.pending} aria-invalid={!!emailError} aria-describedby={emailError ? "team-email-error" : undefined} onBlur={() => { if (entry.isCurrent()) setEmailTouched(true); }} onChange={event => { if (!entry.isCurrent() || action.pending) return; const email = event.currentTarget.value; setDraft(current => ({ ...current, email })); action.setError(""); }} /></label>{emailError && <p id="team-email-error" role="alert" className="team-error">{teamErrorCopy(emailError, { key: "team.errEmail" }, t)}</p>}
      <label>{t({ key: "team.role" })}<select className={draft.role ? undefined : "team-select-empty"} value={draft.role} disabled={action.pending} onChange={event => { if (!entry.isCurrent() || action.pending) return; const role = event.currentTarget.value; if (role === "Collaborator" || role === "Partner" || role === "") { setDraft(current => ({ ...current, role })); action.setError(""); } }}><option value="">{t({ key: "team.select" })}</option><option value="Collaborator">{t({ key: "team.collaborator" })}</option><option value="Partner">{t({ key: "team.partner" })}</option></select></label>
      <ProjectPicker projects={store.projects(scope.workspaceId)} value={draft.projectIds} all={draft.role === "Partner"} disabled={action.pending} onChange={update => { if (entry.isCurrent() && !action.pending) setDraft(current => ({ ...current, projectIds: update(current.projectIds) })); }} />
      {action.error && <p id="team-invite-error" role="alert" className="team-error">{teamErrorCopy(action.error, { key: "team.errInviteRetry" }, t)}</p>}
    </form>
  </Dialog>;
}
