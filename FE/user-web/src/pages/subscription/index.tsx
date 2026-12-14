import { Button } from "@/components/ui/button";
import { SettingsNavigation } from "@/features/company-settings";
import { usePreviewEnvironment } from "@/features/preview";
import { SubscriptionEntryContext, SubscriptionPanel, useSubscriptionStore, type BillingCycle, type PlanId, type SubscriptionEntrySource } from "@/features/product-subscription";
import { useLocale } from "@/lib/i18n/use-locale";
import "@/styles/company-settings.css";
import "@/styles/workspace-settings.css";
import "@/styles/product-subscription.css";
import { useEffect, useRef, type MouseEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";

const reserved = ["workspaceId", "userId", "subscriptionId", "requestId", "receiptId", "card", "payment"];

// 기능 : 설정과 가격 화면의 진입 문맥을 검증하고 올바른 작업공간 구독을 표시한다.
export function SubscriptionPage({ entrySource }: { entrySource: SubscriptionEntrySource }) {
  const { t } = useLocale();
  const location = useLocation();
  const navigate = useNavigate();
  const { runtime, state: preview } = usePreviewEnvironment();
  const { store, state } = useSubscriptionStore();
  const params = new URLSearchParams(location.search);
  const plan = params.get("plan"), cycle = params.get("cycle");
  const invalid = reserved.some(key => params.has(key))
    || (plan !== null && !["starter", "professional", "business"].includes(plan))
    || (cycle !== null && !["monthly", "yearly"].includes(cycle))
    || params.getAll("plan").length > 1 || params.getAll("cycle").length > 1;
  const returnEntry = location.state?.productSubscriptionReturn;
  const validEntry = returnEntry?.actorId === preview.session?.id
    && returnEntry?.workspaceId === preview.workspaceId && returnEntry?.pathname === "/preview/subscription";
  const recovery = useRef<Element | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  // 기능 : 명시적으로 복구한 뒤 화면에 보이는 현재 구독 제목으로 소유 초점을 이동한다.
  useEffect(function recoverFocus() {
    if (invalid || !recovery.current) return;
    const origin = recovery.current;
    recovery.current = null;
    const active = document.activeElement;
    if (active === origin || active === document.body || !active?.isConnected) heading.current?.focus();
  }, [invalid]);

  // 기능 : 같은 방문과 작업공간에서 시작한 URL 제어만 허용한다.
  function isCurrent() {
    return entrySource.getKey() === location.key
      && runtime.getSnapshot().revision === preview.revision
      && store.getSnapshot().contextRevision === state.contextRevision;
  }

  // 기능 : 잘못된 대상과 선택을 제거하고 나머지 검색 조건과 복귀 문맥을 보존한다.
  function recover() {
    if (!isCurrent()) return;
    recovery.current = document.activeElement;
    [...reserved, "plan", "cycle"].forEach(key => params.delete(key));
    void navigate({ pathname: "/app/settings/subscription", search: params.toString(), hash: location.hash }, { replace: true, state: location.state });
  }

  // 기능 : 계정이나 이력 항목이 바뀐 뒤 이전 가격 선택 복귀를 차단한다.
  function guardPricingReturn(event: MouseEvent<HTMLAnchorElement>) {
    if (!isCurrent()) event.preventDefault();
  }

  return <SubscriptionEntryContext.Provider value={entrySource}>
    <section className="company-settings workspace-settings">
      <SettingsNavigation/>
      {validEntry && <div className="subscription-page-heading">
        <Link data-return-pricing onClick={guardPricingReturn} to={{
          pathname: "/preview/subscription",
          search: typeof returnEntry.search === "string" ? returnEntry.search : "",
          hash: typeof returnEntry.hash === "string" ? returnEntry.hash : "",
        }} state={returnEntry.state}>{t({ key: "subscription.pricingBack" })}</Link>
      </div>}
      {invalid ? <div className="product-subscription" role="alert">
        <h2>{t({ key: "page.subscription" })}</h2>
        <p>{t({ key: "subscription.invalidUrl" })}</p>
        <Button onClick={recover}>{t({ key: "subscription.recover" })}</Button>
      </div> : <SubscriptionPanel
        key={`${location.key}:${preview.revision}:${state.contextRevision}`}
        heading={heading}
        initialPlan={(plan ?? "professional") as PlanId}
        initialCycle={(cycle ?? "yearly") as BillingCycle}
      />}
    </section>
  </SubscriptionEntryContext.Provider>;
}

// 기능 : 이전 안내 경로에서 검색값과 복귀 문맥을 보존해 실제 목 구독 설정을 연다.
export function SubscriptionRedirect() {
  const location = useLocation();
  return <Navigate replace to={{ pathname: "/app/settings/subscription", search: location.search, hash: location.hash }} state={location.state}/>;
}
