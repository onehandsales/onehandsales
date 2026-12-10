import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Dialog } from "./dialog";

let host: HTMLDivElement, root: Root;
const originalShow = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, "showModal");
const originalClose = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, "close");
// 기능 : 네이티브 모달·레이아웃을 대체하여 공통 Tab 경계의 DOM 계약만 검증한다.
beforeEach(() => {
  host = document.createElement("div"); document.body.append(host); root = createRoot(host);
  // 기능 : jsdom에서 누락된 네이티브 표시를 open 속성으로만 대체한다.
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", { configurable: true, value: function show(this: HTMLDialogElement) { this.open = true; } });
  // 기능 : 네이티브 닫기의 open 속성만 대체한다.
  Object.defineProperty(HTMLDialogElement.prototype, "close", { configurable: true, value: function close(this: HTMLDialogElement) { this.open = false; } });
  vi.spyOn(HTMLElement.prototype, "getClientRects").mockReturnValue([{}] as unknown as DOMRectList);
});
// 기능 : 모달과 브라우저 대체를 정리하여 다음 테스트의 초점·스크롤에 영향을 주지 않는다.
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.restoreAllMocks();
  if (originalShow) Object.defineProperty(HTMLDialogElement.prototype, "showModal", originalShow); else Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal");
  if (originalClose) Object.defineProperty(HTMLDialogElement.prototype, "close", originalClose); else Reflect.deleteProperty(HTMLDialogElement.prototype, "close");
});
// 기능 : 마지막 Tab 경계를 넘는 합성 입력의 취소 여부와 실제 DOM 초점을 반환한다.
async function tab(target: HTMLElement, shiftKey = false) {
  target.focus(); const event = new KeyboardEvent("keydown", { key: "Tab", shiftKey, bubbles: true, cancelable: true });
  await act(async () => target.dispatchEvent(event)); return event;
}
describe("G84 modal sequential focus boundaries", () => {
  // 기능 : 파일 선택 취소는 미저장 모달을 유지하고 모달 자체의 native 취소만 부모에 전달한다.
  it("B03 distinguishes a bubbling file chooser cancel from dialog cancellation", async () => {
    const close = vi.fn();
    await act(async () => root.render(<Dialog title="Local image" onClose={close}><input type="file" aria-label="Local file"/><input aria-label="Draft" defaultValue="Keep my draft"/></Dialog>));
    const dialog = host.querySelector("dialog")!, file = host.querySelector<HTMLInputElement>('[type="file"]')!;
    await act(async () => file.dispatchEvent(new Event("cancel", { bubbles: true })));
    expect(close).not.toHaveBeenCalled(); expect(dialog.open).toBe(true);
    expect(host.querySelector<HTMLInputElement>('[aria-label="Draft"]')!.value).toBe("Keep my draft");
    const cancel = new Event("cancel", { cancelable: true });
    await act(async () => dialog.dispatchEvent(cancel));
    expect(cancel.defaultPrevented).toBe(true); expect(close).toHaveBeenCalledOnce();
  });
  // 기능 : 제출 뒤 본문이 줄어 배경에 닿은 연속 클릭은 무시하고 새 단일 배경 클릭은 닫는다.
  it("does not turn a second click after content shrinks into backdrop cancellation", async () => {
    const close = vi.fn();
    await act(async () => root.render(<Dialog title="Saving expense" onClose={close}><button>Retry</button></Dialog>));
    const dialog = host.querySelector("dialog")!;
    // 기능 : 네이티브 재현에서 관찰한 배경 포인터와 클릭 횟수만 DOM 회귀 입력으로 전달한다.
    async function backdrop(detail: number, cancel = false) {
      await act(async () => {
        for (const type of ["pointerdown", ...(cancel ? ["pointercancel"] : []), "pointerup"]) {
          const event = new MouseEvent(type, { bubbles: true, button: 0 });
          Object.defineProperty(event, "pointerId", { value: 1 }); dialog.dispatchEvent(event);
        }
        dialog.dispatchEvent(new MouseEvent("click", { bubbles: true, detail }));
      });
    }
    await backdrop(2); expect(close).not.toHaveBeenCalled();
    await backdrop(1, true); expect(close).not.toHaveBeenCalled();
    await backdrop(1); expect(close).toHaveBeenCalledTimes(1);
  });
  // 기능 : 닫힌 모달 안의 초점은 호출자로 돌리되 이미 다른 제어를 선택했다면 그대로 둔다.
  it.each([false, true])("restores only dialog-owned focus when external focus is %s", async external => {
    // 기능 : 모달 종료 전후에도 호출자와 별도 제어의 DOM 수명을 유지한다.
    function screen(open: boolean) { return <><button id="trigger">Open</button><button id="outside">Other control</button>{open && <Dialog title="Focus lifetime" onClose={() => {}}><button>Inside</button></Dialog>}</>; }
    await act(async () => root.render(screen(false)));
    const trigger = host.querySelector<HTMLButtonElement>("#trigger")!, outside = host.querySelector<HTMLButtonElement>("#outside")!;
    trigger.focus(); await act(async () => root.render(screen(true)));
    if (external) outside.focus();
    await act(async () => root.render(screen(false)));
    expect(document.activeElement === (external ? outside : trigger)).toBe(true);
    expect(document.body.style.overflow).not.toBe("hidden");
  });
  // 기능 : 포인터 전용 선택지와 inert 요소를 마지막 Tab 위치로 잘못 사용하지 않는다.
  it("skips negative tab stops and inert controls when wrapping", async () => {
    await act(async () => root.render(<Dialog title="Header options" onClose={() => {}}><button id="last">Save</button><button tabIndex={-1}>Pointer option</button><div inert><button>Inactive option</button></div></Dialog>));
    const first = host.querySelector<HTMLElement>(".dialog__header select")!;
    expect((await tab(host.querySelector<HTMLElement>("#last")!)).defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(first);
    await tab(first, true); expect(document.activeElement).toBe(host.querySelector("#last"));
  });
  // 기능 : 접힌 details의 summary도 순환 경계에 포함하여 키보드 접근을 건너뛰지 않는다.
  it("includes a native disclosure after the last action", async () => {
    await act(async () => root.render(<Dialog title="Local controls" onClose={() => {}}><button id="action">Review</button><details><summary>More controls</summary></details></Dialog>));
    expect((await tab(host.querySelector<HTMLElement>("#action")!)).defaultPrevented).toBe(false);
    await tab(host.querySelector<HTMLElement>("summary")!);
    expect(document.activeElement).toBe(host.querySelector(".dialog__header select"));
  });
});
