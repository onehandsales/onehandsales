import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "@/lib/i18n/locale-provider";
import { PublicHeader } from "./public-header";
import { PublicProvider } from "./public-provider";

let container: HTMLDivElement;
let root: Root;
let desktop: boolean;
let layoutListeners: Set<() => void>;

// 기능 : 실제 공개 헤더를 jsdom에 연결하고 화면 폭의 환경 신호만 대체한다.
beforeEach(async () => {
  desktop = true;
  layoutListeners = new Set();
  vi.stubGlobal("matchMedia", (query: string) => ({
    get matches() { return desktop; }, media: query,
    addEventListener: (_type: string, listener: () => void) => layoutListeners.add(listener),
    removeEventListener: (_type: string, listener: () => void) => layoutListeners.delete(listener),
  }));
  window.history.replaceState(null, "", "/");
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  await act(async () => root.render(<LocaleProvider storage={{ getItem: () => "en", setItem: () => {} }}><BrowserRouter><PublicProvider resetRevision={0}>
    <PublicHeader /><button data-outside>Outside</button>
  </PublicProvider></BrowserRouter></LocaleProvider>));
});

// 기능 : 헤더의 전역 리스너와 대체한 환경을 각 검증 뒤 정리한다.
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

// 기능 : 필수 요소의 누락을 즉시 실패로 판정한다.
function element<T extends HTMLElement = HTMLElement>(selector: string): T {
  const value = container.querySelector<T>(selector);
  if (!value) throw new Error(`Missing element: ${selector}`);
  return value;
}

// 기능 : 공개 탐색의 이름으로 메뉴 트리거를 찾는다.
function trigger(name: string) {
  const value = [...container.querySelectorAll<HTMLButtonElement>("#public-navigation button")].find(button => button.textContent === name);
  if (!value) throw new Error(`Missing trigger: ${name}`);
  return value;
}

// 기능 : React의 포인터 진입·이탈을 파일 산출물 없이 합성한다.
async function pointer(target: HTMLElement, type: "pointerover" | "pointerout", pointerType = "mouse") {
  const event = new MouseEvent(type, { bubbles: true, relatedTarget: document.body });
  Object.defineProperty(event, "pointerType", { value: pointerType });
  await act(async () => target.dispatchEvent(event));
}

// 기능 : 실제 DOM 초점을 이동해 공개 헤더의 focus·blur 처리를 실행한다.
async function focus(target: HTMLElement) { await act(async () => target.focus()); }

// 기능 : 키보드 이벤트로 메뉴 닫기와 템플릿 선택을 실행한다.
async function key(target: HTMLElement, value: string) {
  await act(async () => target.dispatchEvent(new KeyboardEvent("keydown", { key: value, bubbles: true, cancelable: true })));
}

// 기능 : 실제 프레임 경계까지 기다려 스크롤 방향과 헤더 표시 상태를 함께 확인한다.
async function scrollToPosition(value: number) {
  await act(async () => {
    vi.stubGlobal("scrollY", value);
    window.dispatchEvent(new Event("scroll"));
    await new Promise(resolve => requestAnimationFrame(resolve));
  });
}

