import { useLocale } from "@/lib/i18n/use-locale";
import { AuthIntentSummary } from "@/features/mock-auth";
import { AccountNavigation,SettingsNavigation } from "@/features/company-settings";
import { useMockAuth } from "@/features/mock-auth";
import { authReturnQuery,usePreviewEnvironment } from "@/features/preview";
import { subscriptionHandoffPath } from "@/features/public-commercial";
import { useInvoiceDraftStore } from "@/features/public-invoice";
import { publicOriginState, usePublicExperience } from "@/features/public-web";
import "@/styles/company-settings.css";
import { useRef } from "react";
import { Link,Navigate,useLocation,useNavigate } from "react-router-dom";

// 기능 : 현재 계정·실행 이력에 귀속된 공개 선택만 복원해 실제 로컬 목적지로 연결한다.
export function AuthContinuePage() {
  const { t } = useLocale();
  const { state } = useMockAuth(); const { state: preview, runtime } = usePreviewEnvironment();
  const location = useLocation(); const navigate = useNavigate(); const { restore, scope } = usePublicExperience(); const { restore: restoreInvoice } = useInvoiceDraftStore();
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
    // 1. 현재 선택과 공개 청구서 초안을 같은 방문에서 복원한다.
    const publicIntentId = restore(intent);
    if (intent.invoice) restoreInvoice(intent.invoice);
    const templateReturn = intent.template && intent.returnTo.split(/[?#]/)[0] === intent.template.path ? intent.returnTo : intent.template?.path;
    const invoiceReturn = intent.returnTo.split(/[?#]/)[0] === "/invoice-generator" ? intent.returnTo : "/invoice-generator";
    const to = original ? intent.returnTo : intent.selection ? subscriptionHandoffPath : templateReturn ?? (intent.invoice ? invoiceReturn : intent.returnTo);
    // 2. 확인을 마친 같은 문서의 출발 이력만 새 인증 범위로 이어받는다.
    const savedOrigin = intent.returnOrigin;
    const sameDocument = savedOrigin?.scope.split(":")[0] === scope.split(":")[0];
    const origin = savedOrigin && sameDocument ? { ...savedOrigin, scope } : undefined;
    const returnState = publicOriginState(origin, intent.returnOriginKind, intent.returnState);
    const state = returnState && typeof returnState === "object" && !Array.isArray(returnState) ? returnState : {};
    // 3. 목적지가 렌더된 뒤 청구서에서 사용하던 다음 행동으로 돌아간다.
    void navigate(to, { state: intent.invoice ? intent.returnState : { ...state, publicIntentId }, flushSync: true });
    if (intent.invoice && to === invoiceReturn) document.getElementById("invoice-download")?.focus();
  }
  return <section className="auth-card auth-boundary entry-selection-confirmation" aria-labelledby="selection-title">
    <h1 id="selection-title">{t({ key: "entry.reviewSelection" })}</h1>
    {intent ? <>
      <AuthIntentSummary intent={intent} />
      <button className="auth-primary" type="button" onClick={() => resume()}>{t({ key: "entry.useSelection" })}</button>
      <button className="auth-secondary" type="button" onClick={() => resume(true)}>{t({ key: "entry.returnToSource" })}</button>
    </> : <p role="status">{t({ key: "entry.selectionUnavailable" })}</p>}
    <div className="entry-recovery-links"><Link to="/app">{t({ key: "recovery.workspace" })}</Link><Link to="/">{t({ key: "entry.returnToPublic" })}</Link></div>
  </section>;
}
// 기능 : 인증 메일 안내를 비밀번호 복구와 구분하고 실제 발송 없는 로그인 복귀를 제공한다.
export function AuthFuturePage() {
  const { t } = useLocale();
  const location = useLocation();
  const query = authReturnQuery(location.search);
  return <section className="auth-card auth-boundary entry-recovery-card" aria-labelledby="verify-request-title">
    <h1 id="verify-request-title">{t({ key: "authRecovery.verifyRequestTitle" })}</h1>
    <p className="entry-form-description">{t({ key: "authRecovery.verifyRequestIntro" })}</p>
    <Link className="button button--primary auth-recovery-action" to={"/login" + query} state={location.state}>{t({ key: "entry.backLogin" })}</Link>
    <Link className="entry-recovery-link" to={"/signup" + query} state={location.state}>{t({ key: "entry.create" })}</Link>
  </section>;
}
// 기능 : 구현된 Client Mode와 분리하여 아직 미지원인 계정 메뉴 목적지만 가상 인계로 표시한다.
export function AppFuturePage() {
  const { t } = useLocale();
  const location = useLocation(); const { pathname } = location;
  if (["client-messages", "notifications", "security", "integrations", "subscription"].some(name => pathname === "/app/pending/" + name)) return <section className="company-settings"><SettingsNavigation/><div className="company-settings-layout"><AccountNavigation/><div className="company-settings-panel company-read-state"><h2>{t({ key: "account.settings" })}</h2><p>{t({ key: "recovery.settingMessage" })}</p><Link to={{ pathname: "/app/settings/profile", search: location.search, hash: location.hash }} state={location.state}>{t({ key: "recovery.profile" })}</Link></div></div></section>;
  return <section className="page-content"><h1>{t({ key: "recovery.unavailable" })}</h1><p>{t({ key: "recovery.unavailableMessage" })}</p><Link to="/app">{t({ key: "recovery.workspace" })}</Link></section>;
}
