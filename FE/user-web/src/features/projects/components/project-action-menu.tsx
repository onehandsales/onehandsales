import { useLocale } from "@/lib/i18n/use-locale";
import { useCallback, useEffect, useLayoutEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { MoreHorizontal } from "lucide-react";
import { useProjectEntry } from "../hooks/use-project-entry";

type Action = { label: string; run: () => void };
// 기능 : 행 메뉴의 열림 수명·방문·초점을 확인하여 닫힌 메뉴의 이전 조작을 거부한다.
export function ProjectActionMenu({ name, actions, label, width = 160 }: { name: string; actions: Action[]; label?: string; width?: number }) {
  const entry = useProjectEntry(); const { t } = useLocale(); const generation = useRef(0); const openedEntry = useRef<string | null>(null);
  const [position, setPosition] = useState<{ top: number; left: number; generation: number; entry: string } | null>(null);
  const trigger = useRef<HTMLButtonElement>(null); const menu = useRef<HTMLDivElement>(null); const id = useId(); const anchor = useRef<DOMRect | null>(null); const viewport = useRef({ width: 0, height: 0 });
  // 기능 : 현재 방문에서 아직 닫히지 않은 메뉴의 조작인지 확인한다.
  function isOpen() { return entry.isCurrent() && openedEntry.current === entry.key && position !== null && position.entry === entry.key && generation.current === position.generation; }
  // 기능 : 검증된 닫기 의도를 렌더 전에 반영하고 메뉴가 가진 초점만 선택적으로 복귀한다.
  const finishClose = useCallback(function finishClose(restore = false) { openedEntry.current = null; generation.current++; if (restore && menu.current?.contains(document.activeElement)) trigger.current?.focus({ preventScroll: true }); setPosition(null); }, []);
  // 기능 : 닫기를 즉시 확정하고 메뉴가 소유한 초점만 호출 요소에 돌려준다.
  function close(restore = false) { if (isOpen()) finishClose(restore); }
  // 기능 : 메뉴 높이와 폭을 화면 안으로 맞춘다.
  useLayoutEffect(function fitMenu() { const node = menu.current; if (!node || !position) return; const rect = node.getBoundingClientRect(); const top = Math.max(8, Math.min(position.top, window.innerHeight - rect.height - 8)); const left = Math.max(8, Math.min(position.left, window.innerWidth - rect.width - 8)); if (top !== position.top || left !== position.left) setPosition({ ...position, top, left }); }, [position]);
  // 기능 : 열린 메뉴의 외부 클릭·실제 위치 변경을 관찰하고 수명 종료 때 정리한다.
  useEffect(function observeOpen() {
    if (!position || !entry.isCurrent() || generation.current !== position.generation) return;
    if (position.entry !== entry.key) { finishClose(); return; }
    menu.current?.querySelector<HTMLButtonElement>("button")?.focus({ preventScroll: true });
    // 기능 : 현재 메뉴를 닫고 외부로 옮겨진 초점은 보존한다.
    function dismiss(restore: boolean) { if (!entry.isCurrent() || generation.current !== position!.generation) return; finishClose(restore); }
    // 기능 : 메뉴와 트리거 밖의 클릭만 닫는다.
    function outside(event: PointerEvent) { if (event.target instanceof Node && !menu.current?.contains(event.target) && !trigger.current?.contains(event.target)) dismiss(false); }
    // 기능 : 동일 위치 스크롤은 무시하고 실제 화면 변경 때만 닫는다.
    function moved() { const rect = trigger.current?.getBoundingClientRect(); const previous = anchor.current; if (rect && previous && rect.top === previous.top && rect.left === previous.left && rect.right === previous.right && rect.bottom === previous.bottom && viewport.current.width === window.innerWidth && viewport.current.height === window.innerHeight) return; dismiss(true); }
    document.addEventListener("pointerdown", outside); window.addEventListener("resize", moved); window.addEventListener("scroll", moved, true);
    return function cleanup() { document.removeEventListener("pointerdown", outside); window.removeEventListener("resize", moved); window.removeEventListener("scroll", moved, true); };
  }, [position, entry, finishClose]);
  // 기능 : 연속 토글마다 별도 열림 번호를 부여해 이전 메뉴와 구분한다.
  function toggle() { if (!entry.isCurrent()) return; if (openedEntry.current === entry.key) { finishClose(); return; } const rect = trigger.current?.getBoundingClientRect(); if (rect) { openedEntry.current = entry.key; anchor.current = rect; viewport.current = { width: window.innerWidth, height: window.innerHeight }; setPosition({ entry: entry.key, generation: ++generation.current, left: Math.max(8, Math.min(rect.right - width, window.innerWidth - width - 8)), top: Math.max(8, Math.min(rect.bottom + 8, window.innerHeight - actions.length * 40 - 32)) }); } }
  // 기능 : 현재 메뉴의 키보드 이동과 Escape만 처리한다.
  function keydown(event: KeyboardEvent) { if (!isOpen()) return; if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); close(true); } if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) { event.preventDefault(); const items = Array.from(menu.current?.querySelectorAll<HTMLButtonElement>("button") ?? []); const current = items.findIndex(item => item === document.activeElement); items[event.key === "Home" ? 0 : event.key === "End" ? items.length - 1 : (current + (event.key === "ArrowUp" ? -1 : 1) + items.length) % items.length]?.focus(); } }
  // 기능 : 현재 메뉴에서 선택한 동작을 한 번만 실행한다.
  function run(action: Action) { if (!isOpen()) return; close(true); action.run(); }
  return <><button ref={trigger} type="button" className="project-actions-trigger" aria-label={label ?? t({ key: "project.actionsFor", values: { name } })} aria-expanded={!!position} aria-haspopup="menu" aria-controls={position ? id : undefined} onClick={toggle} onKeyDown={event => { if (!position && event.key === "ArrowDown") { event.preventDefault(); toggle(); } }}><MoreHorizontal size={20} aria-hidden="true" /></button>{position && createPortal(<div ref={menu} id={id} role="menu" aria-label={t({ key: "project.menuFor", values: { name } })} className="project-action-menu" style={{ top: position.top, left: position.left, width }} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget) && !trigger.current?.contains(event.relatedTarget)) close(); }} onKeyDown={keydown}>{actions.map(action => <button key={action.label} type="button" role="menuitem" onClick={() => run(action)}>{action.label}</button>)}</div>, document.body)}</>;
}
