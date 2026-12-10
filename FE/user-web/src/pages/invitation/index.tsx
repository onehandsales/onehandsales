import { InvitationForm,useInvitation } from "@/features/invitations";
import { type AuthEntrySource } from "@/features/mock-auth";
import { usePreviewEnvironment } from "@/features/preview";
import { invitationPath,TeamEntryContext,useTeamStore } from "@/features/team";
import "@/styles/invitations.css";
import { useEffect,useRef } from "react";
import { Link,useLocation,useParams } from "react-router-dom";
// 기능 : 초대 ID별 접근 상태를 조합하고 세션·시나리오 변경 때 이전 계정 입력을 폐기한다.
export function InvitationPage({ entrySource }: { entrySource: AuthEntrySource }) {
  return <TeamEntryContext.Provider value={entrySource}><InvitationScreen entrySource={entrySource} /></TeamEntryContext.Provider>;
}
// 기능 : 초대 상태별 화면과 현재 방문에 한정한 연결 제어를 조립한다.
function InvitationScreen({ entrySource }: { entrySource: AuthEntrySource }) {
  const { workspaceId = "", invitationId = "" } = useParams(); const { store } = useTeamStore(); const { state } = usePreviewEnvironment();
  const location = useLocation(); const target = store.invitation(workspaceId, invitationId); const form = useInvitation(target, entrySource);
  const focusedControl = useRef<HTMLElement | null>(null);
  // 기능 : 방문·초대 상태 변경으로 제거된 제어의 초점만 본문으로 복구한다.
  useEffect(function restoreRemovedControl() {
    if (focusedControl.current && !focusedControl.current.isConnected && document.activeElement === document.body) document.getElementById("main-content")?.focus({ preventScroll: true });
  }, [form.key, target?.status]);
  return <main className="invitation-page" id="main-content" tabIndex={-1} onFocusCapture={event => { focusedControl.current = event.target as HTMLElement; }} onClickCapture={event => { if (!form.isCurrentEntry()) { event.preventDefault(); event.stopPropagation(); } }} onChangeCapture={event => { if (!form.isCurrentEntry()) event.stopPropagation(); }}><Link className="invitation-logo" to="/" aria-label="Bonsai home"><img src="/bonsai-auth/logo.png" alt="bonsai" /></Link><section className="invitation-card"><h1>Welcome to Bonsai.</h1><p>Joe Studio uses Bonsai to collaborate on projects.<br />Create your account below to get started.</p>
    {target?.status === "pending" ? <InvitationForm key={`${form.key}:${target.id}`} target={target} form={form} /> : <div className="invitation-unavailable"><h2>{target?.status === "joined" ? "Invitation already accepted" : target?.status === "expired" ? "Invitation expired" : "Invitation unavailable"}</h2><p>{target ? "This invitation cannot be used again." : "This invitation was removed or is not available at this time."}</p><Link to={state.session ? "/app" : "/login"}>Continue to your account</Link><Link to="/">Return to public site</Link></div>}
    </section>{target?.status === "pending" && <div className="invitation-alternatives"><Link to={"/login?returnTo=" + encodeURIComponent(invitationPath(target.workspaceId, target.id, true) + location.search + location.hash)}>Already have an account? Log in</Link><Link to="/" onClick={form.cancel}>Cancel invitation</Link></div>}</main>;
}
