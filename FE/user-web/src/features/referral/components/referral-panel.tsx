import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Check, Copy, Facebook, Linkedin, Twitter, X } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { usePreviewEnvironment } from "@/features/preview";
import { usePublicExperience } from "@/features/public-web";
import { useCompanyNavigationGuard } from "@/features/public-company";
import { ReferralReturnFocus } from "./referral-navigation";
import { useReferral } from "../hooks/use-referral";
// 기능 : 추천 현황·실제 복사 상태·관찰된 공유 UI를 표시하고 미지원 외부 동작은 로컬 안내로 구분한다.
export function ReferralPanel() {
  const flow = useReferral(), location = useLocation(), { state } = usePreviewEnvironment();
  const { scope: affiliateScope } = usePublicExperience();
  const navigate = useNavigate(), claimAffiliateNavigation = useCompanyNavigationGuard();
  const affiliateState = { referralAffiliate: { scope: affiliateScope, actorId: state.session?.id, workspaceId: state.workspaceId, pathname: location.pathname, search: location.search, hash: location.hash, state: location.state } };
  const [boundary, setBoundary] = useState<string | null>(null), [chat, setChat] = useState(true);
  const copyButton = useRef<HTMLButtonElement>(null), heading = useRef<HTMLHeadingElement>(null), input = useRef<HTMLInputElement>(null), composing = useRef(false), retryFocus = useRef(false), copyFocus = useRef(false);
  const busy = flow.query.isFetching;
  // 기능 : 현재 추천 방문에서만 제휴 안내로 한 번 이동하고 수정 키의 독립 링크 동작은 보존한다.
  function openAffiliate(event: MouseEvent<HTMLAnchorElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (claimAffiliateNavigation()) void navigate("/affiliates", { state: affiliateState, flushSync: true });
  }
  // 기능 : 조회 재시도로 사라진 버튼의 초점만 복구하고 사용자가 옮긴 Close 초점은 보존한다.
  useEffect(function restoreReadFocus() { if (!busy && retryFocus.current) { retryFocus.current = false; if (document.activeElement === document.body || !document.activeElement?.isConnected) heading.current?.focus(); } }, [busy]);
  // 기능 : 사라진 재시도 버튼의 초점만 완료 후 복구하고 살아 있는 사용자 초점은 그대로 둔다.
  useEffect(function restoreCopyFocus() { if (flow.status !== "pending" && copyFocus.current) { copyFocus.current = false; if (document.activeElement === document.body || !document.activeElement?.isConnected) copyButton.current?.focus(); } }, [flow.status]);
  // 기능 : 같은 대상 조회를 명시적으로 재시도하고 복구 초점 의도를 남긴다.
  function retryRead() { retryFocus.current = true; void flow.query.refetch(); }
  // 기능 : 조합 중 복사를 막고 실제 버튼 클릭에서만 브라우저 쓰기를 시작한다.
  function copy(event: MouseEvent<HTMLButtonElement>) { if (!composing.current) { event.currentTarget.focus(); copyFocus.current = true; void flow.copy(); } }
  // 기능 : 안내 닫기는 실제 복사 버튼으로 돌아가며 추천 값은 변경하지 않는다.
  function dismiss() { flow.dismiss(); copyButton.current?.focus(); }
  // 기능 : 조합 중 Enter/Space 실행만 막고 일반 키보드 버튼 동작은 보존한다.
  function guardKey(event: KeyboardEvent) { if ((event.key === "Enter" || event.key === " ") && (event.nativeEvent.isComposing || composing.current)) event.preventDefault(); }
  // 기능 : 현재 조합 시작을 화면 입력 수명에만 기록한다.
  function startComposition() { composing.current = true; }
  // 기능 : 조합 완료 후 명시적 버튼 실행을 허용한다.
  function endComposition() { composing.current = false; }
  // 기능 : 미지원 발송/공유/도움말은 실제 진입 버튼을 보존한 로컬 안내만 연다.
  function showBoundary(event: MouseEvent<HTMLButtonElement>, name: string) { if (composing.current) return; event.currentTarget.focus(); setBoundary(name); }
  // 기능 : 경계 닫기는 조합 상태만 폐기하고 URL·현황을 유지한다.
  function closeBoundary() { composing.current = false; setBoundary(null); }
  // 기능 : 수동 복사는 문자열 선택까지만 제공하며 쓰기 성공으로 표시하지 않는다.
  function selectLink() { input.current?.focus(); input.current?.select(); }
  // 기능 : 원본의 가림 카드는 로컬 표시만 닫고 업무 데이터나 복사 안내를 변경하지 않는다.
  function dismissChat() { setChat(false); document.querySelector<HTMLElement>("[data-referral-help]")?.focus(); }
  return <div className="referral-content" onCompositionStart={startComposition} onCompositionEnd={endComposition} onKeyDown={guardKey}>
    <ReferralReturnFocus ready={!busy}/>
    <h1 ref={heading} tabIndex={-1}>Refer your friend and get a free month</h1>
    <p className="referral-intro">Get a free month each time a friend signs up to a paid plan. They’ll get a<br className="referral-wide-break"/> free month too.</p>
    {busy ? <p className="referral-state" role="status">Loading referral information…</p> : flow.query.error ? <div className="referral-state" role="alert"><p>{flow.query.error.message}</p><Button onClick={retryRead}>Retry referral lookup</Button></div> : !flow.query.data ? <div className="referral-state" role="status"><p>No referral information in this local scenario.</p><Button onClick={retryRead}>Reload referral information</Button></div> : <>
      <dl className="referral-stats" data-referral-id={flow.query.data.id}>{[["Invites Sent", flow.query.data.invitesSent], ["Successful Referrals", flow.query.data.successfulReferrals], ["Free Months", flow.query.data.freeMonths]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      <section className="referral-email"><h2><label htmlFor="referral-email">Invite via email</label></h2><div className="referral-input-row"><input id="referral-email" readOnly value="" placeholder="Your friends' emails (separated by commas)" aria-describedby="referral-local-note"/><Button onClick={event => showBoundary(event, "Email invitations")}>Send Invite</Button></div></section>
      <div className="referral-sharing"><section><h2><label htmlFor="referral-link">Copy and share your unique link</label></h2><div className="referral-input-row"><input id="referral-link" ref={input} data-referral-url readOnly value={flow.url} aria-describedby="referral-local-note"/><button type="button" ref={copyButton} data-copy-referral className="referral-copy" aria-label="Copy referral link" aria-busy={flow.status === "pending"} disabled={flow.status === "pending"} onClick={copy}><Copy aria-hidden="true" size={22}/></button></div></section>
      <section><h2>Share on Social</h2><div className="referral-social">{[{ label: "Twitter", Icon: Twitter }, { label: "Facebook", Icon: Facebook }, { label: "LinkedIn", Icon: Linkedin }].map(({ label, Icon }) => <button key={label} type="button" aria-label={`Share on ${label}`} onClick={event => showBoundary(event, `${label} sharing`)}><Icon size={24} aria-hidden="true"/></button>)}</div></section></div>
      {flow.status === "pending" && <p className="referral-copy-pending" role="status">Copying link…</p>}
      <aside className="referral-affiliate"><strong>Earn money through our affiliate program.</strong><Link data-referral-affiliate to="/affiliates" state={affiliateState} onClick={openAffiliate}>Learn More</Link></aside>
      <p id="referral-local-note" className="referral-local-note">Local preview. The historical offer is display only. Email and social sending are unavailable; copying does not create an invite, reward or subscription change.</p>
      {flow.status === "success" && <div className="referral-toast" role="status"><Check aria-hidden="true"/><span>Your link has been copied.</span><button aria-label="Dismiss copy confirmation" onClick={dismiss}><X aria-hidden="true"/></button></div>}
      {flow.error && <div className="referral-toast referral-copy-error" role="alert"><p>{flow.error}</p><Button onClick={copy}>Retry copy</Button><button onClick={selectLink}>Select link</button><button aria-label="Dismiss copy error" onClick={dismiss}><X aria-hidden="true"/></button></div>}
    </>}
    {chat && <aside className="referral-chat" aria-label="Historical help message"><button aria-label="Dismiss historical help message" onClick={dismissChat}><X size={14} aria-hidden="true"/></button><p><span aria-hidden="true">L</span> Laure from Bonsai</p><p>Add your Contact form in your website It's the perfect way to capture your leads from your...</p><small>Static preview · no live chat</small></aside>}
    <button type="button" data-referral-help className="referral-help" aria-label="Referral help" onClick={event => showBoundary(event, "Referral help")}>?</button>
    {boundary && <Dialog title={boundary} onClose={closeBoundary}><p>This local preview supports referral link copying only. No invitation, social post, support request or reward has been created.</p><Button onClick={closeBoundary}>Back to referral link</Button></Dialog>}
  </div>;
}