describe("home header scroll", () => {
  // 기능 : 아래로 내릴 때 숨고 작은 반동은 무시하며 위쪽과 문서 처음에서 복귀하는지 확인한다.
  it("hides down, ignores jitter, and reveals up or at the top", async () => {
    await scrollToPosition(160);
    expect(element("header").dataset.scrollHidden).toBe("true");
    await scrollToPosition(155);
    expect(element("header").dataset.scrollHidden).toBe("true");
    await scrollToPosition(120);
    expect(element("header").dataset.scrollHidden).toBe("false");
    await scrollToPosition(200);
    await scrollToPosition(0);
    expect(element("header").dataset.scrollHidden).toBe("false");
  });

  // 기능 : 화면 밖 헤더의 키보드 초점과 열린 메뉴를 숨기지 않는지 확인한다.
  it("reveals on focus and preserves an open menu", async () => {
    await scrollToPosition(160);
    await focus(element(".public-logo"));
    expect(element("header").dataset.scrollHidden).toBe("false");
    await scrollToPosition(240);
    expect(element("header").dataset.scrollHidden).toBe("false");
    await focus(element("[data-outside]"));
    await pointer(trigger("Product"), "pointerover");
    await scrollToPosition(400);
    expect(element("header").dataset.scrollHidden).toBe("false");
    expect(container.querySelector("#public-mega-menu")).not.toBeNull();
  });

  // 기능 : 모바일도 같은 스크롤 동작을 제공하고 메뉴가 열린 동안에는 탐색을 유지한다.
  it("supports mobile scroll while keeping the mobile menu visible", async () => {
    await act(async () => { desktop = false; layoutListeners.forEach(listener => listener()); });
    await scrollToPosition(160);
    expect(element("header").dataset.scrollHidden).toBe("true");
    await act(async () => element<HTMLButtonElement>(".public-mobile-toggle").click());
    await scrollToPosition(280);
    expect(element("header").dataset.scrollHidden).toBe("false");
    expect(element("header").dataset.mobileOpen).toBe("true");
  });

  // 기능 : 공개 홈을 벗어나면 스크롤 숨김 상태와 리스너가 다른 공개 페이지에 남지 않는지 확인한다.
  it("restores the regular header after navigating away from home", async () => {
    await scrollToPosition(160);
    await act(async () => { window.history.pushState(null, "", "/crm"); window.dispatchEvent(new PopStateEvent("popstate")); });
    await scrollToPosition(320);
    expect(element("header").dataset.homeScroll).toBe("false");
    expect(element("header").dataset.scrollHidden).toBe("false");
  });
});

