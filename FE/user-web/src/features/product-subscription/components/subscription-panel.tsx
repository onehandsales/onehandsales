import { useCancellation } from "../hooks/use-cancellation";
import { CancellationDialog } from "./cancellation-dialog";
import { cancellationDate } from "../model/cancellation";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import { LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { invitationAccess, usePreviewEnvironment } from "@/features/preview";
import { useSubscriptionStore } from "../data/subscription-context";
import { useSubscription } from "../hooks/use-subscription";
import { planChoices, subscriptionMoney, subscriptionScenarios, type BillingCycle, type PlanId, type SubscriptionReceipt, type SubscriptionScenario } from "../model/subscription";
import { SubscriptionCheckout } from "./subscription-checkout";

// 기능 : 저장 구독·영수증 재조회와 가입·기간 말 해지 예약을 연결하고 플랜 변경/추가 상품은 실행 경계로 남긴다.
export function SubscriptionPanel({ initialPlan, initialCycle }: { initialPlan: PlanId; initialCycle: BillingCycle }) {
  const location = useLocation(), { state: preview } = usePreviewEnvironment(), { store, state } = useSubscriptionStore(), flow = useSubscription(initialPlan, initialCycle);
  const [boundary, setBoundary] = useState<string | null>(null), [receipt, setReceipt] = useState<SubscriptionReceipt | null>(null);
  const heading = useRef<HTMLHeadingElement>(null), focusAfterRead = useRef(false), previousStep = useRef(flow.step);
  const read = flow.query.data, loading = flow.query.isPending || flow.query.isFetching, denied = !!invitationAccess(preview) || preview.scenario === "denied" || state.scenario === "denied";
  const cancellation = useCancellation(read, flow.acceptRead, refreshSubscription);
  const previousCancellationStep = useRef(cancellation.step);
  const canWrite = preview.session?.role === "owner" && !denied;
  // 기능 : 완료/저장 후 취소로 진입 버튼이 사라진 경우에만 제목 또는 재조회 후 복구를 예약한다.
  useEffect(function restoreAfterCheckout() {
    const closed = (previousStep.current !== "closed" && flow.step === "closed") || (previousCancellationStep.current !== "closed" && cancellation.step === "closed"); previousStep.current = flow.step; previousCancellationStep.current = cancellation.step;
    if (closed && (document.activeElement === document.body || !document.activeElement?.isConnected)) { if (loading) focusAfterRead.current = true; else heading.current?.focus(); }
  }, [flow.step, cancellation.step, loading]);
  // 기능 : 재조회 버튼이 사라져 유실된 초점만 복귀하고 사용자가 이동한 초점은 보존한다.
  useEffect(function restoreReadFocus() { if (!loading && focusAfterRead.current) { focusAfterRead.current = false; if (document.activeElement === document.body || !document.activeElement?.isConnected) heading.current?.focus(); } }, [loading]);
  // 기능 : 명시적 재조회에서만 완료 뒤 초점 복구 의도를 설정한다.
  function retry() { focusAfterRead.current = true; void flow.query.refetch(); }
  // 기능 : 성공 안내 닫기는 저장값을 변경하지 않고 제목으로 초점을 돌린다.
  function dismissSuccess() { flow.setSuccess(null); heading.current?.focus(); }
  // 기능 : 저장 후 모달 취소에서는 저장본만 재조회하며 새 명령을 실행하지 않는다.
  function refreshSubscription() { void flow.query.refetch(); }
  // 기능 : 실제 해지 진입 버튼을 복귀 초점으로 고정하고 현재 구독의 안내 단계만 연다.
  function openCancellation(event: MouseEvent<HTMLButtonElement>) { if (cancellation.step !== "closed") return; event.currentTarget.focus(); flow.setSuccess(null); cancellation.open(); }
  // 기능 : 후속 응답은 실제 진입 버튼에 복귀하며 가입 안내와 독립적인 저장본을 사용한다.
  function openCancellationFeedback(event: MouseEvent<HTMLButtonElement>) { if (cancellation.step !== "closed") return; event.currentTarget.focus(); flow.setSuccess(null); cancellation.openFeedback(); }
  // 기능 : 예약 안내 닫기는 예약을 유지하고 현재 설정 제목으로 초점을 복귀한다.
  function dismissCancellationNotice() { cancellation.setNotice(null); heading.current?.focus(); }
  const saved = read?.subscription;
  return <div className="product-subscription" data-subscription-workspace={preview.workspaceId}>
    <h2 ref={heading} tabIndex={-1}>Current Subscription</h2>
    {loading ? <p role="status">Loading subscription…</p> : flow.query.error ? <div role="alert"><p>{flow.query.error.message}</p>{!denied && <Button data-retry-subscription onClick={retry}>Retry subscription lookup</Button>}</div> : saved ? <>
      <section className="subscription-current" data-subscription-id={saved.id}>
        <header><h3>Starter {!read?.cancellation && <button className="subscription-text-link" onClick={() => setBoundary("Upgrade to Professional")}>Upgrade to Professional</button>}</h3><span>{subscriptionMoney(saved.totalMinor)} {saved.cycle}</span></header>
        <div><h3>{saved.cycle === "monthly" ? "Monthly" : "Yearly"} Subscription <strong>{subscriptionMoney(saved.totalMinor)}</strong></h3>
          {read?.cancellation ? <div data-cancellation-id={read.cancellation.id}>
            <p>You've canceled your subscription and it will end after the current billing period on <strong><time dateTime={read.cancellation.endsAt}>{cancellationDate(read.cancellation.endsAt)}</time></strong>. To stop your subscription from canceling, <button className="subscription-text-link" onClick={() => setBoundary("Withdraw scheduled cancellation")}>click here</button>.</p>
            <p className="subscription-mock-note">Local schedule · {read.cancellation.id}. Current plan retained; no real cancellation or access revocation.</p>
            <button className="subscription-text-link" data-open-cancellation-feedback disabled={!canWrite} onClick={openCancellationFeedback}>Cancellation feedback</button>
            {read.feedback && <p className="subscription-mock-note" data-feedback-id={read.feedback.id}>Local feedback saved · {read.feedback.id}</p>}
          </div> : <>
            <p>Next mock period: <time>{saved.periodEnd}</time> · Virtual card. No future charge is scheduled.</p>
            <p>You can <button className="subscription-text-link" onClick={() => setBoundary("Payment methods")}>manage your payment methods</button>, <button className="subscription-text-link" onClick={() => setBoundary("Upgrade plans")}>upgrade plans</button> or <button data-open-cancellation disabled={!canWrite} className="subscription-text-link" onClick={openCancellation}>cancel your subscription</button>.</p>
            <p>Want to change your billing cycle? <button className="subscription-text-link" onClick={() => setBoundary("Change billing cycle")}>Switch to {saved.cycle === "monthly" ? "yearly" : "monthly"} plan</button></p>
          </>}
          <p className="subscription-mock-note">Local subscription · {saved.status} · {saved.id}. {saved.currency} · {saved.priceVersion}. No payment or product entitlement changed.</p>
        </div>
      </section>
    </> : <section className="subscription-trial">
      <div className="subscription-documents" aria-hidden="true"><span>Proposal</span><span>Contract</span><span>Invoice <LockKeyhole size={48}/></span></div>
      <div><h3>Your free trial has ended</h3><p>Keep your business running smoothly by upgrading to a paid plan.</p><Button data-open-subscription disabled={!canWrite} onClick={flow.open}>Choose Plan</Button><p className="subscription-mock-note">Local trial-ended scenario. Existing workspace features remain available.</p><button className="subscription-text-link" onClick={() => setBoundary("Contact Support")}>Contact Support</button></div>
    </section>}
    {!loading && !flow.query.error && <>
      {!canWrite && <p>Read-only subscription preview. Only the workspace owner can confirm a mock subscription.</p>}
      <h2>Subscription Plans</h2><div className="subscription-offers">{planChoices.map(plan => <section key={plan.id}><h3>{plan.name}</h3><p className="subscription-offer-price">${plan.monthly}<small> per month</small></p><hr/><ul>{plan.features.map(feature => <li key={feature}>✓ {feature}</li>)}</ul><Button disabled={!!saved && plan.id === "starter"} variant={plan.id === "starter" ? "secondary" : "primary"} onClick={() => setBoundary(`${plan.name} plan`)}>{saved && plan.id === "starter" ? "Current Plan" : "Plan details"}</Button></section>)}</div>
      <section className="subscription-addon"><div><h3>Bonsai Tax</h3><p className="subscription-offer-price">$10<small> per month</small></p><Button onClick={() => setBoundary("Bonsai Tax")}>Start Free Trial</Button></div><ul><li>Auto-import expenses from 5,000+ credit cards and banks.</li><li>Find tax deductions automatically to save hundreds a year.</li><li>Quarterly estimated tax and annual filing reminders.</li><li>Schedule C download and a secure accountant-only link.</li></ul></section>
      <section className="subscription-addon"><div><h3>Team Seat</h3><p className="subscription-offer-price">$10<small> per month</small></p><Button onClick={() => setBoundary("Team Seat")}>Invite Member</Button></div><ul><li>Collaborate on projects and tasks</li><li>Track your team’s time and workload</li><li>Manage team access to client details and documents</li><li>Allow members to send proposals, contracts and invoices</li></ul></section>
      <h2>Subscription Receipts</h2>{read?.receipts.length ? <div className="subscription-receipts">{read.receipts.map(item => <button key={item.id} data-receipt-id={item.id} onClick={() => setReceipt(item)}><span>{item.periodStart} – {item.periodEnd}</span><span>{subscriptionMoney(item.totalMinor)} Invoice</span><span>Plan</span></button>)}</div> : <p>No local subscription receipts.</p>}
    </>}
    {flow.success && <div className="subscription-success" role="status">Your subscription has been updated! <span>Local mock saved and reloaded · {flow.success}</span><button aria-label="Dismiss subscription notice" onClick={dismissSuccess}>×</button></div>}
    {cancellation.notice && cancellation.step === "closed" && <div className="subscription-success" data-cancellation-notice role="status">Your subscription will be canceled at the end of the billing cycle.<span>Local schedule saved and reloaded · {cancellation.notice}</span><button aria-label="Dismiss cancellation notice" onClick={dismissCancellationNotice}>×</button></div>}
    <details className="company-tools"><summary>Local subscription scenarios</summary><label>Subscription scenario<select data-subscription-scenario value={state.scenario} onChange={event => store.setScenario(event.target.value as SubscriptionScenario)}>{subscriptionScenarios.map(value => <option key={value}>{value}</option>)}</select></label><p>UTC clock: 2024-02-08T12:00:00Z. Historical USD prices. Memory only; refresh, new tab or Reset clears these records.</p></details>
    {flow.step !== "closed" && <SubscriptionCheckout flow={flow}/>}
    {cancellation.step !== "closed" && <CancellationDialog flow={cancellation}/>}
    {boundary && <Dialog title={boundary} onClose={() => setBoundary(null)}><p>This preview does not execute plan changes, cancellation withdrawal, promotions, paid seats, add-ons or external support. The current subscription and total are unchanged.</p>{boundary === "Team Seat" && <Link to={{ pathname: "/app/settings/team", search: location.search, hash: location.hash }} state={location.state}>Open existing team settings</Link>}<Button variant="secondary" onClick={() => setBoundary(null)}>Close</Button></Dialog>}
    {receipt && <Dialog className="subscription-receipt" title="Subscription receipt · local mock" onClose={() => setReceipt(null)}><dl className="subscription-receipt-detail"><dt>Receipt</dt><dd>{receipt.id}</dd><dt>Subscription</dt><dd>{receipt.subscriptionId}</dd><dt>Request</dt><dd>{receipt.requestId}</dd><dt>Recorded at (UTC)</dt><dd>{receipt.createdAt}</dd><dt>Period</dt><dd>{receipt.periodStart} – {receipt.periodEnd}</dd><dt>Amount</dt><dd>{subscriptionMoney(receipt.totalMinor)} {receipt.currency}</dd><dt>Status</dt><dd>{receipt.status}</dd></dl><p>Read-only local record. No payment approval, PDF generation or file download is performed.</p><Button variant="secondary" onClick={() => setReceipt(null)}>Close receipt</Button></Dialog>}
  </div>;
}
