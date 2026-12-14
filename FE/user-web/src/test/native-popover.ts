import { vi } from "vitest";
// 기능 : jsdom의 미지원 top layer API만 대체하며 실제 배치/초점 검증은 브라우저에서 수행한다.
export function mockNativePopover() {
  const show = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "showPopover");
  const hide = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "hidePopover");
  const matches = Element.prototype.matches;
  Object.defineProperty(HTMLElement.prototype, "showPopover", { configurable: true, value: function show(this: HTMLElement) { this.dataset.testPopoverOpen = "true"; } });
  Object.defineProperty(HTMLElement.prototype, "hidePopover", { configurable: true, value: function hide(this: HTMLElement) { delete this.dataset.testPopoverOpen; } });
  vi.spyOn(Element.prototype, "matches").mockImplementation(function match(this: Element, selector: string) { return selector === ":popover-open" ? this.hasAttribute("data-test-popover-open") : matches.call(this, selector); });
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} unobserve() {} });
  // 기능 : 이번 검사에서 대체한 네이티브 속성만 원래 상태로 돌린다.
  return function restore() {
    if (show) Object.defineProperty(HTMLElement.prototype, "showPopover", show); else Reflect.deleteProperty(HTMLElement.prototype, "showPopover");
    if (hide) Object.defineProperty(HTMLElement.prototype, "hidePopover", hide); else Reflect.deleteProperty(HTMLElement.prototype, "hidePopover");
  };
}
