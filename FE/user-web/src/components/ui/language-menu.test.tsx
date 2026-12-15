import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { LanguageSelector } from "./language-selector";
import { LocaleProvider } from "@/lib/i18n/locale-provider";
import { mockNativePopover } from "@/test/native-popover";

let host: HTMLDivElement, root: Root, restorePopover: () => void;
const writeLocale = vi.fn();
// 기능 : 언어 선택과 초점 수명을 독립 문서에서 검증하고 네이티브 팝오버 표시만 대체한다.
beforeEach(async () => {
  restorePopover = mockNativePopover(); writeLocale.mockClear();
  host = document.createElement("div"); document.body.append(host); root = createRoot(host);
  await act(async () => root.render(<LocaleProvider storage={{ getItem: () => null, setItem: writeLocale }}>
    <LanguageSelector variant="menu" /><input aria-label="Draft" defaultValue="한손 山田 Client" />
  </LocaleProvider>));
});
// 기능 : 문서와 브라우저 API 대체를 정리한다.
afterEach(async () => {
  await act(async () => root.unmount()); host.remove(); restorePopover(); vi.restoreAllMocks(); vi.unstubAllGlobals();
});
// 기능 : 실제 헤더 버튼의 초점과 클릭을 재현한다.
async function openMenu() {
  const trigger = host.querySelector<HTMLButtonElement>(".language-menu-trigger")!;
  await act(async () => { trigger.focus(); trigger.click(); }); return trigger;
}
// 기능 : 메뉴 초점에서 입력 조합을 포함한 키 이벤트를 전달한다.
async function key(name: string, isComposing = false) {
  const event = new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, isComposing });
  await act(async () => document.activeElement?.dispatchEvent(event)); return event;
}

// 기능 : 탐색만으로 언어를 바꾸지 않고 현재 선택·순환·경계·취소 복귀를 보장한다.
it("opens on the selected language and cancels keyboard navigation without changing it", async () => {
  const trigger = await openMenu();
  expect(document.activeElement?.getAttribute("lang")).toBe("ko");
  await key("ArrowUp"); expect(document.activeElement?.getAttribute("lang")).toBe("en");
  await key("ArrowDown"); expect(document.activeElement?.getAttribute("lang")).toBe("ko");
  await key("End"); expect(document.activeElement?.getAttribute("lang")).toBe("en");
  await key("Home"); expect(document.activeElement?.getAttribute("lang")).toBe("ko");
  expect(writeLocale).not.toHaveBeenCalled();
  await key("Escape"); expect(host.querySelector('[role="menu"]')).toBeNull(); expect(document.activeElement).toBe(trigger);
});

// 기능 : 세 언어 선택에서 입력 노드와 원문을 유지하고 선택 표시와 버튼 초점을 갱신한다.
it("changes all three languages without replacing drafts", async () => {
  const draft = host.querySelector("input")!;
  for (const locale of ["ja", "en", "ko"]) {
    const trigger = await openMenu();
    await act(async () => host.querySelector<HTMLButtonElement>(`[role="menuitemradio"][lang="${locale}"]`)!.click());
    expect(document.documentElement.lang).toBe(locale); expect(document.activeElement).toBe(trigger);
    expect(host.querySelector("input")).toBe(draft); expect(draft.value).toBe("한손 山田 Client");
    await openMenu(); expect(host.querySelector('[aria-checked="true"]')?.getAttribute("lang")).toBe(locale); await key("Escape");
  }
  expect(writeLocale).toHaveBeenCalledTimes(3);
});

// 기능 : 바깥 클릭과 Tab 이동은 기존 입력에 초점을 남기고 언어를 확정하지 않는다.
it.each(["pointer", "tab"])("closes on %s without stealing outside focus", async method => {
  await openMenu(); const outside = host.querySelector("input")!;
  if (method === "tab") await key("Tab");
  await act(async () => {
    if (method === "pointer") outside.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    outside.focus();
  });
  expect(host.querySelector('[role="menu"]')).toBeNull(); expect(document.activeElement).toBe(outside); expect(writeLocale).not.toHaveBeenCalled();
});

// 기능 : 조합 중 Escape는 메뉴를 유지하고 버튼 방향키도 조합 중에는 메뉴를 열지 않는다.
it("guards composition and opens by arrow key after composition finishes", async () => {
  const trigger = host.querySelector<HTMLButtonElement>(".language-menu-trigger")!;
  trigger.focus(); await key("ArrowDown", true); expect(host.querySelector('[role="menu"]')).toBeNull();
  await key("ArrowDown"); expect(host.querySelector('[role="menu"]')).not.toBeNull();
  expect((await key("Escape", true)).defaultPrevented).toBe(true); expect(host.querySelector('[role="menu"]')).not.toBeNull();
  await key("Escape"); expect(document.activeElement).toBe(trigger);
});
