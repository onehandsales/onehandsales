import { useLocale } from "@/lib/i18n/use-locale";
import "@/styles/workspace-settings.css";
import { Button } from "@/components/ui/button";
import { SettingsNavigation } from "@/features/company-settings";
import { usePreviewEnvironment } from "@/features/preview";
import { SubscriptionEntryContext,SubscriptionPanel,useSubscriptionStore,type BillingCycle,type PlanId,type SubscriptionEntrySource } from "@/features/product-subscription";
import "@/styles/company-settings.css";
import "@/styles/product-subscription.css";
import { useEffect,useRef } from "react";
import { Link,Navigate,useLocation,useNavigate } from "react-router-dom";
const reserved = ["workspaceId", "userId", "subscriptionId", "requestId", "receiptId", "card", "payment"];
// 기능 : 설정·가격의 진입 문맥을 검증하고 개인/작업공간 대상 URL을 실제 복구한다.
export function SubscriptionPage({ entrySource }: { entrySource: SubscriptionEntrySource }) {
  const { t } = useLocale();
  const location = useLocation(), navigate = useNavigate(), { runtime, state: preview } = usePreviewEnvironment(), { store, state } = useSubscriptionStore();
  const params = new URLSearchParams(location.search), plan = params.get("plan"), cycle = params.get("cycle");
  const invalid = reserved.some(key => params.has(key)) || (plan !== null && !["starter", "professional", "business"].includes(plan)) || (cycle !== null && !["monthly", "yearly"].includes(cycle)) || params.getAll("plan").length > 1 || params.getAll("cycle").length > 1;
  const returnEntry = location.state?.productSubscriptionReturn;
  const validEntry = returnEntry?.actorId === preview.session?.id && returnEntry?.workspaceId === preview.workspaceId && returnEntry?.pathname === "/preview/subscription";
  const recovery = useRef<HTMLElement | null>(null), heading = useRef<HTMLHeadingElement>(null);
  // 기능 : 현재 페이지 제목을 설정한다.
  useEffect(function title() { document.title = t({ key: "subscription.title" }) + " | OneHand CRM"; }, [t]);
  // 기능 : 명시적인 URL 복구 뒤에만 제목으로 초점을 돌린다.
  useEffect(function recoverFocus() { if (!invalid && recovery.current) { const origin = recovery.current; recovery.current = null; if (document.activeElement === origin || document.activeElement === document.body || !document.activeElement?.isConnected) heading.current?.focus(); } }, [invalid]);
  // 기능 : 실제 방문과 실행 문맥이 같은 URL 제어만 허용한다.
  function isCurrent() { return entrySource.getKey() === location.key && runtime.getSnapshot().revision === preview.revision && store.getSnapshot().contextRevision === state.contextRevision; }
  // 기능 : 잘못된 대상/선택 조건만 제거하며 다른 query/hash/state는 보존한다.
  function recover() { if (!isCurrent()) return; recovery.current = document.activeElement as HTMLElement; [...reserved, "plan", "cycle"].forEach(key => params.delete(key)); void navigate({ pathname: "/app/settings/subscription", search: params.toString(), hash: location.hash }, { replace: true, state: location.state }); }
  return <SubscriptionEntryContext.Provider value={entrySource}><section className="company-settings workspace-settings"><SettingsNavigation/><div className="subscription-page-heading"><h2 ref={heading} tabIndex={-1} className="sr-only">{t({ key: "subscription.title" })}</h2>{validEntry && <><Link data-return-pricing onClick={event => { if (!isCurrent()) event.preventDefault(); }} to={{ pathname: "/preview/subscription", search: typeof returnEntry.search === "string" ? returnEntry.search : "", hash: typeof returnEntry.hash === "string" ? returnEntry.hash : "" }} state={returnEntry.state}>{t({ key: "subscription.pricingBack" })}</Link></>}</div>
    {invalid ? <div className="product-subscription" role="alert"><p>{t({ key: "subscription.invalidUrl" })}</p><Button onClick={recover}>{t({ key: "subscription.recover" })}</Button></div> : <SubscriptionPanel key={`${location.key}:${preview.revision}:${state.contextRevision}`} initialPlan={(plan ?? "professional") as PlanId} initialCycle={(cycle ?? "yearly") as BillingCycle}/>}
  </section></SubscriptionEntryContext.Provider>;
}
// 기능 : 이전 안내 경로를 실제 목 구독 설정으로 연결하며 복귀 문맥을 보존한다.
export function SubscriptionRedirect() { const location = useLocation(); return <Navigate replace to={{ pathname: "/app/settings/subscription", search: location.search, hash: location.hash }} state={location.state}/>; }
