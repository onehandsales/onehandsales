import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { invitationAccess,usePreviewEnvironment } from "@/features/preview";
import { ArrowRight, CreditCard, ReceiptText } from "lucide-react";
import { useLocale } from "@/lib/i18n/use-locale";
import { useEffect,useRef,useState,type MouseEvent,type RefObject } from "react";
import { Link,useLocation } from "react-router-dom";
import { useSubscriptionStore } from "../data/subscription-context";
import { useCancellation } from "../hooks/use-cancellation";
import { useSubscription } from "../hooks/use-subscription";
import { subscriptionDate, subscriptionError, subscriptionFeature } from "../model/subscription-copy";
import { planChoices,subscriptionMoney,subscriptionPlanFeatures,type BillingCycle,type PlanId,type SubscriptionReceipt } from "../model/subscription";
import { CancellationDialog } from "./cancellation-dialog";
import { SubscriptionCheckout } from "./subscription-checkout";

type Boundary = "upgrade" | "withdraw" | "paymentMethods" | "upgradePlans" | "switchMonth" | "switchYear" | "support" | "seat" | "tax" | PlanId;

// 기능 : 저장 구독·영수증 재조회와 가입·기간 말 해지 예약을 연결하고 플랜 변경/추가 상품은 실행 경계로 남긴다.
export function SubscriptionPanel({ initialPlan, initialCycle, heading }: { initialPlan: PlanId; initialCycle: BillingCycle; heading: RefObject<HTMLHeadingElement | null> }) {
  const { locale, t } = useLocale();
  const location = useLocation(), { state: preview } = usePreviewEnvironment(), { state } = useSubscriptionStore(), flow = useSubscription(initialPlan, initialCycle);
  const [boundary, setBoundary] = useState<Boundary | null>(null), auxiliary = useRef(0), [receipt, setReceipt] = useState<SubscriptionReceipt | null>(null);
  const root = useRef<HTMLDivElement>(null), focusAfterRead = useRef(false), receiptFocus = useRef<string | null>(null), previousStep = useRef(flow.step);
  const read = flow.query.data, loading = flow.query.isPending || flow.query.isFetching, denied = !!invitationAccess(preview) || preview.scenario === "denied" || state.scenario === "denied";
  const cancellation = useCancellation(read, flow.acceptRead, refreshSubscription, flow);
  const auxiliaryTicket = auxiliary.current, auxiliaryVisit = useRef(flow.entry.key);
  const previousCancellationStep = useRef(cancellation.step);
  const canWrite = preview.session?.role === "owner" && !denied;
  // 기능 : 렌더 전 이탈 후 같은 이력 복귀에서도 보조 창과 예약 초점을 폐기한다.
  useEffect(function clearAuxiliaryVisit() {
    if (auxiliaryVisit.current === flow.entry.key) return;
    auxiliaryVisit.current = flow.entry.key; auxiliary.current++; setBoundary(null); setReceipt(null); focusAfterRead.current = false; receiptFocus.current = null;
  }, [flow.entry.key]);
  // 기능 : 완료/저장 후 취소로 진입 버튼이 사라진 경우에만 제목 또는 재조회 후 복구를 예약한다.
  useEffect(function restoreAfterCheckout() {
    const closed = (previousStep.current !== "closed" && flow.step === "closed") || (previousCancellationStep.current !== "closed" && cancellation.step === "closed"); previousStep.current = flow.step; previousCancellationStep.current = cancellation.step;
    if (flow.entry.isCurrent() && closed && (document.activeElement === document.body || !document.activeElement?.isConnected)) { if (loading) focusAfterRead.current = true; else heading.current?.focus(); }
  }, [flow.step, cancellation.step, loading, flow.entry, heading]);
  // 기능 : 조회 뒤 현재 영수증 행·Retry·제목 중 유효한 복귀점으로 유실된 소유 초점만 돌린다.
  useEffect(function restoreReadFocus() {
    if (!flow.entry.isCurrent() || loading || !focusAfterRead.current) return;
    focusAfterRead.current = false; const id = receiptFocus.current; receiptFocus.current = null;
    if (document.activeElement !== document.body && document.activeElement?.isConnected) return;
    const row = id ? Array.from(root.current?.querySelectorAll<HTMLButtonElement>("[data-receipt-id]") ?? []).find(item => item.dataset.receiptId === id) : null;
    (flow.query.error ? root.current?.querySelector<HTMLElement>("[data-retry-subscription]") ?? heading.current : row ?? heading.current)?.focus();
  }, [loading, flow.entry, flow.query.error, boundary, receipt, heading]);
  // 기능 : 독립 저장 publish는 열린 초안을 유지하고 실행 중이 아닐 때 저장본만 다시 읽는다.
  useEffect(function refreshPublishedRead() {
    if (!loading && !flow.query.error && read && read.readVersion !== state.version && !["verifying", "saving", "reloading", "reload-error"].includes(flow.step) && !["saving", "reloading", "reload-error", "feedback-saving", "feedback-reloading", "feedback-reload-error"].includes(cancellation.step)) flow.refresh();
  }, [state.version, read, loading, flow, cancellation.step]);
  // 기능 : 명시적 재조회에서만 완료 뒤 초점 복구 의도를 설정한다.
  function retry() { if (flow.retry()) focusAfterRead.current = true; }
  // 기능 : 성공 안내 닫기는 저장값을 변경하지 않고 제목으로 초점을 돌린다.
  function dismissSuccess() { if (!flow.isCurrent()) return; const owned = document.activeElement?.closest(".subscription-success"); flow.setSuccess(null); if (owned) heading.current?.focus(); }
  // 기능 : 저장 후 모달 취소에서는 저장본만 재조회하며 새 명령을 실행하지 않는다.
  function refreshSubscription() { flow.refresh(); }
  // 기능 : 현재 가입 진입 버튼을 실제 모달 복귀점으로 고정하고 현재 미가입 조회에서만 연다.
  function openCheckout(event: MouseEvent<HTMLButtonElement>) { if (!flow.isCurrent() || !flow.canWrite() || flow.step !== "closed" || read?.subscription || boundary || receipt) return; event.currentTarget.focus(); flow.open(); }
  // 기능 : 실제 해지 진입 버튼을 복귀 초점으로 고정하고 현재 구독의 안내 단계만 연다.
  function openCancellation(event: MouseEvent<HTMLButtonElement>) { if (!flow.isReady() || !flow.canWrite() || !cancellation.isCurrent() || cancellation.step !== "closed") return; event.currentTarget.focus(); flow.setSuccess(null); cancellation.open(); }
  // 기능 : 후속 응답은 실제 진입 버튼에 복귀하며 가입 안내와 독립적인 저장본을 사용한다.
  function openCancellationFeedback(event: MouseEvent<HTMLButtonElement>) { if (!flow.isReady() || !flow.canWrite() || !cancellation.isCurrent() || cancellation.step !== "closed") return; event.currentTarget.focus(); flow.setSuccess(null); cancellation.openFeedback(); }
  // 기능 : 예약 안내 닫기는 예약을 유지하고 현재 설정 제목으로 초점을 복귀한다.
  function dismissCancellationNotice() { if (!cancellation.isCurrent()) return; const owned = document.activeElement?.closest("[data-cancellation-notice]"); cancellation.setNotice(null); if (owned) heading.current?.focus(); }
  // 기능 : 현재 조회와 모달 수명에서만 안내를 열고 실제 진입 버튼을 복귀점으로 고정한다.
  function openBoundary(value: Boundary, trigger: HTMLButtonElement) { if (!flow.isCurrent() || !flow.isReady() || auxiliaryTicket !== auxiliary.current || boundary || receipt) return; trigger.focus(); auxiliary.current++; setBoundary(value); }
  // 기능 : 현재 조회의 영수증을 읽기 전용으로 열고 실제 같은 행을 복귀점으로 고정한다.
  function openReceipt(value: SubscriptionReceipt, trigger: HTMLButtonElement) { if (!flow.isCurrent() || !flow.isReady() || auxiliaryTicket !== auxiliary.current || boundary || receipt || !read?.receipts.some(item => item.id === value.id)) return; trigger.focus(); auxiliary.current++; setReceipt(value); }
  // 기능 : 현재 보조 창만 닫고 조회로 사라진 진입점의 소유 초점은 같은 결과 재조회 뒤 복구한다.
  function closeAuxiliary() {
    if (!flow.entry.isCurrent() || auxiliaryTicket !== auxiliary.current) return;
    const active = document.activeElement;
    if (!flow.isReady() && (active === document.body || !!root.current?.querySelector("dialog")?.contains(active))) { focusAfterRead.current = true; receiptFocus.current = receipt?.id ?? null; }
    auxiliary.current++; setBoundary(null); setReceipt(null);
  }
  const saved = read?.subscription;
  const scheduled = read?.cancellation;
  const planName = planChoices.find(plan => plan.id === saved?.planId)?.name;
  const ending = scheduled?.endsAt ?? saved?.periodEnd;
  const otherCycle = saved?.cycle === "yearly" ? "switchMonth" : "switchYear";
  const boundaryPlan = planChoices.find(plan => plan.id === boundary);
  const boundaryTitle = boundaryPlan
    ? t({ key: "subscription.planDetails", values: { plan: boundaryPlan.name } })
    : boundary && boundary !== "starter" && boundary !== "professional" && boundary !== "business"
      ? t({ key: `subscription.${boundary}` })
      : "";
  return <div ref={root} className="product-subscription" data-subscription-workspace={preview.workspaceId}>
    <h2 ref={heading} tabIndex={-1}>{t({ key: "subscription.current" })}</h2>
    {loading ? <p className="subscription-surface" role="status">{t({ key: "subscription.loading" })}</p>
      : flow.query.error ? <div className="subscription-surface" role="alert">
        <p>{subscriptionError(flow.query.error.message, t)}</p>
        {!denied && <Button data-retry-subscription onClick={retry}>{t({ key: "subscription.readRetry" })}</Button>}
      </div>
      : saved ? <section className="subscription-surface subscription-current" data-subscription-id={saved.id} data-cancellation-id={scheduled?.id}>
        <header>
          <CreditCard aria-hidden="true" size={24}/>
          <h3>{planName}</h3>
          <span className="subscription-status" data-scheduled={!!scheduled}>{t({ key: scheduled ? "subscription.scheduled" : "subscription.active" })}</span>
        </header>
        <dl className="subscription-facts">
          <div><dt>{t({ key: "subscription.currentAmount" })}</dt><dd>{subscriptionMoney(saved.totalMinor)} {saved.currency}</dd></div>
          <div><dt>{t({ key: "subscription.cycleLabel" })}</dt><dd>{t({ key: `subscription.${saved.cycle}` })}</dd></div>
          <div><dt>{t({ key: scheduled ? "subscription.end" : "subscription.next" })}</dt><dd>{ending && <time dateTime={ending}>{subscriptionDate(ending, locale)}</time>}</dd></div>
        </dl>
        {scheduled ? <div className="subscription-actions">
          <Button variant="secondary" onClick={event => openBoundary("withdraw", event.currentTarget)}>{t({ key: "subscription.withdraw" })}</Button>
          <Button variant="secondary" data-open-cancellation-feedback data-feedback-id={read.feedback?.id} disabled={!canWrite} onClick={openCancellationFeedback}>{t({ key: "subscription.feedback" })}</Button>
        </div> : <div className="subscription-actions">
          <Button variant="secondary" onClick={event => openBoundary("paymentMethods", event.currentTarget)}>{t({ key: "subscription.paymentMethods" })}</Button>
          <Button variant="secondary" onClick={event => openBoundary("upgrade", event.currentTarget)}>{t({ key: "subscription.upgrade" })}</Button>
          <Button variant="secondary" onClick={event => openBoundary("upgradePlans", event.currentTarget)}>{t({ key: "subscription.upgradePlans" })}</Button>
          <Button variant="secondary" onClick={event => openBoundary(otherCycle, event.currentTarget)}>{t({ key: `subscription.${otherCycle}` })}</Button>
          <Button variant="secondary" data-open-cancellation disabled={!canWrite} onClick={openCancellation}>{t({ key: "subscription.openCancel" })}</Button>
        </div>}
      </section> : <section className="subscription-surface subscription-trial">
        <div><h3>{t({ key: "subscription.trial" })}</h3><p>{t({ key: "subscription.trialDescription" })}</p></div>
        <div className="subscription-actions">
          <Button data-open-subscription disabled={!canWrite} onClick={openCheckout}>{t({ key: "subscription.choosePlan" })}<ArrowRight size={18} aria-hidden="true"/></Button>
          <Button variant="secondary" data-subscription-support onClick={event => openBoundary("support", event.currentTarget)}>{t({ key: "subscription.support" })}</Button>
        </div>
      </section>}
    {!loading && !flow.query.error && <>
      {!canWrite && <p className="subscription-access" role="status">{t({ key: "subscription.ownerOnly" })}</p>}
      <h2>{t({ key: "subscription.receipts" })}</h2>
      <div className="subscription-surface subscription-receipts">
        {read?.receipts.length ? read.receipts.map(item =>
          <button type="button" key={item.id} data-receipt-id={item.id} onClick={event => openReceipt(item, event.currentTarget)}>
            <ReceiptText size={20} aria-hidden="true"/>
            <span><strong>{subscriptionMoney(item.totalMinor)} {item.currency}</strong><small>{subscriptionDate(item.periodStart, locale)} – {subscriptionDate(item.periodEnd, locale)}</small></span>
            <ArrowRight size={18} aria-hidden="true"/>
          </button>
        ) : <p>{t({ key: "subscription.emptyReceipts" })}</p>}
      </div>
      <h2>{t({ key: "subscription.plans" })}</h2>
      <div className="subscription-offers">{planChoices.map(plan =>
        <section className="subscription-surface" key={plan.id}>
          <h3>{plan.name}</h3>
          <p className="subscription-price">{t({ key: "subscription.perMonth", values: { amount: "$" + plan.monthly } })}</p>
          <ul>{subscriptionPlanFeatures[plan.id].map(feature => <li key={feature}>{subscriptionFeature(feature, t)}</li>)}</ul>
          <Button disabled={saved?.planId === plan.id} variant="secondary" onClick={event => openBoundary(plan.id, event.currentTarget)}>
            {t({ key: saved?.planId === plan.id ? "subscription.currentPlan" : "subscription.details" })}
          </Button>
        </section>
      )}</div>
      <div className="subscription-addons">{(["tax", "seat"] as const).map(addon =>
        <section className="subscription-surface" key={addon}>
          <h3>{t({ key: `subscription.${addon}` })}</h3>
          <p className="subscription-price">{t({ key: "subscription.perMonth", values: { amount: "$10" } })}</p>
          <ul>{([1, 2, 3, 4] as const).map(item => <li key={item}>{t({ key: `subscription.${addon}${item}` })}</li>)}</ul>
          <Button variant="secondary" onClick={event => openBoundary(addon, event.currentTarget)}>{t({ key: addon === "tax" ? "subscription.startTrial" : "subscription.inviteMember" })}</Button>
        </section>
      )}</div>
    </>}
    {flow.success && <div className="subscription-success" role="status">{t({ key: "subscription.success" })}<button type="button" aria-label={t({ key: "subscription.dismiss" })} onClick={dismissSuccess}>×</button></div>}
    {cancellation.notice && cancellation.step === "closed" && <div className="subscription-success" data-cancellation-notice role="status">{t({ key: "subscription.cancelSuccess" })}<button type="button" aria-label={t({ key: "subscription.dismissCancellation" })} onClick={dismissCancellationNotice}>×</button></div>}

    {flow.step !== "closed" && <SubscriptionCheckout flow={flow}/>}
    {cancellation.step !== "closed" && <CancellationDialog flow={cancellation} periodEnd={saved?.periodEnd}/>}
    {boundary && <Dialog title={boundaryTitle} onClose={closeAuxiliary} canRestoreFocus={flow.entry.isCurrent} footer={<Button variant="secondary" onClick={closeAuxiliary}>{t({ key: "subscription.close" })}</Button>}>
      <p>{t({ key: "subscription.unavailable" })}</p>
      {boundary === "seat" && <Link to={{ pathname: "/app/settings/team", search: location.search, hash: location.hash }} state={location.state}>{t({ key: "subscription.teamSettings" })}</Link>}
    </Dialog>}
    {receipt && <Dialog className="subscription-receipt" title={t({ key: "subscription.receipt" })} onClose={closeAuxiliary} canRestoreFocus={flow.entry.isCurrent} footer={<Button variant="secondary" onClick={closeAuxiliary}>{t({ key: "subscription.closeReceipt" })}</Button>}>
      <dl className="subscription-receipt-detail" data-request-id={receipt.requestId}>
        <dt>{t({ key: "subscription.date" })}</dt><dd>{subscriptionDate(receipt.createdAt, locale)}</dd>
        <dt>{t({ key: "subscription.period" })}</dt><dd>{subscriptionDate(receipt.periodStart, locale)} – {subscriptionDate(receipt.periodEnd, locale)}</dd>
        <dt>{t({ key: "subscription.amount" })}</dt><dd>{subscriptionMoney(receipt.totalMinor)} {receipt.currency}</dd>
        <dt>{t({ key: "subscription.status" })}</dt><dd>{t({ key: "subscription.recorded" })}</dd>
      </dl>
    </Dialog>}
  </div>;
}
