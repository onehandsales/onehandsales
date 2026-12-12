import { InvitationForm, useInvitation } from "@/features/invitations";
import type { AuthEntrySource } from "@/features/mock-auth";
import { usePreviewEnvironment } from "@/features/preview";
import { invitationPath, TeamEntryContext, useTeamStore } from "@/features/team";
import { OneHandBrand } from "@/components/ui/onehand-brand";
import { LanguageSelector } from "@/components/ui/language-selector";
import { useLocale } from "@/lib/i18n/use-locale";
import "@/styles/invitations.css";
import { useEffect, useRef } from "react";
import { Link, useLocation, useParams } from "react-router-dom";

// 기능 : 초대 ID별 접근 상태를 조합하고 세션·시나리오 변경 때 이전 계정 입력을 폐기한다.
export function InvitationPage({ entrySource }: { entrySource: AuthEntrySource }) {
  return <TeamEntryContext.Provider value={entrySource}><InvitationScreen entrySource={entrySource} /></TeamEntryContext.Provider>;
}

// 기능 : 초대 상태와 계정 선택·수락·복귀를 같은 초대 문맥 안에서 표시한다.
function InvitationScreen({ entrySource }: { entrySource: AuthEntrySource }) {
  const { t } = useLocale();
  const { workspaceId = "", invitationId = "" } = useParams();
  const { store } = useTeamStore();
  const { state } = usePreviewEnvironment();
  const location = useLocation();
  const target = store.invitation(workspaceId, invitationId);
  const form = useInvitation(target, entrySource);
  const focusedControl = useRef<HTMLElement | null>(null);
  // 기능 : 방문·초대 상태 변경으로 제거된 제어의 초점만 본문으로 복구한다.
  useEffect(function restoreRemovedControl() {
    if (focusedControl.current && !focusedControl.current.isConnected && document.activeElement === document.body)
      document.getElementById("main-content")?.focus({ preventScroll: true });
  }, [form.key, target?.status]);
  const returnTo = target && invitationPath(target.workspaceId, target.id, true) + location.search + location.hash;

  return (
    <main className="invitation-page" id="main-content" tabIndex={-1}
      onFocusCapture={event => { focusedControl.current = event.target as HTMLElement; }}
      onClickCapture={event => { if (!form.isCurrentEntry()) { event.preventDefault(); event.stopPropagation(); } }}
      onChangeCapture={event => { if (!form.isCurrentEntry()) event.stopPropagation(); }}>
      <header className="invitation-header"><Link className="invitation-logo" to="/"><OneHandBrand /></Link><LanguageSelector /></header>
      <section className="invitation-card">
        <h1>{t({ key: "team.welcome" })}</h1>
        <p>{t({ key: "team.welcomeHint" })}</p>
        {target?.status === "pending" ?
          <InvitationForm key={`${form.key}:${target.id}`} target={target} form={form} /> :
          <div className="invitation-unavailable">
            <h2>{t({ key: target?.status === "joined" ? "team.acceptedAlready" : target?.status === "expired" ? "team.expiredLink" : "team.unavailable" })}</h2>
            <p>{t({ key: target ? "team.linkUsed" : "team.linkMissing" })}</p>
            <Link to={state.session ? "/app" : "/login"}>{t({ key: "team.continueAccount" })}</Link>
            <Link to="/">{t({ key: "team.publicSite" })}</Link>
          </div>}
      </section>
      {target?.status === "pending" && returnTo && <div className="invitation-alternatives">
        {!form.matches && <Link to={"/login?returnTo=" + encodeURIComponent(returnTo)}>{t({ key: "team.login" })}</Link>}
        <Link to="/" onClick={form.cancel}>{t({ key: "team.cancelInvitation" })}</Link>
      </div>}
    </main>
  );
}
