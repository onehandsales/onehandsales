import { PreviewError } from "@/features/preview";
import type { Message } from "@/lib/i18n/translate";
import { useLocale } from "@/lib/i18n/use-locale";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import type { PreviewVisit } from "@/features/preview";
import { useInteractionComposition } from "@/lib/use-interaction-composition";
import { useEffect,useRef,useState,type CompositionEvent,type MouseEvent } from "react";
import { usePerks } from "../hooks/use-perks";
import { type PerkCard,type PerkCta } from "../model/perks";
const providers = { mindvalley: "mindvalley", firstbase: "firstbase", pollen: "pollen", "consulting-success": "consulting", stride: "stride" } as const;

// 기능 : 카탈로그의 동일한 카드와 행동을 현재 언어의 설명으로 제공한다.
function perkText(card: PerkCard, t: (message: Message) => string) {
  const name = providers[card.providerId as keyof typeof providers];
  return name ? {
    heading: t({ key: `perks.${name}Title` }),
    body: t({ key: `perks.${name}Body` }),
    offer: t({ key: `perks.${name}Offer` }),
    action: t({ key: `perks.${name}Cta` }),
    inline: name === "mindvalley" ? t({ key: "perks.mindvalleyClass" }) : card.inlineCta?.label,
  } : { heading: card.heading, body: card.body, offer: card.perk, action: card.cta.label, inline: card.inlineCta?.label };
}
type Selection = { id: number; card: PerkCard; cta: PerkCta; readId: number };
// 기능 : 확인한 카드/CTA와 참고 주소를 읽기 전용으로 안내하고 외부 신청·혜택 적용은 실행하지 않는다.
function PerkDestination({ selection, visit, onClose, isCurrent }: { selection: Selection; visit: PreviewVisit; onClose: () => void; isCurrent: () => boolean }) {
  const { t } = useLocale();
  const { card, cta } = selection, composition = useInteractionComposition(visit.key + ":" + selection.id, isCurrent);
  // 기능 : 닫기와 Escape는 조합을 폐기하고 현재 안내만 종료한다.
  function close() { if (!isCurrent()) return; composition.clear(); onClose(); }
  // 기능 : 일반 Enter는 유지하고 조합 확정에 따른 하단 버튼 실행은 막는다.
  function back() { if (!composition.blocked()) close(); }
  // 기능 : 모달 조합은 카드와 헤더에 전파하지 않는다.
  function start(event: CompositionEvent) { event.stopPropagation(); composition.start(); }
  // 기능 : 현재 모달의 종료 확정 키만 한 처리 구간 동안 보호한다.
  function end(event: CompositionEvent) { event.stopPropagation(); composition.end(); }
  const copy = perkText(card, t);
  const action = cta === card.inlineCta ? copy.inline : copy.action;
  return <div onKeyDownCapture={composition.guard} onCompositionStart={start} onCompositionEnd={end}>
    <Dialog title={card.brand + " · " + action} onClose={close} canRestoreFocus={visit.isCurrent}
      footer={<Button onClick={back}>{t({ key: "perks.back" })}</Button>}>
      <p>{t({ key: "perks.unavailable" })}</p><p>{t({ key: "perks.eligibility" })}</p>
    </Dialog>
  </div>;
}
// 기능 : 다섯 공통 카드와 조회 상태를 표시하고 모달·조합·재시도 초점을 화면 수명 안에서만 관리한다.
export function PerksPanel({ visit, onModalChange }: { visit: PreviewVisit; onModalChange: (open: boolean) => void }) {
  const { t } = useLocale();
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
  const denied = query.error instanceof PreviewError && query.error.kind === "denied";
  return <section className="perks-content" onKeyDownCapture={composition.guard} onCompositionStart={startComposition} onCompositionEnd={endComposition}>
    <div className="perks-intro">
      <h1 ref={heading} tabIndex={-1}>{t({ key: "perks.title" })}</h1>
      <p className="benefits-summary">{t({ key: "perks.description" })}</p>
    </div>
    {query.isFetching ? <p className="perks-state" role="status">{t({ key: "perks.loading" })}</p>
      : query.isError ? <div className="perks-state" role="alert">
        <p>{t({ key: denied ? "perks.denied" : "perks.readError" })}</p>
        {!denied && <Button onClick={retry}>{t({ key: "perks.retry" })}</Button>}
      </div>
      : !query.data?.cards.length ? <p className="perks-state" role="status">{t({ key: "perks.empty" })}</p>
      : <div className="perks-grid" data-perks-catalog={query.data.id} data-perks-actor={query.data.actorId} data-perks-workspace={query.data.workspaceId}>
        {query.data.cards.map(card => {
          const copy = perkText(card, t);
          const secondary = card.inlineCta;
          return <article key={card.id} className="benefits-surface perk-card" data-perk-id={card.id}>
            <header><span className="perk-brand">{card.brand}</span><h2>{copy.heading}</h2><p>{copy.body}</p></header>
            <div className="perk-offer">
              <h3>{t({ key: "perks.details" })}</h3>
              <p>{copy.offer}</p>
              <p className="perk-eligibility">{t({ key: "perks.eligibility" })}</p>
            </div>
            <footer className="perk-actions">
              <Button className="perk-cta" variant="secondary" data-perk-cta={card.cta.id} onClick={event => open(event, card, card.cta)}>{copy.action}</Button>
              {secondary && <Button variant="quiet" data-perk-cta={secondary.id} onClick={event => open(event, card, secondary)}>{copy.inline}</Button>}
            </footer>
          </article>;
        })}
      </div>}
    {selection && current(selection) && <PerkDestination key={selection.id} selection={selection} visit={visit} isCurrent={() => current(selection)} onClose={() => close(selection)}/>}
  </section>;
}
