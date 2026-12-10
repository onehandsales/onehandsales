import { usePreviewEnvironment } from "@/features/preview";
import { commercialPendingDestinations,PlanHandoffSummary,subscriptionHandoffPath } from "@/features/public-commercial";
import { introductionPendingDestinations } from "@/features/public-introduction";
import { publicDestinations,usePublicExperience } from "@/features/public-web";
import { Link,useLocation,useNavigate } from "react-router-dom";

// 기능 : 공개 선택 인계·취소를 보존하고 허용된 세션에서 G79의 별도 가격 재확인으로 연결한다.
export function PublicPendingPage() {
  const location = useLocation(); const { pathname, state } = location;
  const { state: preview } = usePreviewEnvironment();
  const { intents, clear } = usePublicExperience();
  const intentId: string | undefined = typeof state?.publicIntentId === "string" ? state.publicIntentId : undefined;
  const intent = intentId === undefined ? undefined : intents[intentId];
  const navigate = useNavigate();
  const subscription = pathname === subscriptionHandoffPath;
  const review = pathname.startsWith("/outbound/reviews/");
  const destination = [...publicDestinations, ...introductionPendingDestinations, ...commercialPendingDestinations].find(item => item.path.split(/[?#]/)[0] === pathname);
  // 기능 : 명시적인 취소는 출발 페이지의 초안만 폐기하고 저장한 복귀 주소·상태로 돌아간다.
  function handleCancel() { const returnTo = intent?.returnTo ?? (review ? "/reviews" : subscription ? "/pricing" : "/"); clear(intentId); void navigate(returnTo, { replace: true, state: intent?.returnState }); }
  return <section className="public-pending public-container">
    <h1>{subscription ? "Your subscription selection" : destination?.label ?? "Page unavailable"}</h1>
    {subscription ? <>{intent?.selection && <PlanHandoffSummary selection={intent.selection} />}<p>Review your plan and billing cycle before continuing.</p>{preview.session && preview.workspaceId ? <Link className="public-button" to={{ pathname: "/app/settings/subscription", search: `?plan=${intent?.selection?.planId ?? "professional"}&cycle=${intent?.selection?.billing ?? "yearly"}` }} state={{ productSubscriptionReturn: { actorId: preview.session.id, workspaceId: preview.workspaceId, pathname: location.pathname, search: location.search, hash: location.hash, state: location.state } }}>Continue</Link> : <Link className="public-button" to="/login">Log in to continue</Link>}</> : <p>This page is currently unavailable.</p>}
    <button type="button" className="public-text-link" onClick={handleCancel}>{review ? "Back to reviews" : intent?.invoice ? "Back to invoice" : "Go back"}</button>
    <Link to="/" className="public-text-link">Back to homepage</Link>
  </section>;
}
