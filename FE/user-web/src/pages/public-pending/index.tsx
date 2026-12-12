import { useLocale } from "@/lib/i18n/use-locale";
import { usePreviewEnvironment } from "@/features/preview";
import { commercialPendingDestinations,PlanHandoffSummary,subscriptionHandoffPath } from "@/features/public-commercial";
import { introductionPendingDestinations } from "@/features/public-introduction";
import { publicDestinations,publicHistoryIndex,publicLabel,readPublicOrigin,usePublicExperience } from "@/features/public-web";
import { Link,useLocation,useNavigate } from "react-router-dom";

// 기능 : 공개 선택 인계·취소를 보존하고 허용된 세션에서 G79의 별도 가격 재확인으로 연결한다.
export function PublicPendingPage() {
  const { locale, t } = useLocale();
  const location = useLocation(); const { pathname, state } = location;
  const { state: preview } = usePreviewEnvironment();
  const { intents, clear, scope } = usePublicExperience();
  const intentId: string | undefined = typeof state?.publicIntentId === "string" ? state.publicIntentId : undefined;
  const intent = intentId === undefined ? undefined : intents[intentId];
  const navigate = useNavigate();
  const origin = readPublicOrigin(state?.publicPendingOrigin, scope);
  const subscription = pathname === subscriptionHandoffPath;
  const review = pathname.startsWith("/outbound/reviews/");
  const destination = [...publicDestinations, ...introductionPendingDestinations, ...commercialPendingDestinations].find(item => item.path.split(/[?#]/)[0] === pathname);
  // 기능 : 명시적인 취소는 출발 페이지의 초안만 폐기하고 저장한 복귀 주소·상태로 돌아간다.
  function handleCancel() {
    if (!intent && origin && origin.index + 1 === publicHistoryIndex()) { void navigate(-1); return; }
    const returnTo = intent?.returnTo ?? (review ? "/reviews" : subscription ? "/pricing" : "/"); clear(intentId); void navigate(returnTo, { replace: true, state: intent?.returnState }); }
  return <section className="public-pending public-container">
    <h1>{subscription ? "Your subscription selection" : destination ? publicLabel(destination.label, locale) : t({ key: "publicSite.pendingTitle" })}</h1>
    {subscription ? <>{intent?.selection && <PlanHandoffSummary selection={intent.selection} />}<p>Review your plan and billing cycle before continuing.</p>{preview.session && preview.workspaceId ? <Link className="public-button" to={{ pathname: "/app/settings/subscription", search: `?plan=${intent?.selection?.planId ?? "professional"}&cycle=${intent?.selection?.billing ?? "yearly"}` }} state={{ productSubscriptionReturn: { actorId: preview.session.id, workspaceId: preview.workspaceId, pathname: location.pathname, search: location.search, hash: location.hash, state: location.state } }}>Continue</Link> : <Link className="public-button" to="/login">Log in to continue</Link>}</> : <p>{t({ key: "publicSite.pendingTitle" })}</p>}
    <button type="button" className="public-text-link" onClick={handleCancel}>{review ? "Back to reviews" : intent?.invoice ? "Back to invoice" : t({ key: "publicSite.backPage" })}</button>
    <Link to="/" className="public-text-link">{t({ key: "publicSite.backHome" })}</Link>
  </section>;
}
