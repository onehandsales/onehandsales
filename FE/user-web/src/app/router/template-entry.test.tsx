import { LocaleProvider } from "@/lib/i18n/locale-provider";
import { loginThroughForm } from "@/test/auth-flow";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RouterProvider } from "react-router-dom";
import { AppProviders } from "../providers/app-providers";
import { usePreviewEnvironment, type PreviewRuntime } from "@/features/preview";
import { usePublicExperience } from "@/features/public-web";
import { router } from "./router";

let container: HTMLDivElement;
let root: Root;
let runtime: PreviewRuntime;
let publicState: ReturnType<typeof usePublicExperience>;
// 기능 : 실제 앱 공급자의 실행 범위와 공개 인계를 읽어 외부 효과 없는 상태 변화를 확인한다.
function ScopeProbe() { runtime = usePreviewEnvironment().runtime; publicState = usePublicExperience(); return null; }
// 기능 : 제품과 같은 공급자·라우터 조립에 읽기 전용 관찰자만 추가한다.
function TestApp() { return <LocaleProvider storage={{ getItem: () => "en", setItem: () => {} }}><AppProviders><ScopeProbe /><RouterProvider router={router} /></AppProviders></LocaleProvider>; }
const quote = "/quote-template/ecommerce-website";
const scrollDescriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollIntoView");
const dialogMethods = ["showModal", "close"] as const;
const dialogDescriptors = dialogMethods.map(name => Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, name));

// 기능 : 실제 앱과 브라우저 라우터를 연결하고 jsdom에 없는 레이아웃·모달 API만 대체한다.
beforeEach(async () => {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(min-width: 992px)", media: query, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("scrollTo", () => {});
  vi.stubGlobal("IntersectionObserver", class { observe() {} disconnect() {} unobserve() {} });
  Object.defineProperty(HTMLElement.prototype, "scrollIntoView", { configurable: true, value() {} });
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", { configurable: true, value(this: HTMLDialogElement) { this.open = true; } });
  Object.defineProperty(HTMLDialogElement.prototype, "close", { configurable: true, value(this: HTMLDialogElement) { this.open = false; } });
  container = document.createElement("div"); document.body.append(container); root = createRoot(container);
  await router.navigate("/templates", { replace: true });
  await act(async () => root.render(<TestApp />)); await settle(130);
});

// 기능 : 공급자·조회 수명을 종료하고 테스트에서 대체한 브라우저 기능을 원복한다.
afterEach(async () => {
  await act(async () => root.unmount()); container.remove(); vi.unstubAllGlobals(); vi.restoreAllMocks();
  if (scrollDescriptor) Object.defineProperty(HTMLElement.prototype, "scrollIntoView", scrollDescriptor);
  else Reflect.deleteProperty(HTMLElement.prototype, "scrollIntoView");
  // 기능 : 네이티브 Dialog 메서드의 원래 상태를 테스트 이후 복원한다.
  dialogMethods.forEach(function restoreDialog(name, index) {
    const descriptor = dialogDescriptors[index];
    if (descriptor) Object.defineProperty(HTMLDialogElement.prototype, name, descriptor);
    else Reflect.deleteProperty(HTMLDialogElement.prototype, name);
  });
});

