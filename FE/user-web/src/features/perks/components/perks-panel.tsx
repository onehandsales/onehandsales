import { useEffect, useRef, useState, type CompositionEvent, type KeyboardEvent, type MouseEvent } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { perkReferenceUrl, type PerkCard, type PerkCta } from "../model/perks";
import { usePerks } from "../hooks/use-perks";
// 기능 : 확인한 카드/CTA와 참고 주소를 읽기 전용으로 안내하고 외부 신청·혜택 적용은 실행하지 않는다.
function PerkDestination({ card, cta, onClose }: { card: PerkCard; cta: PerkCta; onClose: () => void }) {
  const url = perkReferenceUrl(cta.referenceUrl);
  return <Dialog title={card.brand + " — " + cta.label} onClose={onClose} footer={<Button onClick={onClose}>Back to perk</Button>}>
    <p>Historical offer preview. Current availability and your eligibility are unverified.</p><p>{cta.evidence}</p>
    <dl><dt>Reference destination</dt><dd>{url ?? (cta.referenceUrl ? "Unsupported reference address" : "Destination unverified")}</dd><dt>Reference checked</dt><dd>December 1, 2026 · public information only</dd></dl>
    <p>This local preview does not open an application, apply a discount or change your subscription.</p>
  </Dialog>;
}
// 기능 : 다섯 공통 카드와 조회 상태를 표시하고 모달·조합·재시도 초점을 화면 수명 안에서만 관리한다.
export function PerksPanel() {
  const query = usePerks(), heading = useRef<HTMLHeadingElement>(null), composing = useRef(false), retryFocus = useRef(false);
  const [selection, setSelection] = useState<{ card: PerkCard; cta: PerkCta } | null>(null);
  // 기능 : 재시도로 사라진 조작의 초점만 복구하고 사용자가 선택한 살아 있는 링크는 유지한다.
  useEffect(function restoreRetryFocus() { if (!query.isFetching && retryFocus.current) { retryFocus.current = false; if (document.activeElement === document.body || !document.activeElement?.isConnected) heading.current?.focus(); } }, [query.isFetching]);
  // 기능 : 같은 조회 문맥을 명시적으로 재시도하고 이전 모달은 폐기한다.
  function retry() { if (composing.current || query.isFetching) return; setSelection(null); retryFocus.current = true; void query.refetch(); }
  // 기능 : IME 확정을 CTA나 재시도로 해석하지 않는다.
  function keyDown(event: KeyboardEvent) { if ((composing.current || event.nativeEvent.isComposing || event.keyCode === 229) && ["Enter", " "].includes(event.key)) { event.preventDefault(); event.stopPropagation(); } }
  // 기능 : 실제 클릭한 버튼에 초점을 고정하고 한 개의 읽기 전용 안내만 연다.
  function open(event: MouseEvent<HTMLButtonElement>, card: PerkCard, cta: PerkCta) { if (composing.current || selection || query.isFetching || query.isError) return; event.currentTarget.focus(); setSelection({ card, cta }); }
  // 기능 : 안내와 조합 상태만 폐기하고 공통 Dialog가 살아 있는 CTA로 초점을 복구한다.
  function close() { composing.current = false; setSelection(null); }
  // 기능 : 카드/안내의 조합 상태가 헤더의 독립 이동 제어로 전파되지 않게 한다.
  function startComposition(event: CompositionEvent) { event.stopPropagation(); composing.current = true; }
  // 기능 : 카드 조합 종료를 같은 소유자 안에서만 처리한다.
  function endComposition(event: CompositionEvent) { event.stopPropagation(); composing.current = false; }
  return <section onKeyDownCapture={keyDown} onCompositionStart={startComposition} onCompositionEnd={endComposition}>
    <div className="perks-intro"><h1 ref={heading} tabIndex={-1}>Bonsai Perks</h1><p>We’ve partnered with some of the best companies in the industry to offer you exclusive<br className="perks-wide-break"/> deals on software, certifications, and more to help you grow your business.</p><small>Historical offer preview · Current availability and eligibility are unverified.</small></div>
    {query.isFetching ? <p className="perks-state" role="status">Loading perks…</p> : query.isError ? <div className="perks-state" role="alert"><p>{query.error.message}</p><Button onClick={retry}>Retry perks</Button></div> : !query.data?.cards.length ? <p className="perks-state" role="status">No perks are available in this preview.</p> : <div className="perks-grid" data-perks-catalog={query.data.id} data-perks-actor={query.data.actorId} data-perks-workspace={query.data.workspaceId}>
      {query.data.cards.map(card => <article key={card.id} className="perk-card" data-perk-id={card.id}>
        <div role="img" aria-label={card.brand} className={"perk-brand perk-brand-" + card.providerId}>{card.providerId === "consulting-success" ? <><span aria-hidden="true" className="perk-consulting-mark"/><span>consulting<br/>success</span></> : card.brand}</div>
        <h2>{card.heading}</h2><p>{card.body}</p><h3>Perk:</h3><p>{card.perk}{card.inlineCta && <><button type="button" className="perk-inline" data-perk-cta={card.inlineCta.id} onClick={event => open(event, card, card.inlineCta!)}>{card.inlineCta.label}</button>.</>}</p>
        <Button className="perk-cta" data-perk-cta={card.cta.id} onClick={event => open(event, card, card.cta)}>{card.cta.label}</Button>
      </article>)}
      <img className="perk-leaf perk-leaf-top" src="/bonsai-public/64eca0c573e65d3aa24f227c_leaf_1.webp" alt=""/><img className="perk-leaf perk-leaf-bottom" src="/bonsai-public/64eca0c573e65d3aa24f227c_leaf_1.webp" alt=""/>
    </div>}
    {selection && <PerkDestination card={selection.card} cta={selection.cta} onClose={close}/>}
  </section>;
}
