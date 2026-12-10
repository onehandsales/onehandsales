import { act, useRef, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Menu } from "./menu";
import { ConfirmDialog } from "./confirm-dialog";
import { StatusPanel } from "./status-panel";
import { Toast } from "./toast";
import { LanguageSelector } from "./language-selector";
import { LocaleProvider } from "@/lib/i18n/locale-provider";
import { Dialog } from "./dialog";
import { AppProviders } from "@/app/providers/app-providers";
import { CreateMenu } from "@/features/app-shell/create-menu";
import { usePreviewEnvironment, type PreviewRuntime } from "@/features/preview";
import { MemoryRouter, useLocation } from "react-router-dom";

let host: HTMLDivElement, root: Root;
const originalShow = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "showPopover");
const originalHide = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "hidePopover");
const originalDialogShow = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, "showModal");
const originalDialogClose = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, "close");
const matches = Element.prototype.matches;
// 기능 : jsdom에서 누락된 네이티브 표시/측정만 대체하며 실제 top layer 검증은 브라우저에 맡긴다.
beforeEach(() => {
  host = document.createElement("div"); document.body.append(host); root = createRoot(host);
  Object.defineProperty(HTMLElement.prototype, "showPopover", { configurable: true, value: function show(this: HTMLElement) { this.dataset.popoverOpen = "true"; } });
  Object.defineProperty(HTMLElement.prototype, "hidePopover", { configurable: true, value: function hide(this: HTMLElement) { delete this.dataset.popoverOpen; } });
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", { configurable: true, value: function show(this: HTMLDialogElement) { this.open = true; } });
  Object.defineProperty(HTMLDialogElement.prototype, "close", { configurable: true, value: function close(this: HTMLDialogElement) { this.open = false; } });
  vi.spyOn(Element.prototype, "matches").mockImplementation(function match(this: HTMLElement, selector: string) { return selector === ":popover-open" ? this.dataset.popoverOpen === "true" : matches.call(this, selector); });
  const rects = [new DOMRect(20, 20, 160, 44)];
  vi.spyOn(HTMLElement.prototype, "getClientRects").mockReturnValue(Object.assign(rects, { item: (index: number) => rects[index] ?? null }));
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(rects[0]!);
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
});
// 기능 : 모든 네이티브 대체와 렌더 수명을 복구한다.
afterEach(async () => {
  await act(async () => root.unmount()); host.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals();
  for (const [prototype, key, descriptor] of [[HTMLElement.prototype, "showPopover", originalShow], [HTMLElement.prototype, "hidePopover", originalHide], [HTMLDialogElement.prototype, "showModal", originalDialogShow], [HTMLDialogElement.prototype, "close", originalDialogClose]] as const) {
    if (descriptor) Object.defineProperty(prototype, key, descriptor); else Reflect.deleteProperty(prototype, key);
  }
});
// 기능 : 실제 메뉴 항목과 호출자 수명을 유지해 키·바깥 포커스·비활성 링크를 검증한다.
function MenuScreen({ disabledClick }: { disabledClick: () => void }) {
  const anchor = useRef<HTMLButtonElement>(null), [open, setOpen] = useState(false);
  return <><button ref={anchor} onClick={() => setOpen(value => !value)}>Open</button>
    {open && <Menu anchorRef={anchor} label="Actions" onClose={() => setOpen(false)}>
      <a href="#disabled" role="menuitem" tabIndex={-1} aria-disabled="true" onClick={disabledClick}>Disabled</a>
      <button id="first" role="menuitem" tabIndex={-1}>First</button><button id="last" role="menuitem" tabIndex={-1}>Last</button>
    </Menu>}<input id="outside" aria-label="Outside" /></>;
}
// 기능 : 합성 키의 취소와 DOM 초점을 확인한다.
async function key(target: Element, name: string, isComposing = false) {
  const event = new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, isComposing });
  await act(async () => target.dispatchEvent(event)); return event;
}
describe("TG04 overlays and feedback", () => {
  // 기능 : 중첩 확인창만 닫은 뒤 부모의 스크롤 잠금과 내부 호출자 초점을 유지한다.
  it("keeps the parent dialog active when the inner dialog closes", async () => {
    // 기능 : 두 네이티브 모달의 독립적인 열림 수명을 구성한다.
    function Nested() {
      const [inner, setInner] = useState(false);
      return <Dialog title="Parent" onClose={() => {}}><button id="inner-trigger" onClick={() => setInner(true)}>Open inner</button>
        {inner && <Dialog title="Inner" onClose={() => setInner(false)}><button>Inner action</button></Dialog>}
      </Dialog>;
    }
    await act(async () => root.render(<Nested />));
    const trigger = host.querySelector<HTMLButtonElement>("#inner-trigger")!;
    await act(async () => { trigger.focus(); trigger.click(); });
    expect(host.querySelectorAll("dialog")).toHaveLength(2);
    await act(async () => host.querySelectorAll("dialog")[1]!.dispatchEvent(new Event("cancel", { bubbles: true, cancelable: true })));
    expect(host.querySelectorAll("dialog")).toHaveLength(1); expect(document.body.style.overflow).toBe("hidden");
    expect(document.activeElement).toBe(trigger);
  });
  // 기능 : 공통 메뉴로 바뀌어도 직전 방문/사용자의 링크가 새 범위를 이동하거나 초점을 빼앗지 못하게 한다.
  it("preserves CreateMenu scope guards before React commits a scope change", async () => {
    let runtime: PreviewRuntime | undefined;
    // 기능 : 실제 목 실행 범위와 현재 라우터 주소를 관찰한다.
    function Scope() { runtime = usePreviewEnvironment().runtime; const location = useLocation(); return <output>{location.pathname + location.search + location.hash}</output>; }
    await act(async () => root.render(<AppProviders><MemoryRouter initialEntries={["/app?keep=current#origin"]}><Scope /><CreateMenu getEntryKey={() => "default"} /></MemoryRouter></AppProviders>));
    await act(async () => host.querySelector<HTMLButtonElement>(".app-new")!.click());
    const expense = host.querySelector<HTMLAnchorElement>('a[href*="create=expense"]')!;
    expect(expense.getAttribute("href")).toBe("/app?keep=current&create=expense#origin");
    await act(async () => {
      runtime!.setSession("preview-a");
      const focused = document.activeElement;
      const down = new MouseEvent("mousedown", { bubbles: true, cancelable: true, button: 0 });
      expense.dispatchEvent(down); expect(down.defaultPrevented).toBe(true); expect(document.activeElement).toBe(focused);
      expense.click();
    });
    expect(host.querySelector("output")?.textContent).toBe("/app?keep=current#origin");
    expect(host.querySelector('[role="menu"]')).toBeNull();
  });
  // 기능 : 비활성 항목을 건너뛰고 방향키/경계/Escape 복귀와 바깥 클릭의 자연 초점을 유지한다.
  it("navigates the menu and distinguishes Escape from outside selection", async () => {
    const disabled = vi.fn();
    await act(async () => root.render(<MenuScreen disabledClick={disabled} />));
    const trigger = host.querySelector("button")!; await act(async () => trigger.click());
    expect(document.activeElement).toBe(host.querySelector("#first"));
    await act(async () => host.querySelector<HTMLAnchorElement>('[aria-disabled="true"]')!.click()); expect(disabled).not.toHaveBeenCalled();
    await key(document.activeElement!, "End"); expect(document.activeElement).toBe(host.querySelector("#last"));
    await key(document.activeElement!, "ArrowDown"); expect(document.activeElement).toBe(host.querySelector("#first"));
    await key(document.activeElement!, "Escape", true); expect(host.querySelector('[role="menu"]')).not.toBeNull();
    await key(document.activeElement!, "Escape"); expect(host.querySelector('[role="menu"]')).toBeNull(); expect(document.activeElement).toBe(trigger);
    await act(async () => trigger.click());
    const outside = host.querySelector<HTMLInputElement>("#outside")!;
    await act(async () => { outside.dispatchEvent(new Event("pointerdown", { bubbles: true })); outside.focus(); });
    expect(host.querySelector('[role="menu"]')).toBeNull(); expect(document.activeElement).toBe(outside);
  });
  // 기능 : 위험 확인창은 취소에 초점을 두고 기능이 지정한 pending 취소 정책을 모든 닫기에 적용한다.
  it("keeps pending confirmation policy explicit", async () => {
    const close = vi.fn(), confirm = vi.fn();
    // 기능 : 같은 확인창의 pending 정책만 바꿔 열림/초점을 재생성하지 않는다.
    function screen(pending: boolean, cancelWhilePending = false) { return <ConfirmDialog title="Delete?" description="Stored values will be removed." confirmLabel="Delete" danger pending={pending} cancelWhilePending={cancelWhilePending} onClose={close} onConfirm={confirm} />; }
    await act(async () => root.render(screen(false)));
    expect(document.activeElement?.textContent).toBe("취소");
    await act(async () => root.render(screen(true)));
    const dialog = host.querySelector("dialog")!, cancel = new Event("cancel", { cancelable: true });
    await act(async () => dialog.dispatchEvent(cancel));
    expect(cancel.defaultPrevented).toBe(true); expect(close).not.toHaveBeenCalled();
    expect(host.querySelector<HTMLButtonElement>(".button--danger")?.disabled).toBe(true);
    await act(async () => root.render(screen(true, true)));
    await act(async () => dialog.dispatchEvent(new Event("cancel", { cancelable: true })));
    expect(close).toHaveBeenCalledTimes(1); expect(confirm).not.toHaveBeenCalled();
  });
  // 기능 : 상태 메시지와 토스트는 언어 변경으로 작업을 반복하지 않으며 재시도 대기와 명시적 닫기를 유지한다.
  it("localizes cached feedback without retrying or stealing focus", async () => {
    const retry = vi.fn(), dismiss = vi.fn();
    const storage = { getItem: () => "en", setItem: () => {} };
    // 기능 : 메시지 수명은 유지하며 재시도 대기 상태만 반영한다.
    function screen(pending: boolean) { return <LocaleProvider storage={storage}><LanguageSelector /><input aria-label="Draft" /><StatusPanel kind="error" message={{ key: "common.errorMessage" }} onRetry={retry} retrying={pending} /><Toast message={{ key: "feedback.clientCreated" }} onDismiss={dismiss} /></LocaleProvider>; }
    await act(async () => root.render(screen(false))); const input = host.querySelector("input")!; input.focus();
    for (const language of ["ko", "ja", "en"]) await act(async () => { const select = host.querySelector("select")!; select.value = language; select.dispatchEvent(new Event("change", { bubbles: true })); });
    expect(document.activeElement).toBe(input); expect(retry).not.toHaveBeenCalled(); expect(dismiss).not.toHaveBeenCalled();
    await act(async () => host.querySelector<HTMLButtonElement>(".status-panel .button")!.click()); expect(retry).toHaveBeenCalledTimes(1);
    await act(async () => root.render(screen(true)));
    await act(async () => host.querySelector<HTMLButtonElement>(".status-panel .button")!.click()); expect(retry).toHaveBeenCalledTimes(1);
    await act(async () => host.querySelector<HTMLButtonElement>(".toast__close")!.click()); expect(dismiss).toHaveBeenCalledTimes(1);
  });
});
