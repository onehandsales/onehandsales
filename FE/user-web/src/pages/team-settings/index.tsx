import { Button } from "@/components/ui/button";
import { teamErrorCopy } from "@/features/team";
import { useLocale } from "@/lib/i18n/use-locale";
import "@/styles/workspace-settings.css";
import { Dialog } from "@/components/ui/dialog";
import { SettingsNavigation } from "@/features/company-settings/components/settings-navigation";
import type { TeamRow } from "@/features/team";
import { InviteDialog,RemoveDialog,TeamTable,useTeam } from "@/features/team";
import "@/styles/company-settings.css";
import "@/styles/team-settings.css";
import { useEffect,useRef,useState } from "react";
import { Link,useLocation,useNavigate,useSearchParams } from "react-router-dom";
// 기능 : 설정 Team 목록과 query 기반 초대·행별 제거 확인을 기존 앱 셸 안에 조합한다.
export function TeamSettingsPage() {
  const { t } = useLocale();
  const focusedControl = useRef<HTMLElement | null>(null);
  const team = useTeam(); const [search] = useSearchParams(); const navigate = useNavigate(); const location = useLocation(); const [target, setTarget] = useState<TeamRow | null>(null); const [notice, setNotice] = useState<"" | "team.inviteCreated" | "team.memberRemoved" | "team.removed">(""); const [unavailable, setUnavailable] = useState<"" | "team.resend">(""); const inviteLink = useRef<HTMLAnchorElement>(null); const restoreInviteFocus = useRef(false); const noticeAfterNavigation = useRef<"" | "team.inviteCreated">("");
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
  function removed() { if (!team.entry.isCurrent()) return; restoreInviteFocus.current = document.activeElement === document.body || !!document.activeElement?.closest(".team-remove-dialog"); setTarget(null); setNotice(target?.status === "joined" ? "team.memberRemoved" : "team.removed"); }
  // 기능 : 현재 방문에서만 행 확인·미수록 안내·닫기 상태를 변경한다.
  function selectTarget(value: TeamRow | null) { if (team.entry.isCurrent()) setTarget(value); }
  // 기능 : 이전 메뉴 이벤트가 새 방문에 안내를 다시 열지 못하게 한다.
  function showUnavailable(value: "" | "team.resend") { if (team.entry.isCurrent()) setUnavailable(value); }
  // 기능 : 초대 생성이 끝난 현재 방문의 목록으로 결과 안내를 한 번 전달한다.
  function invited() { noticeAfterNavigation.current = "team.inviteCreated"; closeInvite(); }
  // 기능 : 목록 안의 안내를 닫고 닫기 버튼이 소유한 초점만 다음 초대 행동에 복구한다.
  function dismissNotice() {
    if (!team.entry.isCurrent()) return;
    const restore = !!document.activeElement?.closest(".team-notice");
    setNotice("");
    if (restore) inviteLink.current?.focus();
  }
  const inviteQuery = new URLSearchParams(search); inviteQuery.set("invite", "1");
  return (
    <section className="company-settings workspace-settings team-settings" onFocusCapture={event => { focusedControl.current = event.target; }}>
      <SettingsNavigation />
      <div className="team-content">
        <header className="team-heading">
          <div><h2>{t({ key: "team.title" })}</h2><p>{t({ key: "team.intro" })}</p></div>
          {team.canEdit ? <Link ref={inviteLink} className="button button--primary team-primary"
            to={{ pathname: location.pathname, search: inviteQuery.toString(), hash: location.hash }}
            state={location.state} onClick={event => { if (!team.entry.isCurrent()) event.preventDefault(); }} preventScrollReset>
            {t({ key: "team.invite" })}
          </Link> : <Button className="team-primary" disabled>{t({ key: "team.invite" })}</Button>}
        </header>
        {notice && <div className="team-notice">
          <p role="status"><span aria-hidden="true">✓ </span>{t({ key: notice })}</p>
          <button type="button" aria-label={t({ key: "team.dismissNotice" })} onClick={dismissNotice}>×</button>
        </div>}
        {!team.owner && !team.denied && <p className="team-readonly" role="status">{t({ key: "team.readonly" })}</p>}
        {team.loading ? <p role="status" className="team-read-state">{t({ key: "team.loading" })}</p> :
          team.error ? <div role="alert" className="team-read-state">
            <h3>{t({ key: team.denied ? "team.denied" : "team.loadError" })}</h3>
            <p>{teamErrorCopy(team.error, { key: "team.errTeamRead" }, t)}</p>
            <Button variant="secondary" onClick={team.reload}>{t({ key: "team.retry" })}</Button>
          </div> : team.rows.length === 0 ? <p role="status" className="team-read-state">{t({ key: "team.empty" })}</p> :
          <TeamTable key={team.entry.key} rows={team.rows} canEdit={team.canEdit} onRemove={selectTarget} onUnavailable={showUnavailable} />}
      </div>
      {inviteOpen && team.scope && team.canEdit && <InviteDialog key={team.entry.key} store={team.store} scope={team.scope}
        onClose={closeInvite} onSuccess={invited} />}
      {inviteOpen && !team.canEdit && <Dialog title={t({ key: "team.unavailable" })} onClose={closeInvite}>
        <p>{t({ key: "team.noInviteRole" })}</p><Button variant="secondary" onClick={closeInvite}>{t({ key: "team.returnTeam" })}</Button>
      </Dialog>}
      {target && team.scope && team.canEdit && <RemoveDialog key={team.entry.key + target.id} store={team.store} scope={team.scope}
        target={target} onClose={() => selectTarget(null)} onSuccess={removed} />}
      {unavailable && <Dialog title={t({ key: unavailable })} onClose={() => showUnavailable("")}>
        <p>{t({ key: "team.unavailableAction" })}</p><Button variant="secondary" onClick={() => showUnavailable("")}>{t({ key: "team.returnTeam" })}</Button>
      </Dialog>}

    </section>
  );
}