// 기능 : 화면에 필수 요소가 없으면 해당 동작 검증을 실패시킨다.
function element<T extends HTMLElement = HTMLElement>(selector: string): T {
  const target = container.querySelector<T>(selector);
  if (!target) throw new Error(`Missing element: ${selector}`);
  return target;
}
// 기능 : 메모리 조회와 React 상태 반영을 기다린다.
async function settle(ms = 240) { await act(async () => { await new Promise(resolve => setTimeout(resolve, ms)); }); }
// 기능 : 실제 앱 라우터로 공개 URL에 진입한다.
async function navigate(path: string) { await act(async () => router.navigate(path)); }
// 기능 : DOM의 링크·버튼 이벤트로 화면을 이동하거나 상태를 바꾼다.
async function click(selector: string) { await act(async () => element(selector).click()); }
// 기능 : 네이티브 입력 이벤트로 제어 입력의 초안을 바꾼다.
async function input(value: string, selector = ".template-search input") {
  const target = element<HTMLInputElement>(selector);
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(target, value);
    target.dispatchEvent(new Event("input", { bubbles: true }));
  });
}
// 기능 : 실제 history의 비동기 앞뒤 이동이 끝날 때까지 기다린다.
async function traverse(direction: "back" | "forward") {
  await act(async () => {
    const changed = new Promise<void>(resolve => window.addEventListener("popstate", () => resolve(), { once: true }));
    window.history[direction](); await changed;
  });
}
// 기능 : 복귀 링크가 발생시킨 실제 POP으로 출발 목록에 돌아간다.
async function backToCatalog() {
  await act(async () => {
    const changed = new Promise<void>(resolve => window.addEventListener("popstate", () => resolve(), { once: true }));
    element('.template-breadcrumb a:nth-of-type(2)').click(); await changed;
  });
}
// 기능 : 경로와 query·hash 전체를 읽어 복귀 손실을 확인한다.
function currentUrl() { return location.pathname + location.search + location.hash; }
// 기능 : OS IME와 구분되는 합성 조합 이벤트를 검색 입력에 전달한다.
async function composition(type: "compositionstart" | "compositionend") {
  await act(async () => element(".template-search input").dispatchEvent(new CompositionEvent(type, { bubbles: true })));
}
// 기능 : 기존 개발 도구로 목 조회의 실패·지연 시나리오를 선택한다.
async function scenario(value: string) {
  await navigate("/components");
  await act(async () => {
    const field = element<HTMLSelectElement>(".preview-tools label:last-of-type select");
    field.value = value; field.dispatchEvent(new Event("change", { bubbles: true }));
  });
}

