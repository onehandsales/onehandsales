import { useId, useLayoutEffect, useRef, type FocusEvent, type KeyboardEvent, type MouseEventHandler, type ReactNode, type RefObject } from "react";
import { clsx } from "clsx";
import { useInteractionComposition } from "@/lib/use-interaction-composition";

type PopoverProps = {
  anchorRef: RefObject<HTMLElement | null>; surfaceRef?: RefObject<HTMLDivElement | null>;
  label: string; children: ReactNode; onClose: () => void; className?: string; id?: string;
  role?: "dialog" | "menu"; initialFocus?: "first" | "none"; onKeyDown?: (event: KeyboardEvent<HTMLDivElement>) => void;
  onClickCapture?: MouseEventHandler<HTMLDivElement>;
};
// 기능 : 비모달 팝오버를 top layer에 배치하고 바깥 선택·초점 이탈·Escape 수명을 관리한다.
export function Popover({ anchorRef, surfaceRef, label, children, onClose, className, id, role = "dialog", initialFocus = "none", onKeyDown, onClickCapture }: PopoverProps) {
  const surface = useRef<HTMLDivElement>(null), close = useRef(onClose), tabbing = useRef(false);
  const initial = useRef(initialFocus);
  const lifetime = useId(), composition = useInteractionComposition(lifetime, () => Boolean(surface.current?.isConnected));
  // 기능 : 닫기 콜백만 최신화해 언어 변경이 팝오버를 다시 열거나 초점을 옮기지 않게 한다.
  useLayoutEffect(function updateClose() { close.current = onClose; }, [onClose]);
  // 기능 : 연결된 실제 표면을 호출자의 읽기 ref에도 제공한다.
  function setSurface(element: HTMLDivElement | null) { surface.current = element; if (surfaceRef) surfaceRef.current = element; }
  // 기능 : 열림 동안 위치/바깥 클릭을 관찰하고 닫힘 시 구독과 top layer를 정리한다.
  useLayoutEffect(function openPopover() {
    const element = surface.current, anchor = anchorRef.current;
    if (!element || !anchor) return;
    element.showPopover();
    // 기능 : 화면 가장자리와 앵커 위/아래 여유에 맞춰 팝오버 위치와 스크롤 높이를 정한다.
    function position() {
      if (!anchor || !element || !element.isConnected) return;
      const rect = anchor.getBoundingClientRect(), gap = 8;
      if (!anchor.isConnected || rect.bottom < 0 || rect.top > window.innerHeight) { close.current(); return; }
      const below = Math.max(0, window.innerHeight - rect.bottom - gap * 2), above = Math.max(0, rect.top - gap * 2);
      const up = element.scrollHeight > below && above > below;
      element.style.maxHeight = Math.max(44, up ? above : below) + "px";
      const box = element.getBoundingClientRect();
      element.style.left = Math.max(gap, Math.min(rect.right - box.width, window.innerWidth - box.width - gap)) + "px";
      element.style.top = Math.max(gap, up ? rect.top - box.height - gap : rect.bottom + gap) + "px";
      element.style.visibility = "visible";
    }
    // 기능 : 바깥 포인터 선택은 사용자가 선택한 대상의 초점을 유지하며 닫는다.
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !element?.contains(event.target) && !anchor?.contains(event.target)) close.current();
    }
    position();
    if (initial.current === "first") Array.from(element.querySelectorAll<HTMLElement>(role === "menu" ? '[role="menuitem"]' : 'button, input, select, textarea, a[href]')).find(item => !item.matches(':disabled, [aria-disabled="true"], input[type="hidden"]') && !item.closest('[hidden], [inert]') && item.getClientRects().length > 0)?.focus({ preventScroll: true });
    const observer = new ResizeObserver(position); observer.observe(element); observer.observe(anchor);
    window.addEventListener("resize", position); window.addEventListener("scroll", position, true);
    document.addEventListener("pointerdown", outside);
    return function cleanupPopover() {
      observer.disconnect(); window.removeEventListener("resize", position); window.removeEventListener("scroll", position, true);
      document.removeEventListener("pointerdown", outside);
      if (element.matches(":popover-open")) element.hidePopover();
    };
  }, [anchorRef, role]);
  // 기능 : Escape는 현재 팝오버만 닫고 호출자로 돌리며 조합 확정 키는 소비하지 않는다.
  function keyDown(event: KeyboardEvent<HTMLDivElement>) {
    tabbing.current = event.key === "Tab";
    if (composition.blocked() || event.nativeEvent.isComposing || event.keyCode === 229) {
      if (["Enter", " ", "Escape"].includes(event.key)) { event.preventDefault(); event.stopPropagation(); }
      return;
    }
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    if (event.key === "Escape") {
      event.preventDefault(); event.stopPropagation();
      if (event.nativeEvent.isComposing || event.keyCode === 229) return;
      close.current(); anchorRef.current?.focus({ preventScroll: true });
    }
  }
  // 기능 : Tab/외부 초점 이탈은 닫되 트리거 포인터 클릭의 토글을 먼저 취소하지 않는다.
  function blur(event: FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget) && (tabbing.current || !anchorRef.current?.contains(event.relatedTarget))) close.current();
  }
  return <div ref={setSurface} id={id} popover="manual" role={role} aria-label={label} className={clsx("ui-popover", className)} onKeyDown={keyDown} onClickCapture={onClickCapture} onBlur={blur} onCompositionStartCapture={composition.start} onCompositionEndCapture={composition.end}>{children}</div>;
}
