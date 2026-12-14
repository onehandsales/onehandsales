import type { Message } from "@/lib/i18n/translate";
import { useLocale } from "@/lib/i18n/use-locale";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { PreviewError,usePreviewEnvironment,type PreviewVisit } from "@/features/preview";
import { useCompanyNavigationGuard } from "@/features/public-company";
import { usePublicExperience } from "@/features/public-web";
import { useInteractionComposition } from "@/lib/use-interaction-composition";
import { ArrowRight,Check,Copy,Facebook,Linkedin,Twitter,X } from "lucide-react";
import { useEffect,useRef,useState,type CompositionEvent,type MouseEvent } from "react";
import { Link,useLocation,useNavigate } from "react-router-dom";
import { useReferral } from "../hooks/use-referral";
import { ReferralReturnFocus } from "./referral-navigation";
// 기능 : 공유 안내의 조합과 닫기를 해당 모달에 격리해 상위 복사·이동을 실행하지 않는다.
function ReferralBoundary({ title, visit, onClose, isCurrent }: { title: Message; visit: PreviewVisit; onClose: () => void; isCurrent: () => boolean }) {
  const { t } = useLocale();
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
    <Dialog title={t(title)} onClose={close} canRestoreFocus={visit.isCurrent}>
      <p>{t({ key: title.key === "referral.help" ? "referral.rewardInfo" : "referral.shareUnavailable" })}</p>
      <Button onClick={back}>{t({ key: "referral.returnLink" })}</Button>
    </Dialog>
  </div>;
}
// 기능 : 현재 추천과 복사 결과·읽기 전용 안내를 방문 및 실제 클릭 진입점에 연결한다.
export function ReferralPanel({ visit, onModalChange }: { visit: PreviewVisit; onModalChange: (open: boolean) => void }) {
  const { t } = useLocale();
  const flow = useReferral(visit), location = useLocation(), { state } = usePreviewEnvironment();
  const { scope: affiliateScope } = usePublicExperience();
  const navigate = useNavigate(), claimAffiliateNavigation = useCompanyNavigationGuard();
  const affiliateState = { referralAffiliate: { scope: affiliateScope, actorId: state.session?.id, workspaceId: state.workspaceId, pathname: location.pathname, search: location.search, hash: location.hash, state: location.state } };
  const [boundary, setBoundary] = useState<{ title: Message; id: number; readId: number } | null>(null), [helpVisible, setHelpVisible] = useState(true);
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
  function showBoundary(event: MouseEvent<HTMLButtonElement>, title: Message) { if (!flow.canRead() || composition.blocked() || boundaryRef.current) return; event.currentTarget.focus(); const next = { title, id: ++boundarySequence.current, readId: flow.readId }; boundaryRef.current = next; onModalChange(true); setBoundary(next); }
  // 기능 : 해당 모달의 닫기만 허용하고 다음 모달의 조합·표시를 보존한다.
  function closeBoundary() { if (!flow.canRead() || !boundary || boundary.readId !== flow.readId || boundaryRef.current !== boundary) return; boundaryRef.current = null; onModalChange(false); composition.clear(); setBoundary(null); }
  // 기능 : 현재 URL을 수동 선택하며 복사 성공으로 바꾸지 않는다.
  function selectLink() { if (!flow.canCopy() || composition.blocked() || boundaryRef.current) return; input.current?.focus(); input.current?.select(); }
  // 기능 : 도움말 안내를 닫고 소유 초점만 같은 기능의 진입점으로 복구한다.
  function dismissHelp(event: MouseEvent<HTMLButtonElement>) { if (!visit.isCurrent()) return; const owned = document.activeElement === document.body || !!event.currentTarget.parentElement?.contains(document.activeElement); setHelpVisible(false); if (owned) document.querySelector<HTMLElement>("[data-referral-help]")?.focus(); }
  const data = flow.query.data;
  const denied = flow.query.error instanceof PreviewError && flow.query.error.kind === "denied";
  const copyErrorKey = flow.status === "denied" ? "referral.copyDenied" : flow.status === "unsupported" ? "referral.copyUnsupported" : "referral.copyFailed";
  return <div className="referral-content" onCompositionStart={event => { event.stopPropagation(); composition.start(); }} onCompositionEnd={event => { event.stopPropagation(); composition.end(); }} onKeyDown={composition.guard}>
    <ReferralReturnFocus ready={flow.canRead()} isCurrent={visit.isCurrent}/>
    <h1 ref={heading} tabIndex={-1}>{t({ key: "referral.title" })}</h1>
    <p className="benefits-summary">{t({ key: "referral.description" })}</p>
    {busy ? <p className="referral-state" role="status">{t({ key: "referral.loading" })}</p>
      : flow.query.error ? <div className="referral-state" role="alert">
        <p>{t({ key: denied ? "referral.denied" : "referral.readError" })}</p>
        {!denied && <Button onClick={retryRead}>{t({ key: "referral.retryRead" })}</Button>}
      </div>
      : !data ? <div className="referral-state">
        <p role="status">{t({ key: "referral.empty" })}</p><Button onClick={reload}>{t({ key: "referral.reload" })}</Button>
      </div> : <>
        <section className="benefits-surface referral-link-panel">
          <h2><label htmlFor="referral-link">{t({ key: "referral.link" })}</label></h2>
          <div className="referral-input-row">
            <input id="referral-link" ref={input} data-referral-url readOnly value={flow.url}/>
            <Button ref={copyButton} data-copy-referral className="referral-copy" aria-busy={flow.status === "pending"} disabled={flow.status === "pending"} onClick={copy}>
              <Copy aria-hidden="true" size={18}/>{t({ key: "referral.copy" })}
            </Button>
          </div>
          {flow.status === "pending" && <p className="referral-copy-pending" role="status">{t({ key: "referral.copying" })}</p>}
          {flow.status === "success" && <div className="referral-toast" role="status">
            <Check aria-hidden="true" size={18}/><span>{t({ key: "referral.copied" })}</span>
            <Button variant="quiet" aria-label={t({ key: "referral.dismissSuccess" })} onClick={dismiss}><X aria-hidden="true" size={18}/></Button>
          </div>}
          {flow.error && <div className="referral-toast referral-copy-error" role="alert">
            <p>{t({ key: copyErrorKey })}</p>
            <Button variant="secondary" onClick={copy}>{t({ key: "referral.retryCopy" })}</Button>
            <Button variant="quiet" data-select-referral onClick={selectLink}>{t({ key: "referral.select" })}</Button>
            <Button variant="quiet" aria-label={t({ key: "referral.dismissError" })} onClick={dismiss}><X aria-hidden="true" size={18}/></Button>
          </div>}
        </section>

        <dl className="referral-stats" data-referral-id={data.id}>
          <div><dt>{t({ key: "referral.invites" })}</dt><dd>{data.invitesSent}</dd></div>
          <div><dt>{t({ key: "referral.successful" })}</dt><dd>{data.successfulReferrals}</dd></div>
          <div><dt>{t({ key: "referral.months" })}</dt><dd>{data.freeMonths}</dd></div>
        </dl>
        <aside className="benefits-surface referral-affiliate">
          <div><h2>{t({ key: "referral.affiliate" })}</h2><p>{t({ key: "referral.affiliateDescription" })}</p></div>
          <Link data-referral-affiliate to="/affiliates" state={affiliateState} onClick={openAffiliate}>
            {t({ key: "referral.affiliateOpen" })}<ArrowRight size={18} aria-hidden="true"/>
          </Link>
        </aside>

        <div className="referral-sharing">
          <section className="benefits-surface referral-email">
            <h2><label htmlFor="referral-email">{t({ key: "referral.email" })}</label></h2>
            <div className="referral-input-row">
              <input id="referral-email" readOnly value="" placeholder={t({ key: "referral.emailPlaceholder" })}/>
              <Button variant="secondary" onClick={event => showBoundary(event, { key: "referral.emailTitle" })}>{t({ key: "referral.send" })}</Button>
            </div>
          </section>
          <section className="benefits-surface">
            <h2>{t({ key: "referral.social" })}</h2>
            <div className="referral-social">
              {[{ network: "Twitter", Icon: Twitter }, { network: "Facebook", Icon: Facebook }, { network: "LinkedIn", Icon: Linkedin }].map(({ network, Icon }) =>
                <Button key={network} variant="secondary" aria-label={t({ key: "referral.share", values: { network } })} onClick={event => showBoundary(event, { key: "referral.shareTitle", values: { network } })}>
                  <Icon size={20} aria-hidden="true"/>
                </Button>
              )}
            </div>
          </section>
        </div>
        {helpVisible && <aside className="referral-help-message" aria-label={t({ key: "referral.help" })}>
          <p>{t({ key: "referral.helpDescription" })}</p>
          <Button variant="quiet" aria-label={t({ key: "referral.dismissHelp" })} onClick={dismissHelp}><X size={18} aria-hidden="true"/></Button>
        </aside>}
        <Button variant="quiet" data-referral-help onClick={event => showBoundary(event, { key: "referral.help" })}>{t({ key: "referral.help" })}</Button>
      </>}
    {boundary && boundary.readId === flow.readId && flow.canRead() && <ReferralBoundary key={boundary.id} title={boundary.title} visit={visit} isCurrent={() => flow.canRead() && boundaryRef.current === boundary} onClose={closeBoundary}/>}
  </div>;
}