// 기능 : 공개 템플릿 검색·상세·인계의 사용자 결과를 실제 라우터로 검증한다.
describe("G06 template routes and connected handoffs", () => {
  // 기능 : 라우터가 허용하는 끝 슬래시·대소문자 별칭에서도 실제 공개 ID와 복귀 상태를 보존한다.
  it.each([
    { path: "/invoice-template", selector: ".invoice-template", cta: ".invoice-hero-actions a[href='/signup']", id: "invoice-template" },
    { path: quote, selector: ".is-observed-quote", cta: ".template-detail-hero a[href='/signup']", id: "quote-template--ecommerce-website" },
    { path: "/a/freelance-invoice-template", selector: ".is-metadata-detail", cta: ".template-detail-hero a[href='/signup']", id: "a--freelance-invoice-template" },
  ])("preserves the registered template at URL aliases for $path", async function templateAliases({ path, selector, cta, id }) {
    for (const alias of [path + "/", path.toUpperCase() + "/"]) {
      const state = { audit: "alias", nested: { preserved: true } };
      const index = history.state.idx;
      await act(async () => router.navigate(alias + "?keep=alias#entry", { state }));
      expect(container.querySelector(selector)).not.toBeNull();
      expect(location.pathname).toBe(path);
      expect(location.search + location.hash).toBe("?keep=alias#entry");
      expect(router.state.location.state).toEqual(state);
      expect(history.state.idx).toBe(index + 1);
      await click(cta);
      expect(publicState.intents[router.state.location.state.publicIntentId]).toMatchObject({ template: { id, path }, returnTo: path + "?keep=alias#entry", returnState: state });
      await click(".auth-below > .auth-secondary");
      expect(currentUrl()).toBe(path + "?keep=alias#entry");
      expect(router.state.location.state).toEqual(state);
    }
  });

  // 기능 : 분류 별칭의 명시적 query 우선순위와 없는 분류·없는 상세의 안내 경계를 유지한다.
  it("keeps catalog filters and unavailable paths distinct at URL aliases", async () => {
    const state = { audit: "catalog-alias" };
    await act(async () => router.navigate("/TEMPLATES/QUOTES/?type=invoices&keep=alias#catalog", { state })); await settle(130);
    expect(currentUrl()).toBe("/templates/quotes?type=Invoices&keep=alias#catalog");
    expect(element(".template-type-filters [aria-pressed=true]").textContent).toBe("Invoices");
    expect(router.state.location.state).toEqual(state);
    await navigate("/TEMPLATES/"); await settle(130);
    expect(location.pathname).toBe("/templates"); expect(element(".template-type-filters [aria-pressed=true]").textContent).toBe("All");
    const before = Object.keys(publicState.intents).length;
    await navigate("/TEMPLATES/not-a-category/");
    expect(element(".template-unavailable h1").textContent).toBe("Template category unavailable");
    expect(container.querySelector(".template-detail")).toBeNull();
    await navigate("/QUOTE-TEMPLATE/not-in-catalog/");
    expect(element(".not-found-code").textContent).toBe("404");
    expect(Object.keys(publicState.intents)).toHaveLength(before);
  });

  // 기능 : 이전 목록의 페이지 버튼이 새 유형·검색·출발 상태를 덮지 않는지 확인한다.
  it("ignores detached paging after a type change and keeps route state", async () => {
    await act(async () => router.navigate("/templates?keep=audit#catalog", { state: { from: "audit" } })); await settle(130);
    await act(async () => {
      const next = element(".template-pagination button:last-child");
      element(".template-type-filters button:nth-child(6)").click(); next.click();
    });
    await settle(130);
    expect(new URLSearchParams(location.search).get("type")).toBe("Quotes");
    expect(new URLSearchParams(location.search).has("page")).toBe(false);
    expect(router.state.location.state).toEqual({ from: "audit" });
  });

  // 기능 : 같은 이벤트 주기의 한글 조합과 Enter가 확정 전 검색이나 입력 손실을 만들지 않는다.
  it("uses the final composition value without treating Enter as another request", async () => {
    await navigate("/templates?type=Quotes"); await settle(130);
    await act(async () => {
      const field = element<HTMLInputElement>(".template-search input");
      field.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(field, "ecommerce");
      field.dispatchEvent(new Event("input", { bubbles: true }));
      field.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", isComposing: true, bubbles: true }));
      field.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
      field.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    });
    expect(new URLSearchParams(location.search).has("q")).toBe(false);
    await settle(); await settle(130);
    expect(new URLSearchParams(location.search).get("q")).toBe("ecommerce");
    expect(element(".template-card").getAttribute("href")).toBe(quote);
  });

  // 기능 : 사용자·작업공간·초기화가 미확정 검색과 이메일·안내만 폐기하고 확정 URL은 유지한다.
  it.each(["user", "workspace", "reset"])("expires template input and notices across %s changes", async function scopeChange(kind) {
    await act(async () => runtime.setSession("preview-a"));
    const url = "/templates?type=Quotes&q=ecommerce&keep=scope#catalog";
    await navigate(url); await settle(130); await input("itemized");
    // 기능 : 실제 목 실행 환경의 사용자 또는 작업공간 경계를 변경한다.
    async function changeScope() {
      if (kind === "user") await act(async () => runtime.setSession(runtime.getSnapshot().session?.id === "preview-a" ? "preview-b" : "preview-a"));
      else if (kind === "reset") await act(async () => runtime.reset());
      else {
        const other = runtime.getSnapshot().session!.workspaces.find(item => item.id !== runtime.getSnapshot().workspaceId)!;
        await act(async () => runtime.setWorkspace(other.id));
      }
    }
    await changeScope(); await settle(); await settle(130);
    expect(currentUrl()).toBe(url); expect(element<HTMLInputElement>(".template-search input").value).toBe("ecommerce");
    expect(element(".template-card").getAttribute("href")).toBe(quote);
    vi.stubGlobal("scrollY", 600); await navigate(quote); await input("old@example.test", ".template-customize input");
    await navigate("/invoice-template"); await click(".invoice-download-card nav button");
    await changeScope();
    expect(container.querySelector("dialog")).toBeNull(); expect(document.body.style.overflow).not.toBe("hidden");
    expect(Object.keys(publicState.intents)).toHaveLength(0);
    await navigate(quote); expect(element<HTMLInputElement>(".template-customize input").value).toBe("");
  });

  // 기능 : 이동이 새 상세 이력으로 중단된 링크·이메일 제출을 다시 실행하되 정상 중복은 차단한다.
  it.each(["link", "form"])("restarts interrupted %s handoff without reusing a stale snapshot", async function restartHandoff(kind) {
    vi.stubGlobal("scrollY", 600); const url = quote + "?keep=handoff#quote-section-2";
    await act(async () => router.navigate(url, { state: { audit: "entry" } }));
    await input("first@example.test", ".template-customize input");
    // 기능 : 대상 종류에 맞는 실제 DOM 가입 의도를 실행한다.
    function submit() {
      if (kind === "link") element(".template-detail-hero .public-button").click();
      else element(".template-customize form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    }
    await act(async () => { submit(); await router.navigate(url, { state: { audit: "new" } }); });
    await input("second@example.test", ".template-customize input");
    const before = Object.keys(publicState.intents).length;
    await act(async () => {
      const control = kind === "link" ? element(".template-detail-hero .public-button") : element(".template-customize form");
      if (kind === "link") control.click();
      else { control.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); control.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); }
    });
    expect(location.pathname).toBe("/signup"); expect(Object.keys(publicState.intents)).toHaveLength(before + 1);
    const intent = publicState.intents[router.state.location.state.publicIntentId];
    expect(intent).toMatchObject({ email: kind === "link" ? "" : "second@example.test", returnTo: url, returnState: { audit: "new" }, template: { id: "quote-template--ecommerce-website", type: "Quotes", format: "Bonsai", path: quote } });
    expect(JSON.stringify(history.state)).not.toContain("@example.test");
    await click('.auth-header a[href="/login"]'); await click('.auth-header a[href="/signup"]'); await click(".auth-below > .auth-secondary");
    expect(currentUrl()).toBe(url); expect(router.state.location.state).toEqual({ audit: "new" });
  });

  // 기능 : 파일 앵커·목차 반복 선택은 현재 이력을 재사용하고 무관한 query와 state를 보존한다.
  it("keeps in-page anchors separate from return history", async () => {
    await act(async () => router.navigate("/invoice-template?keep=anchor", { state: { audit: "anchor" } }));
    await click('.invoice-hero-actions a[href*="#download-invoice"]'); const invoiceIndex = history.state.idx;
    await click('.invoice-hero-actions a[href*="#download-invoice"]'); expect(history.state.idx).toBe(invoiceIndex);
    expect(router.state.location.state).toEqual({ audit: "anchor" });
    await act(async () => router.navigate(quote + "?keep=toc", { state: { audit: "toc" } })); const quoteIndex = history.state.idx;
    await click(".quote-reading aside a:last-child"); await click(".quote-reading aside a:first-of-type");
    expect(history.state.idx).toBe(quoteIndex); expect(location.search).toBe("?keep=toc"); expect(router.state.location.state).toEqual({ audit: "toc" });
  });

  // 기능 : 스크롤로 사라지는 Customize 바의 초점과 관찰자 수명이 다른 상세로 새지 않게 한다.
  it("protects focused Customize controls on scroll and cleans up on another detail", async () => {
    vi.stubGlobal("scrollY", 600); await navigate(quote); element(".template-customize button").focus();
    vi.stubGlobal("scrollY", 0); await act(async () => window.dispatchEvent(new Event("scroll")));
    expect(container.querySelector(".template-customize")).toBeNull(); expect(document.activeElement).toBe(element(".template-detail-hero h1"));
    await navigate("/invoice-template/contractor"); const heading = element(".template-detail-hero h1"); heading.focus();
    vi.stubGlobal("scrollY", 700); await act(async () => { window.dispatchEvent(new Event("scroll")); window.dispatchEvent(new Event("resize")); });
    expect(container.querySelector(".template-customize")).toBeNull(); expect(document.activeElement).toBe(heading);
  });

  // 기능 : 연속 유형·업종 조작이 이전 렌더의 조건으로 마지막 선택을 되돌리지 않는지 확인한다.
  it("keeps rapid type and industry selections in the latest catalog entry", async () => {
    await navigate("/templates?keep=audit#catalog"); await settle(130);
    await act(async () => {
      element(".template-type-filters button:nth-child(6)").click();
      [...container.querySelectorAll<HTMLButtonElement>(".template-industries button")].find(button => button.textContent === "Design")!.click();
    });
    await settle(130);
    expect(new URLSearchParams(location.search).get("type")).toBe("Quotes");
    expect(new URLSearchParams(location.search).get("industry")).toBe("Design");
    expect(currentUrl()).toContain("keep=audit"); expect(location.hash).toBe("#catalog");
  });

  // 기능 : 같은 상세의 새 이력에서 현재 위치를 다시 읽고 사라지는 바 안의 초점만 보호한다.
  it("remeasures Customize on same-detail reentry and preserves its draft when shown again", async () => {
    vi.stubGlobal("scrollY", 600); await navigate(quote);
    await input("draft@example.test", ".template-customize input");
    element(".template-customize input").focus();
    vi.stubGlobal("scrollY", 0); await navigate(quote);
    expect(container.querySelector(".template-customize")).toBeNull();
    expect(document.activeElement).toBe(element(".template-detail-hero h1"));
    vi.stubGlobal("scrollY", 600); await act(async () => window.dispatchEvent(new Event("scroll")));
    expect(element<HTMLInputElement>(".template-customize input").value).toBe("draft@example.test");
    const outside = element(".template-detail-hero a"); outside.focus();
    vi.stubGlobal("scrollY", 0); await act(async () => window.dispatchEvent(new Event("resize")));
    expect(container.querySelector(".template-customize")).toBeNull(); expect(document.activeElement).toBe(outside);
  });

  // 기능 : 실제로 누른 파일 안내 버튼으로 복귀하고 같은 URL의 새 이력에서는 안내를 폐기한다.
  it("expires Google notice on reentry and returns focus to its actual caller", async () => {
    const url = "/invoice-template?keep=audit#download-invoice"; await navigate(url);
    const trigger = element(".invoice-download-card:last-child nav button:last-child");
    await act(async () => trigger.click());
    expect(element("dialog").textContent).toContain("Google Docs");
    await click(".dialog__close"); expect(document.activeElement).toBe(trigger);
    await act(async () => trigger.click()); await navigate(url);
    expect(container.querySelector("dialog")).toBeNull(); expect(document.body.style.overflow).not.toBe("hidden");
    expect(document.activeElement).toBe(trigger);
  });

  // 기능 : 비교 안내의 방문 수명을 끝낼 때 사용자가 이미 선택한 외부 초점을 빼앗지 않는다.
  it("expires software notice while preserving focus outside the dialog", async () => {
    const url = "/invoice-template?keep=audit"; await navigate(url);
    await click(".invoice-format-comparison button.invoice-inline-link");
    const outside = element(".invoice-hero-actions a"); outside.focus();
    await navigate(url);
    expect(container.querySelector("dialog")).toBeNull(); expect(document.activeElement).toBe(outside);
    expect(document.body.style.overflow).not.toBe("hidden");
  });

  // 기능 : 유형 경로의 All 선택과 잘못된 URL 정규화가 표시 상태와 일치하는지 확인한다.
  it("selects All from a typed path and preserves unrelated query and hash", async () => {
    await navigate("/templates/quotes?entry=menu#catalog"); await settle(130);
    await click(".template-type-filters button:first-child"); await settle(130);
    expect(element('.template-type-filters [aria-pressed="true"]').textContent).toBe("All");
    expect(location.hash).toBe("#catalog"); expect(location.search).toContain("entry=menu");
    await navigate("/templates?type=bogus&industry=bogus&page=NaN&entry=direct#catalog"); await settle(150);
    expect(currentUrl()).toBe("/templates?entry=direct#catalog");
    expect(container.querySelectorAll(".template-card")).toHaveLength(24);
    await navigate("/templates?type=Invoices&industry=General&q=itemized&page=999&entry=direct#catalog"); await settle(150); await settle(150);
    expect(new URLSearchParams(location.search).has("page")).toBe(false);
    expect(element(".template-pagination").textContent).toContain("1 / 1");
    await navigate("/templates/quotes?type=invoices&q=itemized&keep=priority#catalog"); await settle(130); await settle(130);
    expect(element('.template-type-filters [aria-pressed="true"]').textContent).toBe("Invoices");
    expect(element(".template-card").getAttribute("href")).toBe("/invoice-template/itemized-bill");
    expect(new URLSearchParams(location.search).get("type")).toBe("Invoices"); expect(location.hash).toBe("#catalog");
  });

  // 기능 : 검색 확정 전 페이지·업종 선택이 최신 입력과 독립 필터를 함께 반영하는지 확인한다.
  it("commits a pending search before paging and keeps industry filters independent", async () => {
    await navigate("/templates?page=2&entry=filter#catalog"); await settle(130);
    await input("itemized"); await click(".template-pagination button:last-child");
    await settle(); await settle(130);
    expect(new URLSearchParams(location.search).get("q")).toBe("itemized");
    expect(new URLSearchParams(location.search).has("page")).toBe(false);
    expect(element(".template-pagination").textContent).toContain("1 / 1");
    await input("");
    await act(async () => {
      const industry = [...container.querySelectorAll<HTMLButtonElement>(".template-industries button")].find(button => button.textContent === "General");
      expect(industry).toBeDefined(); industry!.click();
    });
    await click(".template-type-filters button:nth-child(5)"); await settle(); await settle(130);
    const selected = new URLSearchParams(location.search);
    expect(selected.get("type")).toBe("Invoices"); expect(selected.get("industry")).toBe("General");
    expect(selected.has("q")).toBe(false); expect(selected.get("entry")).toBe("filter");
    expect(element('.template-industries [aria-pressed="true"]').textContent).toBe("General");
    expect(container.querySelectorAll(".template-card").length).toBeGreaterThan(0);
    await click('.template-industries [aria-label="All industries"]'); await settle(130);
    expect(new URLSearchParams(location.search).has("industry")).toBe(false);
    expect(new URLSearchParams(location.search).get("type")).toBe("Invoices");
    expect(location.hash).toBe("#catalog");
  });

  // 기능 : 동일 검색어의 다른 이력으로 POP할 때 미확정 입력이 과거 URL을 덮지 않는지 확인한다.
  it("discards uncommitted search on back and forward between equal queries", async () => {
    await navigate("/templates?page=2&entry=history#catalog"); await settle(130);
    await navigate("/templates?page=3&entry=history#catalog"); await settle(130);
    await input("ecommerce"); await traverse("back"); await settle();
    expect(currentUrl()).toBe("/templates?page=2&entry=history#catalog");
    expect(element<HTMLInputElement>(".template-search input").value).toBe("");
    await traverse("forward"); await settle();
    expect(new URLSearchParams(location.search).get("page")).toBe("3");
  });

  // 기능 : 목차·가입 취소 후 전체 상세 URL과 최초 목록 이력이 복원되는지 확인한다.
  it("returns to the original catalog after TOC, signup and cancellation", async () => {
    const origin = "/templates?type=Quotes&q=ecommerce&entry=list#catalog";
    await navigate(origin); await settle(130); await click(".template-card");
    await act(async () => router.navigate(quote + "?entry=detail", { replace: true, state: router.state.location.state }));
    await click('.quote-reading aside a:last-child');
    expect(location.search).toBe("?entry=detail");
    await click(".template-detail-hero .public-button");
    await click('.auth-header a[href="/login"]'); await traverse("back");
    await click(".auth-below > .auth-secondary");
    expect(currentUrl()).toBe(quote + "?entry=detail#quote-section-2");
    expect(element<HTMLAnchorElement>('.template-breadcrumb a:nth-of-type(2)').getAttribute("href")).toBe(origin);
    await backToCatalog(); expect(currentUrl()).toBe(origin);
  });

  // 기능 : 조합 중 필터 변경·검색 지우기·조합 확정이 마지막 입력만 반영하는지 확인한다.
  it("separates composition drafts from filters and explicit clearing", async () => {
    await navigate("/templates?q=unmatched#catalog"); await settle(130);
    await composition("compositionstart"); await input("한글 조합 중"); await settle();
    expect(location.search).toBe("?q=unmatched");
    await click('.template-type-filters button:nth-child(6)'); await settle(130);
    expect(element<HTMLInputElement>(".template-search input").value).toBe("unmatched");
    await composition("compositionstart"); await input("지우기 전 초안"); await click(".template-empty button"); await settle();
    expect(new URLSearchParams(location.search).has("q")).toBe(false);
    expect(location.hash).toBe("#catalog");
    await composition("compositionstart"); await input("ecommerce"); await composition("compositionend"); await settle(); await settle(130);
    expect(container.querySelectorAll(".template-card")).toHaveLength(1);
    expect(element(".template-card").getAttribute("href")).toBe(quote);
  });

  // 기능 : 무결과 화면에서 필터를 지워도 검색과 출발 문맥·초점이 유지되는지 확인한다.
  it("clears zero-result filters on a type alias while preserving search, focus and other URL values", async () => {
    await navigate("/templates/invoices?industry=Acting&q=itemized&keep=yes#catalog");
    await settle();
    expect(element(".template-empty h2").textContent).toBe("No matching templates");
    const reset = [...container.querySelectorAll<HTMLButtonElement>(".template-empty button")].find(button => button.textContent === "Reset filters");
    expect(reset).toBeDefined();
    await act(async () => reset?.click());
    const params = new URLSearchParams(location.search);
    expect(params.get("industry")).toBeNull();
    expect(params.get("type")).toBe("All");
    expect(params.get("q")).toBe("itemized");
    expect(params.get("keep")).toBe("yes");
    expect(location.hash).toBe("#catalog");
    expect(document.activeElement).toBe(element(".template-search input"));
    await settle();
    expect(element(".template-grid").textContent).toContain("Itemized");
  });

  // 기능 : 목 조회 실패 뒤 검색을 보존하고 전체 빈 데이터와 검색 결과 없음을 구분한다.
  it("preserves query after failure and distinguishes empty and no match", async () => {
    await scenario("read-error"); const url = "/templates?type=Quotes&q=ecommerce#catalog";
    await navigate(url); await settle(130); expect(element('[role="alert"]').textContent).toContain("could not be loaded");
    await click('.template-results [role="alert"] button'); await settle(130);
    expect(currentUrl()).toBe(url); expect(container.querySelectorAll(".template-card")).toHaveLength(1);
    await scenario("empty"); await navigate("/templates"); await settle(130);
    expect(element(".template-empty h2").textContent).toBe("No templates available");
    await scenario("normal"); await navigate("/templates?q=no-such-template"); await settle(130);
    expect(element(".template-empty h2").textContent).toBe("No matching templates");
  });

  // 기능 : 느린 조회와 Reset 이전 입력이 새 범위의 결과를 덮지 않는지 확인한다.
  it("cancels stale slow queries and restores the normal scenario on reset", async () => {
    await scenario("slow"); await navigate("/templates?q=itemized");
    await input("ecommerce"); await settle(); await settle(1550);
    expect(element(".template-card").textContent).toContain("eCommerce");
    await input("itemized"); await settle(); await navigate("/components"); await click(".preview-tools button");
    expect(element<HTMLSelectElement>(".preview-tools label:last-of-type select").value).toBe("normal");
    await navigate("/templates?type=Quotes&q=ecommerce"); await settle(130); await settle(1550);
    expect(container.querySelectorAll(".template-card")).toHaveLength(1);
    expect(element(".template-card").getAttribute("href")).toBe(quote);
  }, 10000);

  // 기능 : 직접 진입·잘못된 분류·초기화·메모리 재생성의 복귀 경계를 확인한다.
  it("expires catalog origin on reset and provider remount", async () => {
    await navigate("/templates/not-a-category"); expect(element(".template-unavailable h1").textContent).toBe("Template category unavailable");
    await navigate("/templates/scopes-of-work"); expect(element(".template-unavailable h1").textContent).toBe("Scope of Work Templates");
    await navigate("/quote-template/not-in-catalog"); expect(container.querySelector(".template-detail")).toBeNull(); expect(element(".not-found-code").textContent).toBe("404");
    await navigate(quote); expect(element('.template-breadcrumb a:nth-of-type(2)').getAttribute("href")).toBe("/templates");
    await navigate("/templates?type=Quotes&q=ecommerce"); await settle(130); await click(".template-card");
    const state = router.state.location.state;
    await navigate("/components"); await click(".preview-tools button");
    await act(async () => router.navigate(quote, { state }));
    expect(element('.template-breadcrumb a:nth-of-type(2)').getAttribute("href")).toBe("/templates");
    await navigate("/templates?type=Quotes&q=ecommerce"); await settle(130); await click(".template-card");
    await act(async () => root.unmount()); root = createRoot(container); await act(async () => root.render(<TestApp />));
    expect(element('.template-breadcrumb a:nth-of-type(2)').getAttribute("href")).toBe("/templates");
  });

  // 기능 : 선택 A·B의 이력 snapshot과 취소 범위를 독립적으로 확인한다.
  it("keeps independent template snapshots across history and signup cancellation", async () => {
    await navigate(quote); await click(".template-detail-hero .public-button");
    const a = window.history.state.usr.publicIntentId;
    expect(element(".template-handoff-summary").textContent).toContain("eCommerce");
    await traverse("back"); await navigate("/a/freelance-invoice-template"); await click(".template-detail-hero .public-button");
    expect(window.history.state.usr.publicIntentId).not.toBe(a);
    expect(element(".template-handoff-summary").textContent).toContain("Freelance Invoice Template");
    await traverse("back"); await traverse("back"); await traverse("forward"); await traverse("forward");
    expect(element(".template-handoff-summary").textContent).toContain("Freelance Invoice Template");
    await click(".auth-below > .auth-secondary"); expect(location.pathname).toBe("/a/freelance-invoice-template");
    await act(async () => router.navigate("/signup", { state: { publicIntentId: a } }));
    expect(element(".template-handoff-summary").textContent).toContain("eCommerce");
  });

  // 기능 : Customize의 오류·중복 제출·취소가 이메일 유출과 다른 공개 초안 손실을 만들지 않는지 확인한다.
  it("submits Customize once without exposing email in history and clears only its draft", async () => {
    await navigate("/crm"); await input("crm@example.test", ".intro-hero input");
    vi.stubGlobal("scrollY", 600); const url = quote + "?entry=email#quote-section-2";
    await navigate(url); await input("invalid", ".template-customize input");
    await act(async () => element(".template-customize form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
    expect(element('.template-customize [role="alert"]').textContent).toContain("valid email");
    await input("template@example.test", ".template-customize input");
    await act(async () => {
      const form = element(".template-customize form");
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    });
    expect(element<HTMLInputElement>("#signup-email").value).toBe("template@example.test");
    expect(JSON.stringify(window.history.state)).not.toContain("template@example.test"); expect(location.search).toBe("");
    expect(element(".template-handoff-summary").textContent).toContain("Bonsai");
    await traverse("back"); expect(currentUrl()).toBe(url); await traverse("forward");
    await click(".auth-below > .auth-secondary"); expect(currentUrl()).toBe(url);
    expect(element<HTMLInputElement>(".template-customize input").value).toBe("");
    await navigate("/crm"); expect(element<HTMLInputElement>(".intro-hero input").value).toBe("crm@example.test");
  });

  // 기능 : 로컬 로그인 이후 선택 상세의 query·hash를 유지하고 계정 문서 생성과 구분한다.
  it("continues the selected template after local login with full return URL", async () => {
    const origin = "/templates?type=Quotes&q=ecommerce&entry=login#catalog";
    await navigate(origin); await settle();
    await click('.template-card[href="/quote-template/ecommerce-website"]');
    await click('.quote-reading a[href$="#quote-section-2"]');
    const url = currentUrl();
    await click(".template-detail-hero .public-button"); await click('.auth-header a[href="/login"]');
    await loginThroughForm(container); await settle(700);
    expect(element(".auth-boundary").textContent).toContain("Your template selection has been saved");
    await click(".auth-boundary .auth-primary"); expect(currentUrl()).toBe(url);
    expect(element('.template-breadcrumb a:nth-of-type(2)').getAttribute("href")).toBe(origin);
    await backToCatalog(); expect(currentUrl()).toBe(origin);
  });

  // 기능 : 청구서의 서로 다른 CTA·15개 로컬 링크·Google 안내 닫기와 생성기 왕복을 확인한다.
  it("keeps invoice anchor, local formats, inline details and generator actions distinct", async () => {
    const url = "/invoice-template?entry=menu"; await navigate(url);
    await click('.invoice-hero-actions a[href*="#download-invoice"]'); expect(currentUrl()).toBe(url + "#download-invoice");
    const files = [...container.querySelectorAll<HTMLAnchorElement>(".invoice-download-grid a[download]")];
    expect(files).toHaveLength(15); expect(new Set(files.map(a => a.pathname)).size).toBe(15);
    expect(files.every(a => a.origin === location.origin && /\.(pdf|docx|xlsx)$/.test(a.download))).toBe(true);
    const trigger = element(".invoice-download-card nav button"); trigger.focus(); await click(".invoice-download-card nav button");
    expect(element("dialog").textContent).toContain("currently unavailable");
    await act(async () => element("dialog").dispatchEvent(new Event("cancel", { cancelable: true })));
    expect(container.querySelector("dialog")).toBeNull(); expect(document.activeElement).toBe(trigger);
    await click(".invoice-download-card nav button"); await click(".dialog__close"); expect(document.activeElement).toBe(trigger);
    const unconfirmed = element(".invoice-format-comparison button.invoice-inline-link");
    unconfirmed.focus(); await click(".invoice-format-comparison button.invoice-inline-link");
    expect(element("dialog").textContent).toContain("This link is currently unavailable");
    await click(".dialog__close"); expect(document.activeElement).toBe(unconfirmed);
    expect(currentUrl()).toBe(url + "#download-invoice");
    await click('.invoice-industries .invoice-inline-link'); expect(location.pathname).toBe("/invoice-template/contractor");
    await backToCatalog(); expect(currentUrl()).toBe(url + "#download-invoice");
    await click('.invoice-industries .public-button'); expect(location.pathname).toBe("/a/independent-contractor-invoice");
    await backToCatalog(); await click(".invoice-generator-link"); expect(location.pathname).toBe("/invoice-generator");
    await traverse("back"); expect(currentUrl()).toBe(url + "#download-invoice");
    await click(".invoice-download-card a[href='/signup']"); expect(element(".template-handoff-summary").textContent).toContain("Invoice Template");
    await click(".auth-below > .auth-secondary"); expect(currentUrl()).toBe(url + "#download-invoice");
  });
});
