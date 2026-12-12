import { useLocale } from "@/lib/i18n/use-locale";
import { meetingLabels } from "../model/scheduling-copy";
import { useEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type MouseEvent } from "react";
import { Link } from "react-router-dom";
import { Link2, Monitor, MoreHorizontal } from "lucide-react";
import type { EventType } from "../model/scheduling-types";
import { eventTypePath } from "../model/event-path";
import { useEventCopy } from "../hooks/use-event-copy";
// 기능 : 현재 저장 유형의 메뉴·링크·복사를 조회 및 메뉴 열림 수명에 한정한다.
export function EventTypeCard({ row, editable, ready, context, canUse, onEdit, onShare, onDeleteInfo }: { row: EventType; editable: boolean; ready: boolean; context: string; canUse: () => boolean; onEdit: () => void; onShare: () => void; onDeleteInfo: () => void }) {
  const { t } = useLocale();
  const menu = useRef<HTMLDetailsElement>(null); const copyButton = useRef<HTMLButtonElement>(null); const generation = useRef(0); const opened = useRef(false); const [menuState, setMenuState] = useState({ open: false, generation: 0 });
  const url = new URL(eventTypePath(row), window.location.origin).href; const clipboard = useEventCopy(url, context, canUse);
  // 기능 : 메뉴를 동기 종료해 닫힌 메뉴에서 보관한 명령을 폐기한다.
  function closeMenu() { opened.current = false; generation.current++; setMenuState({ open: false, generation: generation.current }); }
  // 기능 : 바깥 클릭과 조회 문맥 변경은 초점을 빼앗지 않고 메뉴만 닫는다.
  useEffect(function watchMenu() {
    opened.current = false; generation.current++; setMenuState({ open: false, generation: generation.current });
    // 기능 : 초점을 받지 않는 바깥 요소의 클릭도 메뉴를 종료한다.
    function outside(event: PointerEvent) { if (opened.current && !menu.current?.contains(event.target as Node)) closeMenu(); }
    document.addEventListener("pointerdown", outside);
    return function cleanup() { document.removeEventListener("pointerdown", outside); };
  }, [context]);
  // 기능 : 현재 조회에서만 메뉴를 열고 재열 때 이전 명령을 무효화한다.
  function toggle(event: MouseEvent) { event.preventDefault(); if (!canUse() || menuState.generation !== generation.current) return; if (opened.current) closeMenu(); else { opened.current = true; generation.current++; setMenuState({ open: true, generation: generation.current }); } }
  // 기능 : 메뉴 이탈은 저장값이나 외부 초점을 바꾸지 않는다.
  function blur(event: FocusEvent) { if (menuState.generation === generation.current && opened.current && !event.currentTarget.contains(event.relatedTarget as Node)) closeMenu(); }
  // 기능 : 현재 열린 메뉴의 Escape만 처리하고 트리거로 복귀한다.
  function keyDown(event: KeyboardEvent) { if (event.key === "Escape" && opened.current && menuState.generation === generation.current && canUse()) { event.preventDefault(); event.stopPropagation(); closeMenu(); menu.current?.querySelector("summary")?.focus(); } }
  // 기능 : 같은 메뉴 열기의 명령만 실행하고 실제 소유 초점만 트리거에 돌린다.
  function action(callback: () => void) { if (!canUse() || !opened.current || menuState.generation !== generation.current) return; const owned = menu.current?.contains(document.activeElement); closeMenu(); if (owned) menu.current?.querySelector("summary")?.focus(); callback(); }
  // 기능 : 이전 조회의 공개 링크 이동을 차단한다.
  function follow(event: MouseEvent) { if (!canUse()) event.preventDefault(); }
  // 기능 : 닫힌 메뉴의 공개 링크는 다른 방문을 열지 않는다.
  function followMenu(event: MouseEvent) { if (!canUse() || !opened.current || menuState.generation !== generation.current) event.preventDefault(); }
  // 기능 : 현재 복사 안내가 소유한 초점만 같은 카드의 복사 버튼으로 돌린다.
  function dismissCopy() { const owned = !!menu.current?.parentElement?.querySelector(".event-copy-result")?.contains(document.activeElement); if (clipboard.dismiss() && owned) copyButton.current?.focus(); }
  return <article className="scheduling-event-type" data-event-type-id={row.id}>
    <details ref={menu} open={menuState.open && ready} className="event-card-menu" onBlur={blur} onKeyDown={keyDown}><summary aria-label={t({ key: "schedule.actions", values: { name: row.draft.name } })} aria-disabled={!ready} onClick={toggle}><MoreHorizontal size={20} /></summary><div><button disabled={!editable} onClick={() => action(onEdit)}>{t({ key: "schedule.edit" })}</button><Link to={eventTypePath(row)} aria-disabled={!ready} onClick={followMenu}>{t({ key: "schedule.view" })}</Link><button disabled={!ready || clipboard.pending} onClick={() => action(() => void clipboard.copy())}>{t({ key: "schedule.copy" })}</button><button disabled={!ready} onClick={() => action(onShare)}>{t({ key: "schedule.share" })}</button><button disabled={!editable} onClick={() => action(onDeleteInfo)}>{t({ key: "schedule.delete" })}</button></div></details>
    <div className="event-card-heading"><Monitor size={22} aria-hidden="true" /><div><strong>{row.draft.name}</strong><p>{t({ key: meetingLabels[row.draft.meetingType] })} · {t({ key: "schedule.cardDuration", values: { count: Number(row.draft.duration) * (row.draft.durationUnit === "hours" ? 60 : 1) } })}</p></div></div>
    <div className="event-card-links"><Link to={eventTypePath(row)} aria-disabled={!ready} onClick={follow}>{t({ key: "schedule.view" })}</Link><button ref={copyButton} className="event-copy" disabled={!ready || clipboard.pending} onClick={() => void clipboard.copy()}><Link2 size={14} />{clipboard.pending ? t({ key: "schedule.copying" }) : t({ key: "schedule.copy" })}</button></div>
    {clipboard.message && <p role="status" className="event-copy-result">{t({ key: "schedule.copied" })}<button aria-label={t({ key: "schedule.copyDismiss" })} onClick={dismissCopy}>×</button></p>}{clipboard.error && <div role="alert">{t({ key: "schedule.copyFailed" })}<input aria-label={t({ key: "schedule.copyManual" })} readOnly value={url} onFocus={event => event.currentTarget.select()} /></div>}
  </article>;
}
