import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Dialog } from "@/components/ui/dialog";
import { SettingsNavigation } from "@/features/company-settings/components/settings-navigation";
import { useTeam, InviteDialog, RemoveDialog, TeamTable, TeamTools } from "@/features/team";
import type { TeamRow } from "@/features/team";
import "@/styles/company-settings.css";
import "@/styles/team-settings.css";
// 기능 : 설정 Team 목록과 query 기반 초대·행별 제거 확인을 기존 앱 셸 안에 조합한다.
export function TeamSettingsPage() {
  const focusedControl = useRef<HTMLElement | null>(null);
  const team = useTeam(); const [search] = useSearchParams(); const navigate = useNavigate(); const location = useLocation(); const [target, setTarget] = useState<TeamRow | null>(null); const [notice, setNotice] = useState(""); const [unavailable, setUnavailable] = useState(""); const inviteLink = useRef<HTMLAnchorElement>(null); const restoreInviteFocus = useRef(false); const noticeAfterNavigation = useRef("");
  const inviteOpen = search.get("invite") === "1"; const contextKey = `${team.scope?.revision}:${team.state.contextRevision}`;
  // 기능 : 탐색·문맥 변경은 이전 행·안내를 폐기하고 방금 성공한 초대의 닫기 이동에만 새 안내를 전달한다.
  useEffect(function clearContext() { setTarget(null); setUnavailable(""); setNotice(noticeAfterNavigation.current); noticeAfterNavigation.current = ""; }, [contextKey, team.entry.key]);
  // 기능 : 모달 정리가 끝난 현재 화면에서만 살아 있는 초대 제어로 초점을 복원한다.
  useEffect(function focusAfterClose() { if (!restoreInviteFocus.current || inviteOpen || target) return; restoreInviteFocus.current = false; if (team.entry.isCurrent() && (document.activeElement === document.body || document.activeElement?.id === "main-content")) inviteLink.current?.focus(); }, [inviteOpen, target, team.entry]);
  // 기능 : 방문·조회 변경으로 호출 행과 안내가 함께 사라진 경우 유실된 초점만 본문으로 복구한다.
  useEffect(function recoverRemovedFocus() { const previous = focusedControl.current; if (!previous || previous.isConnected) return; focusedControl.current = null; if (team.entry.isCurrent() && document.activeElement === document.body) document.getElementById("main-content")?.focus({ preventScroll: true }); }, [team.entry, team.loading, target, unavailable, inviteOpen]);
  // 기능 : 초대 모달 닫기는 현재 이력의 query만 제거하고 원래 뒤로 복귀 경로를 보존한다.
  function closeInvite() { if (!team.entry.isCurrent()) return; restoreInviteFocus.current = document.activeElement === document.body || !!document.activeElement?.closest(".team-invite-dialog, dialog"); const next = new URLSearchParams(search); next.delete("invite"); void navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { state: location.state, replace: true, preventScrollReset: true }); }
  // 기능 : 목록 갱신과 성공 표시를 함께 제공하고 제거된 행 대신 살아 있는 초대 제어로 복귀한다.
  function removed() { if (!team.entry.isCurrent()) return; restoreInviteFocus.current = document.activeElement === document.body || !!document.activeElement?.closest(".team-remove-dialog"); setTarget(null); setNotice("Team member removed."); }
  // 기능 : 현재 방문에서만 행 확인·미수록 안내·닫기 상태를 변경한다.
  function selectTarget(value: TeamRow | null) { if (team.entry.isCurrent()) setTarget(value); }
  // 기능 : 이전 메뉴 이벤트가 새 방문에 안내를 다시 열지 못하게 한다.
  function showUnavailable(value: string) { if (team.entry.isCurrent()) setUnavailable(value); }
  const inviteQuery = new URLSearchParams(search); inviteQuery.set("invite", "1");
  return <section onFocusCapture={event => { focusedControl.current = event.target; }} className="company-settings team-settings" data-team-fixture={team.scope ? team.store.fixture(team.scope.workspaceId) : "inviting"}><SettingsNavigation /><div className="team-content"><div className="team-heading"><h2 className="sr-only">Team</h2>{team.canEdit ? <Link ref={inviteLink} className="team-primary" to={{ pathname: location.pathname, search: inviteQuery.toString(), hash: location.hash }} state={location.state} onClick={event => { if (!team.entry.isCurrent()) event.preventDefault(); }} preventScrollReset>Invite Member</Link> : <button type="button" className="team-primary" disabled>Invite Member</button>}</div>
    {!team.canEdit && !team.denied && <p className="team-readonly" role="status">{team.state.scenario === "empty" ? "Empty preview. Choose Normal to restore the local team." : "This local member can view the team. Only the owner can change invitations."}</p>}
    {team.loading ? <p role="status" className="team-read-state">Loading team…</p> : team.error ? <div role="alert" className="team-read-state"><h3>{team.denied ? "Team access unavailable" : "Team could not be loaded"}</h3><p>{team.error}</p><button type="button" onClick={team.reload}>Retry team</button></div> : team.rows.length === 0 ? <p role="status" className="team-read-state">No team members to display.</p> : <TeamTable key={team.entry.key} rows={team.rows} canEdit={team.canEdit} onRemove={selectTarget} onUnavailable={showUnavailable} />}
    </div>{team.scope && <TeamTools rows={team.rows} store={team.store} state={team.state} scope={team.scope} owner={team.owner} />}
    {inviteOpen && team.scope && team.canEdit && <InviteDialog key={team.entry.key} store={team.store} scope={team.scope} onClose={closeInvite} onSuccess={() => { noticeAfterNavigation.current = "Invite sent."; closeInvite(); }} />}
    {inviteOpen && !team.canEdit && <Dialog title="Invitation unavailable" onClose={closeInvite}><p>Inviting is unavailable in this local role or preview state.</p><button type="button" onClick={closeInvite}>Return to team</button></Dialog>}
    {target && team.scope && team.canEdit && <RemoveDialog key={team.entry.key + target.id} store={team.store} scope={team.scope} target={target} onClose={() => selectTarget(null)} onSuccess={removed} />}
    {unavailable && <Dialog title={unavailable} onClose={() => showUnavailable("")}><p>This action’s result is not available in the recorded preview. The team is unchanged and no email has been sent.</p><button type="button" onClick={() => showUnavailable("")}>Return to team</button></Dialog>}
    {notice && <div role="status" className="company-save-notice team-notice"><span aria-hidden="true">✓</span>{notice}<button type="button" aria-label="Dismiss team message" onClick={() => { if (team.entry.isCurrent()) setNotice(""); }}>×</button></div>}
  </section>;
}
