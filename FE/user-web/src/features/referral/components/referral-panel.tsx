import { useEffect, useRef, useState, type MouseEvent, type CompositionEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Check, Copy, Facebook, Linkedin, Twitter, X } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { usePreviewEnvironment, type PreviewVisit } from "@/features/preview";
import { usePublicExperience } from "@/features/public-web";
import { useCompanyNavigationGuard } from "@/features/public-company";
import { ReferralReturnFocus } from "./referral-navigation";
import { useInteractionComposition } from "@/lib/use-interaction-composition";
import { useReferral } from "../hooks/use-referral";
// 기능 : 공유 안내의 조합과 닫기를 해당 모달에 격리해 상위 복사·이동을 실행하지 않는다.
function ReferralBoundary({ name, visit, onClose, isCurrent }: { name: string; visit: PreviewVisit; onClose: () => void; isCurrent: () => boolean }) {
  const composition = useInteractionComposition(visit.key, isCurrent);
  // 기능 : 명시 닫기·Escape는 현재 안내의 조합과 예약만 폐기한다.
  function close() { if (!isCurrent()) return; composition.clear(); onClose(); }
  // 기능 : 종료 확정 키의 Back 실행만 막고 일반 버튼 Enter는 유지한다.
  function back() { if (!composition.blocked()) close(); }
  // 기능 : 모달 조합 시작을 상위 복사·화면 이동에 전달하지 않는다.
  function start(event: CompositionEvent) { event.stopPropagation(); composition.start(); }
  // 기능 : 모달 조합 종료와 같은 처리 구간의 확정 키를 보호한다.
  function end(event: CompositionEvent) { event.stopPropagation(); composition.end(); }
  return <div onCompositionStart={start} onCompositionEnd={end} onKeyDown={composition.guard}>
    <Dialog title={name} onClose={close} canRestoreFocus={visit.isCurrent}><p>This local preview supports referral link copying only. No invitation, social post, support request or reward has been created.</p><Button onClick={back}>Back to referral link</Button></Dialog>
  </div>;
}
// 기능 : 현재 추천과 복사 결과·읽기 전용 안내를 방문 및 실제 클릭 진입점에 연결한다.
export function ReferralPanel({ visit, onModalChange }: { visit: PreviewVisit; onModalChange: (open: boolean) => void }) {
  const flow = useReferral(visit), location = useLocation(), { state } = usePreviewEnvironment();
  const { scope: affiliateScope } = usePublicExperience();
  const navigate = useNavigate(), claimAffiliateNavigation = useCompanyNavigationGuard();
  const affiliateState = { referralAffiliate: { scope: affiliateScope, actorId: state.session?.id, workspaceId: state.workspaceId, pathname: location.pathname, search: location.search, hash: location.hash, state: location.state } };
  const [boundary, setBoundary] = useState<{ name: string; id: number; readId: number } | null>(null), [chat, setChat] = useState(true);
  const boundaryRef = useRef(boundary), boundarySequence = useRef(0);
  const copyButton = useRef<HTMLButtonElement>(null), heading = useRef<HTMLHeadingElement>(null), input = useRef<HTMLInputElement>(null), retryFocus = useRef(false), copyFocus = useRef(false);
  const composition = useInteractionComposition(visit.key + ":" + flow.readId, flow.isCurrentRead), busy = flow.query.isFetching;
  // 기능 : 현재 조회에서만 제휴 안내로 한 번 이동하며 수정 키의 링크 동작은 보존한다.
  function openAffiliate(event: MouseEvent<HTMLAnchorElement>) {
    if (!flow.canRead() || composition.blocked() || boundaryRef.current) { event.preventDefault(); return; }
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault(); if (claimAffiliateNavigation()) void navigate("/affiliates", { state: affiliateState, flushSync: true });
  }
  // 기능 : 재조회가 시작되면 과거 자료의 모달·조합 상태를 폐기한다.
  useEffect(function clearReadBoundary() {
    boundaryRef.current = null; setBoundary(null); onModalChange(false);
    // 기능 : 제거되는 안내의 화면 종료 잠금만 해제하며 새 방문은 부모의 방문 검사로 보호한다.
    return function disposeBoundary() { onModalChange(false); };
  }, [flow.readId, onModalChange]);
  // 기능 : 현재 재시도로 사라진 버튼의 소유 초점만 복구한다.
  useEffect(function restoreReadFocus() { if (!busy && retryFocus.current) { retryFocus.current = false; if (visit.isCurrent() && (document.activeElement === document.body || !document.activeElement?.isConnected)) heading.current?.focus(); } }, [busy, visit]);
  // 기능 : 복사 완료 시 사라진 Retry의 초점만 복구하고 외부 초점은 보존한다.
  useEffect(function restoreCopyFocus() { if (flow.status !== "pending" && copyFocus.current) { copyFocus.current = false; if (visit.isCurrent() && (document.activeElement === document.body || !document.activeElement?.isConnected)) copyButton.current?.focus(); } }, [flow.status, visit]);
  // 기능 : 실제 실패 조회의 재시도에서만 소유 초점 의도를 남긴다.
  function retryRead(event: MouseEvent<HTMLButtonElement>) { if (composition.blocked()) return; const owned = document.activeElement === event.currentTarget || document.activeElement === document.body; if (flow.retry()) retryFocus.current = owned; }
  // 기능 : 빈 표본은 실패 Retry와 구분하여 같은 대상만 다시 읽는다.
  function reload(event: MouseEvent<HTMLButtonElement>) { if (composition.blocked()) return; const owned = document.activeElement === event.currentTarget || document.activeElement === document.body; if (flow.reload()) retryFocus.current = owned; }
  // 기능 : 유효한 현재 복사만 시작하며 이탈한 제어는 초점도 이동시키지 않는다.
  function copy(event: MouseEvent<HTMLButtonElement>) { if (!flow.canCopy() || composition.blocked() || boundaryRef.current) return; event.currentTarget.focus(); copyFocus.current = true; void flow.copy(); }
  // 기능 : 현재 안내 닫기의 소유 초점만 복사 버튼으로 복구한다.
  function dismiss(event: MouseEvent<HTMLButtonElement>) { const owned = document.activeElement === event.currentTarget || document.activeElement === document.body || !!event.currentTarget.closest(".referral-content")?.contains(document.activeElement); if (flow.dismiss() && owned) copyButton.current?.focus(); }
  // 기능 : 최초 클릭한 안내를 동기 고정해 중복 Open과 오래된 자료의 제어를 거부한다.
  function showBoundary(event: MouseEvent<HTMLButtonElement>, name: string) { if (!flow.canRead() || composition.blocked() || boundaryRef.current) return; event.currentTarget.focus(); const next = { name, id: ++boundarySequence.current, readId: flow.readId }; boundaryRef.current = next; onModalChange(true); setBoundary(next); }
  // 기능 : 해당 모달의 닫기만 허용하고 다음 모달의 조합·표시를 보존한다.
  function closeBoundary() { if (!flow.canRead() || !boundary || boundary.readId !== flow.readId || boundaryRef.current !== boundary) return; boundaryRef.current = null; onModalChange(false); composition.clear(); setBoundary(null); }
  // 기능 : 현재 URL을 수동 선택하며 복사 성공으로 바꾸지 않는다.
  function selectLink() { if (!flow.canCopy() || composition.blocked() || boundaryRef.current) return; input.current?.focus(); input.current?.select(); }
  // 기능 : 현재 가림 카드만 닫고 외부로 이동한 초점을 보존한다.
  function dismissChat(event: MouseEvent<HTMLButtonElement>) { if (!visit.isCurrent()) return; const owned = document.activeElement === document.body || !!event.currentTarget.parentElement?.contains(document.activeElement); setChat(false); if (owned) document.querySelector<HTMLElement>("[data-referral-help]")?.focus(); }
  return <div className="referral-content" onCompositionStart={event => { event.stopPropagation(); composition.start(); }} onCompositionEnd={event => { event.stopPropagation(); composition.end(); }} onKeyDown={composition.guard}>
    <ReferralReturnFocus ready={flow.canRead()} isCurrent={visit.isCurrent}/>
    <h1 ref={heading} tabIndex={-1}>Refer your friend and get a free month</h1>
    <p className="referral-intro">Get a free month each time a friend signs up to a paid plan. They’ll get a<br className="referral-wide-break"/> free month too.</p>
    {busy ? <p className="referral-state" role="status">Loading referral information…</p> : flow.query.error ? <div className="referral-state" role="alert"><p>{flow.query.error.message}</p><Button onClick={retryRead}>Retry referral lookup</Button></div> : !flow.query.data ? <div className="referral-state" role="status"><p>No referral information in this local scenario.</p><Button onClick={reload}>Reload referral information</Button></div> : <>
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
    {boundary && boundary.readId === flow.readId && flow.canRead() && <ReferralBoundary key={boundary.id} name={boundary.name} visit={visit} isCurrent={() => flow.canRead() && boundaryRef.current === boundary} onClose={closeBoundary}/>}
  </div>;
}