describe("public menu focus across pointer and keyboard input", () => {
  // 기능 : 열린 패널을 트리거 바로 다음 DOM 순서에 두고 실제 링크를 탭으로 찾을 수 있게 한다.
  it("places the open panel after its trigger inside the navigation", async () => {
    const product = trigger("Product");
    await act(async () => product.click());
    const panel = element("#public-mega-menu");
    expect(product.getAttribute("aria-controls")).toBe(panel.id);
    expect(product.nextElementSibling).toBe(panel);
    expect(panel.closest("nav")).toBe(element("#public-navigation"));
  });

  // 기능 : 조합 중이거나 다른 제어가 소비한 Escape가 메뉴를 닫거나 초점을 빼앗지 않는지 확인한다.
  it.each(["composing", "legacy", "handled"])("preserves the menu on %s Escape", async function preserveComposition(kind) {
    await pointer(trigger("Product"), "pointerover");
    const link = element('#public-mega-menu a[href="/crm"]');
    await focus(link);
    const event = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true,
      isComposing: kind === "composing", keyCode: kind === "legacy" ? 229 : 27 });
    if (kind === "handled") event.preventDefault();
    await act(async () => link.dispatchEvent(event));
    expect(link.isConnected).toBe(true);
    expect(document.activeElement).toBe(link);
    await key(link, "Escape");
    expect(document.activeElement).toBe(trigger("Product"));
    expect(container.querySelector("#public-mega-menu")).toBeNull();
  });

  // 기능 : 입력 조합 키를 템플릿 방향 이동으로 소비하지 않고 다음 일반 방향키는 허용하는지 확인한다.
  it.each([true, false])("ignores composition category keys (native composing: %s)", async function preserveCategory(composing) {
    await pointer(trigger("Templates"), "pointerover");
    const tab = element("#template-tab-0");
    await focus(tab);
    const event = new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true,
      isComposing: composing, keyCode: composing ? 40 : 229 });
    await act(async () => tab.dispatchEvent(event));
    expect(tab.getAttribute("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(tab);
    expect(event.defaultPrevented).toBe(false);
    await key(tab, "ArrowDown");
    expect(element("#template-tab-1").getAttribute("aria-selected")).toBe("true");
  });

  it("keeps a focused menu link mounted when the pointer leaves, then closes on outside focus", async () => {
    await pointer(trigger("Product"), "pointerover");
    const crm = element<HTMLAnchorElement>('#public-mega-menu a[href="/crm"]');
    await focus(crm);
    await pointer(element("header"), "pointerout");
    expect(document.activeElement).toBe(crm);
    expect(crm.isConnected).toBe(true);
    expect(trigger("Product").getAttribute("aria-expanded")).toBe("true");
    await focus(element("[data-outside]"));
    expect(container.querySelector("#public-mega-menu")).toBeNull();
  });

  it("does not remove a focused panel on incidental hover over another menu", async () => {
    await pointer(trigger("Product"), "pointerover");
    const crm = element<HTMLAnchorElement>('#public-mega-menu a[href="/crm"]');
    await focus(crm);
    await pointer(trigger("Industries"), "pointerover");
    expect(document.activeElement).toBe(crm);
    expect(crm.isConnected).toBe(true);
    await act(async () => trigger("Industries").click());
    expect(trigger("Industries").getAttribute("aria-expanded")).toBe("true");
  });

  it("keeps the keyboard-selected template and focused link on incidental category hover", async () => {
    await pointer(trigger("Templates"), "pointerover");
    await focus(element("#template-tab-0"));
    await key(element("#template-tab-0"), "ArrowDown");
    const selected = element("#template-tab-1");
    await pointer(element("#template-tab-2"), "pointerover");
    expect(selected.getAttribute("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(selected);
    const link = element<HTMLAnchorElement>("#template-panel a");
    await focus(link);
    await pointer(element("#template-tab-2"), "pointerover");
    expect(document.activeElement).toBe(link);
    expect(link.isConnected).toBe(true);
    await act(async () => element("#template-tab-2").click());
    expect(element("#template-tab-2").getAttribute("aria-selected")).toBe("true");
  });

  it("still switches mouse-only menus and categories and closes on pointer exit", async () => {
    await pointer(trigger("Product"), "pointerover");
    await pointer(trigger("Resources"), "pointerover");
    expect(element<HTMLAnchorElement>('#public-mega-menu a[href="/blog"]').href).toContain("/blog");
    await pointer(trigger("Templates"), "pointerover");
    await pointer(element("#template-tab-2"), "pointerover");
    expect(element("#template-tab-2").getAttribute("aria-selected")).toBe("true");
    await pointer(element("header"), "pointerout");
    expect(container.querySelector("#public-mega-menu")).toBeNull();
  });

  it("returns focus to the trigger on Escape and keeps outside-pointer focus intact", async () => {
    await pointer(trigger("Product"), "pointerover");
    await focus(element('#public-mega-menu a[href="/crm"]'));
    await key(document.activeElement as HTMLElement, "Escape");
    expect(document.activeElement).toBe(trigger("Product"));
    expect(container.querySelector("#public-mega-menu")).toBeNull();
    await act(async () => trigger("Product").click());
    await focus(element("[data-outside]"));
    await act(async () => element("[data-outside]").dispatchEvent(new MouseEvent("pointerdown", { bubbles: true })));
    expect(document.activeElement).toBe(element("[data-outside]"));
    expect(container.querySelector("#public-mega-menu")).toBeNull();
  });

  it("ignores touch hover and restores focus when desktop navigation becomes mobile", async () => {
    await pointer(trigger("Product"), "pointerover", "touch");
    expect(container.querySelector("#public-mega-menu")).toBeNull();
    await pointer(trigger("Product"), "pointerover");
    await focus(element('#public-mega-menu a[href="/crm"]'));
    await act(async () => { desktop = false; layoutListeners.forEach(listener => listener()); });
    const toggle = element<HTMLButtonElement>(".public-mobile-toggle");
    expect(document.activeElement).toBe(toggle);
    expect(container.querySelector("#public-mega-menu")).toBeNull();
    await act(async () => toggle.click());
    await act(async () => trigger("Templates").click());
    await act(async () => toggle.click());
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(container.querySelector("#public-mega-menu")).toBeNull();
  });

  // 기능 : 폭이 좁아져 인증·언어 제어가 접힐 때 초점을 메뉴 버튼으로 복구하고 다시 접근할 수 있게 한다.
  it("recovers focused auth controls when the compact header hides them", async () => {
    const language = element<HTMLButtonElement>(".public-auth-links .language-menu-trigger");
    await focus(language);
    await act(async () => { desktop = false; layoutListeners.forEach(listener => listener()); });
    const toggle = element<HTMLButtonElement>(".public-mobile-toggle");
    expect(document.activeElement).toBe(toggle);
    expect(element("header").getAttribute("data-mobile-open")).toBe("false");
    await act(async () => toggle.click());
    expect(element("header").getAttribute("data-mobile-open")).toBe("true");
    await focus(language);
    await act(async () => { desktop = true; layoutListeners.forEach(listener => listener()); });
    expect(document.activeElement).toBe(language);
  });
});
