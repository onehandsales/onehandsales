import { useRef } from "react";
import { SettingsNavigation } from "@/features/company-settings";
import { AccountNavigation } from "@/features/company-settings";
import "@/styles/company-settings.css";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useMockAuth, AuthIntentSummary } from "@/features/mock-auth";
import { authReturnQuery, usePreviewEnvironment } from "@/features/preview";
import { usePublicExperience } from "@/features/public-web";
import { useInvoiceDraftStore } from "@/features/public-invoice";
import { subscriptionHandoffPath } from "@/features/public-commercial";

// 기능 : 현재 계정·실행 이력에 귀속된 공개 선택만 복원해 실제 로컬 목적지로 연결한다.
export function AuthContinuePage() {
  const { state } = useMockAuth(); const { state: preview, runtime } = usePreviewEnvironment();
  const location = useLocation(); const navigate = useNavigate(); const { restore } = usePublicExperience(); const { restore: restoreInvoice } = useInvoiceDraftStore();
  // 의미 : 같은 실행 문맥·이력에서 복원 버튼을 연속 눌러도 인계를 한 번만 만든다.
  const restoredEntry = useRef<string | null>(null);
  if (!preview.session) return <Navigate replace to="/login" />;
  const handoff = state.handoff;
  const valid = handoff?.actorId === preview.session.id && handoff.workspaceId === preview.workspaceId && handoff.revision === preview.revision && location.state?.authRevision === preview.revision && location.state?.actorId === preview.session.id;
  const intent = valid ? handoff.intent : undefined;
  // 기능 : 현재 문맥에서 인증 시 선택했던 초안만 한 번 복원하고 다른 이력의 선택을 덮어쓰지 않는다.
  function resume(original = false) {
    const entry = `${preview.revision}:${location.key}`;
    // 이유 : 이전 화면의 이벤트가 실행돼도 문맥 변경과 중복 복원은 저장 직전에 차단한다.
    if (!intent || runtime.getSnapshot().revision !== preview.revision || restoredEntry.current === entry) return;
    restoredEntry.current = entry;
    const publicIntentId = restore(intent); if (intent.invoice) restoreInvoice(intent.invoice);
    const templateReturn = intent.template && intent.returnTo.split(/[?#]/)[0] === intent.template.path ? intent.returnTo : intent.template?.path;
    const invoiceReturn = intent.returnTo.split(/[?#]/)[0] === "/invoice-generator" ? intent.returnTo : "/invoice-generator";
    const to = original ? intent.returnTo : intent.selection ? subscriptionHandoffPath : templateReturn ?? (intent.invoice ? invoiceReturn : intent.returnTo);
    // 이유 : 청구서 복원은 원래 생성기의 출발 state를 유지하며 다른 공개 선택의 소비 계약은 바꾸지 않는다.
    void navigate(to, { state: intent.invoice ? intent.returnState : { publicIntentId }, flushSync: true });
  }
  return <section className="auth-card auth-boundary"><h1>Your local selection</h1>{intent ? <><AuthIntentSummary intent={intent} /><p>Your selected details are ready in this local preview. Plans do not change a subscription; templates are not copied to an account; invoice drafts remain editable without generating a PDF.</p><button className="auth-primary" type="button" onClick={() => resume()}>Continue with selected details</button><button className="auth-secondary" type="button" onClick={() => resume(true)}>Return to original page</button></> : <p>This selection is unavailable in the current account or browser history. Return to the public site to make a new selection.</p>}<Link to="/app">Continue to workspace preview</Link><Link to="/">Return to public site</Link></section>;
}
// 기능 : 인증 메일 안내를 비밀번호 복구와 구분하고 실제 발송 없는 로그인 복귀를 제공한다.
export function AuthFuturePage() {
  const location = useLocation(); const verification = /^\/verify-email\/request\/*$/i.test(location.pathname);
  return <section className="auth-card auth-boundary"><h1>{verification ? "Resend Verification Email" : "Password reset"}</h1><p>{verification ? "Email verification is separate from password recovery. No real email is sent. Use the local verification scenario when creating a sample account." : "The password recovery flow is the next G12 task. No reset request has been sent."}</p><Link to={"/login" + authReturnQuery(location.search)} state={location.state}>Return to login</Link>{verification && <Link to={"/signup" + authReturnQuery(location.search)} state={location.state}>Create a sample account</Link>}</section>;
}
// 기능 : 구현된 Client Mode와 분리하여 아직 미지원인 계정 메뉴 목적지만 가상 인계로 표시한다.
export function AppFuturePage() {
  const location = useLocation(); const { pathname } = location;
  if (["client-messages", "notifications", "security", "integrations", "subscription"].some(name => pathname === "/app/pending/" + name)) return <section className="company-settings"><SettingsNavigation/><div className="company-settings-layout"><AccountNavigation/><div className="company-settings-panel company-read-state"><h2>Settings preview boundary</h2><p>This section is reserved for its own Goal. No security, integration, subscription or account changes have been saved.</p><Link to={{ pathname: "/app/settings/profile", search: location.search, hash: location.hash }} state={location.state}>Return to Profile Settings</Link></div></div></section>;
  return <section className="page-content"><h1>Local destination</h1><p>{pathname}</p><p>This workspace feature belongs to a later Goal. The sidebar connection is available; no business record, subscription, invitation or payment has been created.</p><Link to="/app">Return to workspace</Link></section>;
}
