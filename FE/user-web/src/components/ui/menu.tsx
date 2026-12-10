import type { KeyboardEvent, MouseEvent, ReactNode, RefObject } from "react";
import { Popover } from "./popover";
type MenuProps = { className?: string; anchorRef: RefObject<HTMLElement | null>; surfaceRef?: RefObject<HTMLDivElement | null>; label: string; onClose: () => void; children: ReactNode };
// 기능 : 기존 링크/버튼 의미를 보존하며 메뉴의 방향키·경계 이동·Space 실행을 제공한다.
export function Menu({ children, className = "", ...props }: MenuProps) {
  // 기능 : aria-disabled 링크도 포인터/Enter의 실제 이동을 차단한다.
  function guardDisabled(event: MouseEvent<HTMLDivElement>) {
    if (event.target instanceof Element && event.target.closest('[role="menuitem"][aria-disabled="true"]')) { event.preventDefault(); event.stopPropagation(); }
  }
  // 기능 : 현재 메뉴의 활성 항목만 탐색하고 중첩 메뉴나 IME 확정은 실행하지 않는다.
  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    if (event.nativeEvent.isComposing || event.keyCode === 229) { if (["Enter", " "].includes(event.key)) event.preventDefault(); return; }
    const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]')).filter(item => item.closest('[role="menu"]') === event.currentTarget && !item.matches(':disabled, [aria-disabled="true"], [hidden]') && item.getClientRects().length > 0);
    const target = event.target instanceof Element ? event.target.closest<HTMLElement>('[role="menuitem"]') : null;
    if (event.key === " " && target instanceof HTMLAnchorElement && items.includes(target)) { event.preventDefault(); event.stopPropagation(); if (!event.repeat) target.click(); return; }
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    event.preventDefault(); event.stopPropagation();
    const index = items.findIndex(item => item === document.activeElement);
    const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1 : (index + (event.key === "ArrowUp" ? -1 : 1) + items.length) % items.length;
    items[next]?.focus();
  }
  return <Popover {...props} role="menu" className={"ui-menu " + className} initialFocus="first" onKeyDown={navigate} onClickCapture={guardDisabled}>{children}</Popover>;
}
