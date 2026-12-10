import { mockNativePopover } from "./native-popover";
import type { Locale } from "@/lib/i18n/locale";
import { act, StrictMode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, vi } from "vitest";
import { App } from "@/app/app";
import { router } from "@/app/router/router";

// 기능 : 실제 앱/저장소와 선택적 StrictMode로 연결을 검증하고 브라우저 미지원 기능만 대체한다.
export function setupPreviewApp(startPath: string, strict = false, locale: Locale = "en") {
  let container: HTMLDivElement; let root: Root;
  let restorePopover: () => void; let previousLocale: string | null;
  const originalShow = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, "showModal");
  const originalClose = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, "close");
  const originalScroll = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollIntoView");
  // 기능 : 지정한 필수 요소가 없으면 시나리오를 실패시킨다.
  function element<T extends HTMLElement = HTMLElement>(selector: string): T { const node = container.querySelector<T>(selector); if (!node) throw new Error(`Missing: ${selector}`); return node; }
  // 기능 : 실제 라우터에서 경로·query·hash와 새 이력 항목을 적용한다.
  async function navigate(path: string) { await act(async () => router.navigate(path)); }
  // 기능 : 실제 버튼이나 링크를 클릭한다.
  async function click(selector: string) { if (!container.querySelector(selector)) await waitFor(() => { element(selector); }); await act(async () => element(selector).click()); }
  // 기능 : 선택 제어의 change 이벤트를 전달한다.
  async function choose(selector: string, value: string) {
    if (selector === "[data-virtual-card]") {
      await input("#cardholder-name", "Alex"); await input("[data-card-number]", value === "virtual-invalid" ? "4242424242424241" : "4242424242424242");
      await input('[aria-label="Expiry date"]', value === "virtual-expired" ? "01 / 20" : "12 / 99"); await input('[aria-label="Security code"]', "123"); return;
    }
    if (/Bonsai demo code|Stripe demo code/.test(selector)) { for (let index = 0; index < 6; index++) await input(`[aria-label="Digit ${index + 1}"]`, value[index] ?? ""); return; }
    await act(async () => { const node = element<HTMLSelectElement>(selector); node.value = value; node.dispatchEvent(new Event("change", { bubbles: true })); });
  }
  // 기능 : React 제어 입력에 네이티브 값과 input 이벤트를 전달한다.
  async function input(selector: string, value: string) { if (!container.querySelector(selector)) await waitFor(() => { element(selector); }); await act(async () => { const node = element<HTMLInputElement>(selector); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(node, value); node.dispatchEvent(new Event("input", { bubbles: true })); }); }
  // 기능 : 실제 목 지연과 React 완료 렌더를 기다린다.
  async function settle(ms = 400) { await act(async () => { await new Promise(resolve => setTimeout(resolve, ms)); }); }
  // 기능 : 비동기 검증 재시도 사이에도 React 변경을 act 안에서 처리한다.
  async function waitFor(assertion: () => void, timeout = 3000) { const deadline = Date.now() + timeout; while (true) { await settle(100); try { assertion(); return; } catch (error) { if (Date.now() >= deadline) throw error; } } }
  // 기능 : 각 테스트에 새 공급자를 만들고 명시적인 로컬 소유자 문맥으로 진입한다.
  beforeEach(async () => {
    previousLocale = localStorage.getItem("onehand.locale"); localStorage.setItem("onehand.locale", locale);
    restorePopover = mockNativePopover();
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: true, media: query, addEventListener() {}, removeEventListener() {} }));
    vi.stubGlobal("scrollTo", () => {});
    vi.stubGlobal("IntersectionObserver", class { observe() {} disconnect() {} unobserve() {} });
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", { configurable: true, value: vi.fn() });
    // 기능 : 모달의 open 속성만 대체하며 네이티브 초점 잠금 검증으로 간주하지 않는다.
    Object.defineProperty(HTMLDialogElement.prototype, "showModal", { configurable: true, value: function showModal(this: HTMLDialogElement) { this.open = true; } });
    // 기능 : 모달 닫기 속성을 동기화한다.
    Object.defineProperty(HTMLDialogElement.prototype, "close", { configurable: true, value: function close(this: HTMLDialogElement) { this.open = false; } });
    container = document.createElement("div"); document.body.append(container); root = createRoot(container);
    await router.navigate("/components", { replace: true }); await act(async () => root.render(strict ? <StrictMode><App /></StrictMode> : <App />));
    await choose(".preview-tools label:first-of-type select", "preview-a"); await navigate(startPath); await settle();
  });
  // 기능 : 지연 작업과 공급자·브라우저 대체를 해제하여 다음 실행에 상태가 남지 않게 한다.
  afterEach(async () => {
    await act(async () => root.unmount()); container.remove(); restorePopover();
    if (previousLocale === null) localStorage.removeItem("onehand.locale"); else localStorage.setItem("onehand.locale", previousLocale); vi.restoreAllMocks(); vi.unstubAllGlobals();
    if (originalShow) Object.defineProperty(HTMLDialogElement.prototype, "showModal", originalShow); else Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal");
    if (originalClose) Object.defineProperty(HTMLDialogElement.prototype, "close", originalClose); else Reflect.deleteProperty(HTMLDialogElement.prototype, "close");
    if (originalScroll) Object.defineProperty(HTMLElement.prototype, "scrollIntoView", originalScroll); else Reflect.deleteProperty(HTMLElement.prototype, "scrollIntoView");
  });
  return { element, navigate, click, choose, input, settle, waitFor };
}
