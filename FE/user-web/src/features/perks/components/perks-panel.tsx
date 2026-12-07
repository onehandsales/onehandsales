import { useEffect, useRef, useState, type CompositionEvent, type MouseEvent } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { perkReferenceUrl, type PerkCard, type PerkCta } from "../model/perks";
import { usePerks } from "../hooks/use-perks";
import type { PreviewVisit } from "@/features/preview";
import { useInteractionComposition } from "@/lib/use-interaction-composition";
type Selection = { id: number; card: PerkCard; cta: PerkCta; readId: number };
// 기능 : 확인한 카드/CTA와 참고 주소를 읽기 전용으로 안내하고 외부 신청·혜택 적용은 실행하지 않는다.
function PerkDestination({ selection, visit, onClose, isCurrent }: { selection: Selection; visit: PreviewVisit; onClose: () => void; isCurrent: () => boolean }) {
  const { card, cta } = selection, composition = useInteractionComposition(visit.key + ":" + selection.id, isCurrent);
  // 기능 : 닫기와 Escape는 조합을 폐기하고 현재 안내만 종료한다.
  function close() { if (!isCurrent()) return; composition.clear(); onClose(); }
  // 기능 : 일반 Enter는 유지하고 조합 확정에 따른 하단 버튼 실행은 막는다.
  function back() { if (!composition.blocked()) close(); }
  // 기능 : 모달 조합은 카드와 헤더에 전파하지 않는다.
  function start(event: CompositionEvent) { event.stopPropagation(); composition.start(); }
  // 기능 : 현재 모달의 종료 확정 키만 한 처리 구간 동안 보호한다.
  function end(event: CompositionEvent) { event.stopPropagation(); composition.end(); }
  const url = perkReferenceUrl(cta.referenceUrl);
  return <div onKeyDownCapture={composition.guard} onCompositionStart={start} onCompositionEnd={end}><Dialog title={card.brand + " — " + cta.label} onClose={close} canRestoreFocus={visit.isCurrent} footer={<Button onClick={back}>Back to perk</Button>}>
    <p>Historical offer preview. Current availability and your eligibility are unverified.</p><p>{cta.evidence}</p>
    <dl><dt>Reference destination</dt><dd>{url ?? (cta.referenceUrl ? "Unsupported reference address" : "Destination unverified")}</dd><dt>Reference checked</dt><dd>December 1, 2026 · public information only</dd></dl>
    <p>This local preview does not open an application, apply a discount or change your subscription.</p>
  </Dialog></div>;
}
// 기능 : 다섯 공통 카드와 조회 상태를 표시하고 모달·조합·재시도 초점을 화면 수명 안에서만 관리한다.
export function PerksPanel({ visit, onModalChange }: { visit: PreviewVisit; onModalChange: (open: boolean) => void }) {
  const query = usePerks(visit), heading = useRef<HTMLHeadingElement>(null), retryFocus = useRef(false);
  const composition = useInteractionComposition(visit.key + ":" + query.readId, query.isCurrent), selected = useRef<Selection | null>(null), sequence = useRef(0);
  const [selection, setSelection] = useState<Selection | null>(null);
  // 기능 : 현재 조회가 바뀌면 이전 안내와 조합을 폐기하고 이탈 후 상태 변경을 막는다.
  useEffect(function bindRead() {
    selected.current = null; setSelection(null); onModalChange(false);
    // 기능 : 읽기/화면 종료 시 이전 안내가 소유한 배경 이동 잠금을 해제한다.
    return function dispose() { selected.current = null; onModalChange(false); };
  }, [query.readId, visit, onModalChange]);
  // 기능 : 사라진 Retry가 소유했던 초점만 현재 제목으로 복구한다.
  useEffect(function restoreRetryFocus() { if (!query.isFetching && retryFocus.current) { retryFocus.current = false; if (visit.isCurrent() && (document.activeElement === document.body || !document.activeElement?.isConnected)) heading.current?.focus(); } }, [query.isFetching, visit]);
  // 기능 : 실제 실패 조회만 재시도하며 외부로 이동한 초점은 예약하지 않는다.
  function retry(event: MouseEvent<HTMLButtonElement>) { if (composition.blocked()) return; const focused = document.activeElement; if (query.retry()) retryFocus.current = focused === event.currentTarget || focused === document.body || !focused?.isConnected; }
  // 기능 : 현재 카드·CTA를 검증하고 렌더 전 잠금으로 최초 안내와 실제 진입점을 유지한다.
  function open(event: MouseEvent<HTMLButtonElement>, card: PerkCard, cta: PerkCta) {
    if (composition.blocked() || selected.current || !query.canRead() || !query.data?.cards.includes(card) || (card.cta !== cta && card.inlineCta !== cta)) return;
    const next = { id: ++sequence.current, card, cta, readId: query.readId }; selected.current = next; onModalChange(true); event.currentTarget.focus(); setSelection(next);
  }
  // 기능 : 실제 같은 방문·현재 조회의 선택 안내인지 확인한다.
  function current(target: Selection) { return selected.current === target && query.canRead() && target.readId === query.readId; }
  // 기능 : 과거 Close가 재열린 안내를 닫지 않도록 선택 식별자를 확인한다.
  function close(target: Selection) { if (!current(target)) return; selected.current = null; onModalChange(false); setSelection(null); }
  // 기능 : 카드 조합 상태를 헤더와 분리한다.
  function startComposition(event: CompositionEvent) { event.stopPropagation(); composition.start(); }
  // 기능 : 카드 조합 종료 직후 확정 키를 보호한다.
  function endComposition(event: CompositionEvent) { event.stopPropagation(); composition.end(); }
  return <section onKeyDownCapture={composition.guard} onCompositionStart={startComposition} onCompositionEnd={endComposition}>
    <div className="perks-intro"><h1 ref={heading} tabIndex={-1}>Bonsai Perks</h1><p>We’ve partnered with some of the best companies in the industry to offer you exclusive<br className="perks-wide-break"/> deals on software, certifications, and more to help you grow your business.</p><small>Historical offer preview · Current availability and eligibility are unverified.</small></div>
    {query.isFetching ? <p className="perks-state" role="status">Loading perks…</p> : query.isError ? <div className="perks-state" role="alert"><p>{query.error.message}</p><Button onClick={retry}>Retry perks</Button></div> : !query.data?.cards.length ? <p className="perks-state" role="status">No perks are available in this preview.</p> : <div className="perks-grid" data-perks-catalog={query.data.id} data-perks-actor={query.data.actorId} data-perks-workspace={query.data.workspaceId}>
      {query.data.cards.map(card => <article key={card.id} className="perk-card" data-perk-id={card.id}>
        <div role="img" aria-label={card.brand} className={"perk-brand perk-brand-" + card.providerId}>{card.providerId === "consulting-success" ? <><span aria-hidden="true" className="perk-consulting-mark"/><span>consulting<br/>success</span></> : card.brand}</div>
        <h2>{card.heading}</h2><p>{card.body}</p><h3>Perk:</h3><p>{card.perk}{card.inlineCta && <><button type="button" className="perk-inline" data-perk-cta={card.inlineCta.id} onClick={event => open(event, card, card.inlineCta!)}>{card.inlineCta.label}</button>.</>}</p>
        <Button className="perk-cta" data-perk-cta={card.cta.id} onClick={event => open(event, card, card.cta)}>{card.cta.label}</Button>
      </article>)}
      <img className="perk-leaf perk-leaf-top" src="/bonsai-public/64eca0c573e65d3aa24f227c_leaf_1.webp" alt=""/><img className="perk-leaf perk-leaf-bottom" src="/bonsai-public/64eca0c573e65d3aa24f227c_leaf_1.webp" alt=""/>
    </div>}
    {selection && current(selection) && <PerkDestination key={selection.id} selection={selection} visit={visit} isCurrent={() => current(selection)} onClose={() => close(selection)}/>}
  </section>;
}
