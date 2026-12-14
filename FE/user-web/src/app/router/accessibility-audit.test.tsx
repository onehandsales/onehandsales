import { act } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "./router";

const app = setupPreviewApp("/app?keep=audit#scope");
// 기능 : 합성 키 입력으로 앱의 핸들러 계약만 확인하며 실제 OS 키보드 검증과 구분한다.
async function key(selector: string, value: string, composing = false) {
  await act(async () => app.element(selector).dispatchEvent(new KeyboardEvent("keydown", { key: value, isComposing: composing, bubbles: true, cancelable: true })));
}

describe("G84 shared navigation accessibility", () => {
  // 기능 : jsdom에서 실제 메뉴 항목의 표시 영역만 대체하고 Chrome에서 네이티브 초점을 확인한다.
  beforeEach(function measureMenuItems() {
    const measure = HTMLElement.prototype.getClientRects;
    const rects = [new DOMRect(0, 0, 160, 44)];
    vi.spyOn(HTMLElement.prototype, "getClientRects").mockImplementation(function menuItemRects(this: HTMLElement) {
      return this.matches('[role="menuitem"]:not([hidden])')
        ? Object.assign(rects, { item: (index: number) => rects[index] ?? null })
        : measure.call(this);
    });
  });
  for (const [selector, value] of [
    [".preview-tools label:first-of-type select", "preview-b"],
    [".preview-tools label:nth-of-type(2) select", "studio-a-two"],
    [".preview-tools label:nth-of-type(3) select", "slow"],
  ] as const) {
    // 기능 : 이전 실행 범위에서 열린 생성 메뉴가 새 사용자·작업공간·시나리오로 이어지지 않게 확인한다.
    it(`discards New menu when scope changes to ${value}`, async () => {
      await app.click(".app-new");
      expect(app.element('[role="menu"]')).toBeTruthy();
      await app.choose(selector, value);
      expect(document.querySelector('.app-create-menu [role="menu"]')).toBeNull();
    });
  }
  // 기능 : 같은 실행 범위를 다시 선택하면 현재 메뉴와 키보드 위치를 보존한다.
  it("preserves the menu for the same workspace and restores its trigger on Escape", async () => {
    await app.click(".app-new");
    await app.choose(".preview-tools label:nth-of-type(2) select", "studio-a");
    expect(app.element('[role="menuitem"]')).toBe(document.activeElement);
    await key('[role="menuitem"]', "Escape");
    expect(document.querySelector('[role="menu"]')).toBeNull();
    expect(document.activeElement).toBe(app.element(".app-new"));
  });
  // 기능 : 메뉴의 Space 조작은 실제 고객 생성 경로로 한 번 이동하며 출발 state를 잃지 않는다.
  it("activates a menu link with Space and preserves the client origin", async () => {
    await act(async () => router.navigate("/app?keep=audit#scope", { state: { audit: "origin" } }));
    await app.click(".app-new");
    await key('[role="menuitem"]', " ");
    expect(router.state.location.search).toBe("?keep=audit&create=client");
    expect(router.state.location.hash).toBe("#scope");
    expect(router.state.location.state).toEqual({ audit: "origin" });
    expect(document.querySelectorAll("dialog[open]")).toHaveLength(1);
  });
  // 기능 : 포인터 진입도 동일한 고객 초안과 출발 문맥을 사용한다.
  it("preserves state when opening the client draft by pointer", async () => {
    await act(async () => router.navigate("/app?keep=audit#scope", { state: { audit: "pointer" } }));
    await app.click(".app-new"); await app.click('[role="menuitem"]');
    expect(router.state.location.state).toEqual({ audit: "pointer" });
  });
  // 기능 : 조합 입력의 방향키는 메뉴를 열거나 현재 선택을 이동시키지 않는다.
  it("ignores composing navigation keys", async () => {
    await key(".app-new", "ArrowDown", true);
    expect(document.querySelector('[role="menu"]')).toBeNull();
    await app.click(".app-new"); const first = document.activeElement;
    await key('[role="menuitem"]', "ArrowDown", true);
    expect(document.activeElement).toBe(first);
  });
  // 기능 : 내부 경로의 문서 제목이 공통 기본 제목에 덮이지 않고 화면을 구분한다.
  it("identifies the dashboard and invoice page in document titles", async () => {
    expect(document.title).toBe("Workspace | OneHand CRM");
    await app.navigate("/app/invoices");
    await app.waitFor(() => expect(document.title).toBe("Invoices | OneHand CRM"));
  });
});
