import { useLocale } from "@/lib/i18n/use-locale";
import { usePreviewEnvironment } from "@/features/preview";
import { commercialPendingDestinations, PlanHandoffSummary, readReviewSummary, reviewCards, subscriptionHandoffPath } from "@/features/public-commercial";
import { introductionPendingDestinations } from "@/features/public-introduction";
import { publicDestinations, publicHistoryIndex, publicLabel, readPublicOrigin, usePublicExperience } from "@/features/public-web";
import { Link, useLocation, useNavigate } from "react-router-dom";

// 기능 : 공개 선택 인계·취소와 허용된 세션의 별도 구독 가격 재확인을 연결한다.
export function PublicPendingPage() {
  const { locale, t } = useLocale();
  const location = useLocation();
  const { pathname, state } = location;
  const { state: preview } = usePreviewEnvironment();
  const { intents, clear, scope } = usePublicExperience();
  const intentId = typeof state?.publicIntentId === "string" ? state.publicIntentId : undefined;
  const intent = intentId === undefined ? undefined : intents[intentId];
  const navigate = useNavigate();
  const origin = readPublicOrigin(state?.publicPendingOrigin, scope);
  const subscription = pathname === subscriptionHandoffPath;
  const review = pathname.startsWith("/outbound/reviews/");
  const destination = [...publicDestinations, ...introductionPendingDestinations, ...commercialPendingDestinations]
    .find(item => item.path.split(/[?#]/)[0] === pathname);
  const reviewDestination = review ? commercialPendingDestinations.find(item => item.path === pathname && "id" in item) : undefined;
  const reviewId = reviewDestination && "id" in reviewDestination ? reviewDestination.id : undefined;
  const card = reviewCards.find(item => item.id === reviewId);
  const localizedRole = card && readReviewSummary(card.id, locale)?.[0];
  const title = subscription ? t({ key: "commercialSite.selectionTitle" })
    : reviewId === "g2" || reviewId === "capterra" ? t({ key: `commercialSite.${reviewId}` })
    : card ? `${card.name} · ${localizedRole ?? card.role}`
    : destination ? publicLabel(destination.label, locale) : t({ key: "publicSite.pendingTitle" });
  const selection = intent?.selection;
  const subscriptionReturn = preview.session && preview.workspaceId ? {
    actorId: preview.session.id, workspaceId: preview.workspaceId, pathname, search: location.search, hash: location.hash, state,
  } : undefined;

  // 기능 : 현재 인계만 지우고 검증된 출발 주소·상태로 돌아간다.
  function handleCancel() {
    if (!intent && origin && origin.index + 1 === publicHistoryIndex()) {
      void navigate(-1);
      return;
    }
    const returnTo = intent?.returnTo ?? (review ? "/reviews" : subscription ? "/pricing" : "/");
    clear(intentId);
    void navigate(returnTo, { replace: true, state: intent?.returnState });
  }

  return <section className="public-pending public-container">
    <h1>{title}</h1>
    {subscription ? <>
      {selection ? <PlanHandoffSummary selection={selection}/> : <p>{t({ key: "commercialSite.planUnavailable" })}</p>}
      {selection && (subscriptionReturn
        ? <Link className="public-button" to={{ pathname: "/app/settings/subscription", search: `?plan=${selection.planId}&cycle=${selection.billing}` }}
            state={{ productSubscriptionReturn: subscriptionReturn }}>{t({ key: "commercialSite.continue" })}</Link>
        : <Link className="public-button" to="/login" state={{ publicIntentId: intentId }}>{t({ key: "commercialSite.loginContinue" })}</Link>)}
    </> : <p>{t({ key: review ? "commercialSite.sourceUnavailable" : "publicSite.pendingTitle" })}</p>}
    {reviewDestination?.sourceHref && <dl className="commercial-source-url"><dt>{t({ key: "commercialSite.externalDestination" })}</dt><dd><bdi>{reviewDestination.sourceHref}</bdi></dd></dl>}
    <button type="button" className="public-text-link" onClick={handleCancel}>
      {review ? t({ key: "commercialSite.backReviews" }) : subscription ? t({ key: "commercialSite.backPricing" }) : intent?.invoice ? "Back to invoice" : t({ key: "publicSite.backPage" })}
    </button>
    <Link to="/" className="public-text-link">{t({ key: "publicSite.backHome" })}</Link>
  </section>;
}
