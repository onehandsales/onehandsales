import { LocaleProvider } from "@/lib/i18n/locale-provider";
import { loginThroughForm } from "@/test/auth-flow";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RouterProvider } from "react-router-dom";
import { AppProviders } from "../providers/app-providers";
import { usePreviewEnvironment, type PreviewRuntime } from "@/features/preview";
import { router } from "./router";

let container: HTMLDivElement;
let root: Root;
let runtime: PreviewRuntime;
// 기능 : 실제 실행 문맥을 관찰해 화면 이탈 없이 사용자·작업공간 경계를 검증한다.
function ScopeProbe() { runtime = usePreviewEnvironment().runtime; return null; }
// 기능 : 제품과 동일한 공급자·라우터에 실행 문맥 관찰자만 추가한다.
function App() { return <LocaleProvider storage={{ getItem: () => "en", setItem: () => {} }}><AppProviders><ScopeProbe /><RouterProvider router={router} /></AppProviders></LocaleProvider>; }
const article = "/help/articles/4409019";
const searchField = '.help-search input';
const scrollDescriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollIntoView");
const dialogMethods = ["showModal", "close"] as const;
const dialogDescriptors = dialogMethods.map(name => Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, name));

// 기능 : 실제 앱과 라우터를 사용하고 jsdom이 제공하지 않는 화면 측정만 대체한다.
beforeEach(async () => {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(min-width: 992px)", media: query, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("scrollTo", () => {});
  vi.stubGlobal("IntersectionObserver", class { observe() {} disconnect() {} unobserve() {} });
  Object.defineProperty(HTMLElement.prototype, "scrollIntoView", { configurable: true, value() {} });
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", { configurable: true, value(this: HTMLDialogElement) { this.open = true; } });
  Object.defineProperty(HTMLDialogElement.prototype, "close", { configurable: true, value(this: HTMLDialogElement) { this.open = false; } });
  container = document.createElement("div"); document.body.append(container); root = createRoot(container);
  await router.navigate("/help", { replace: true });
  await act(async () => root.render(<App />));
  await settle();
});

// 기능 : 목 공급자와 타이머 수명을 종료하고 화면 기능 대체를 복원한다.
afterEach(async () => {
  vi.useRealTimers();
  await act(async () => root.unmount()); container.remove(); vi.unstubAllGlobals(); vi.restoreAllMocks();
  if (scrollDescriptor) Object.defineProperty(HTMLElement.prototype, "scrollIntoView", scrollDescriptor);
  else Reflect.deleteProperty(HTMLElement.prototype, "scrollIntoView");
  // 기능 : 미지원 네이티브 모달 메서드를 원래 descriptor로 복원한다.
  dialogMethods.forEach(function restoreDialog(name, index) {
    const descriptor = dialogDescriptors[index];
    if (descriptor) Object.defineProperty(HTMLDialogElement.prototype, name, descriptor);
    else Reflect.deleteProperty(HTMLDialogElement.prototype, name);
  });
});

// 기능 : G08 잔여의 검색·이력·안내·평가 경합을 실제 라우터에서 재현한다.
describe("B06 G08 residual boundaries", () => {
  // 기능 : 검색이 소유하지 않는 query·hash·중첩 복귀 상태를 보존하는지 확인한다.
  it("preserves unrelated URL and return state when submitting search", async () => {
    const state = { supportOrigin: "/support?keep=origin#faq", helpReturnState: { keep: "parent" } };
    await navigate("/help/collections/96965?keep=audit&lang=en#results", state);
    await input("portal"); await submit();
    expect(new URLSearchParams(location.search).get("keep")).toBe("audit");
    expect(location.hash).toBe("#results"); expect(router.state.location.state).toEqual(state);
    await settle(); await click(".help-result-list a"); await click(".help-back");
    expect(router.state.location.state).toEqual(state);
  });
  // 기능 : 같은 이벤트 묶음의 조합·제출·추가 입력이 마지막 초안과 URL을 각각 유지하는지 확인한다.
  it("preserves typing immediately after search and synchronous composition", async () => {
    const field = element<HTMLInputElement>(searchField);
    await act(async () => {
      field.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(field, "portal");
      field.dispatchEvent(new Event("input", { bubbles: true }));
      element(".help-search").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      expect(location.search).toBe("");
      field.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
      element(".help-search").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(field, "new draft");
      field.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(location.search).toBe("?q=portal"); expect(field.value).toBe("new draft");
  });
  // 기능 : 문의에서 로그인·가입을 거친 명시 복귀가 출발 URL과 중첩 상태를 보존하는지 확인한다.
  it("returns from auth to the original support entry without altering other intents", async () => {
    const origin = "/support?keep=chat#channels"; const state = { marker: "original" };
    await navigate(origin, state); await click(".support-channels article:nth-child(2) button"); await click('dialog a[href^="/login"]');
    await click('.auth-header a[href^="/signup"]'); await click('.auth-header a[href^="/login"]');
    await click(".auth-return a");
    expect(currentUrl()).toBe(origin); expect(router.state.location.state).toEqual(state);
    expect(container.querySelector("dialog")).toBeNull();
  });
  // 기능 : 앱 안내의 연속 클릭은 이력 하나만 만들고 복귀 후 다시 실행할 수 있는지 확인한다.
  it("deduplicates Continue and allows another attempt after returning", async () => {
    await navigate("/support?keep=double#chat"); await click(".support-channels article:nth-child(2) button");
    const proceed = element('dialog a[href^="/login"]'); const before = window.history.length;
    await act(async () => { proceed.click(); proceed.click(); });
    expect(window.history.length).toBe(before + 1); expect(location.pathname).toBe("/login");
    await traverse("back"); await click(".support-channels article:nth-child(2) button"); await click('dialog a[href^="/login"]');
    expect(location.pathname).toBe("/login");
  });
  // 기능 : 평가 취소는 일회 실패를 소비하지 않고 실패 재시도 후 제거된 제어의 초점을 복구한다.
  it("retains the first write failure after cancellation and focuses the reaction after retry", async () => {
    await scenario("write-error", article); vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    await click('.help-feedback button[aria-label="Helpful"]'); await click('.help-feedback [role="status"] button');
    await click('.help-feedback button[aria-label="Helpful"]'); await act(async () => vi.advanceTimersByTime(100));
    const retry = element('.help-feedback [role="alert"] button'); retry.focus(); await act(async () => retry.click());
    expect(document.activeElement).toBe(element('.help-feedback button[aria-label="Helpful"]'));
    await act(async () => vi.advanceTimersByTime(100)); expect(element('.help-feedback [role="status"]').textContent).toContain("saved");
  });
  // 기능 : 목차는 기존 이력·복귀 상태를 유지하고 일반 클릭만 제목 초점을 이동한다.
  it("focuses TOC headings without growing history or changing modified-link behavior", async () => {
    const state = { supportOrigin: "/support?source=toc#faq" }; await navigate(article + "?keep=toc", state);
    const length = window.history.length; const link = element<HTMLAnchorElement>('.help-toc a[href$="#portal-branding"]');
    await act(async () => link.click()); expect(document.activeElement).toBe(element("#portal-branding h2"));
    await act(async () => link.click()); expect(window.history.length).toBe(length); expect(router.state.location.state).toEqual(state);
    element(searchField).focus();
    const modified = new MouseEvent("click", { bubbles: true, cancelable: true, ctrlKey: true });
    // 기능 : jsdom의 실제 새 문서 이동만 막고 제품 처리 직후 기본 동작 허용 여부를 관찰한다.
    let allowed = false; const capture = (event: Event) => { allowed = !event.defaultPrevented; event.preventDefault(); };
    document.addEventListener("click", capture, { once: true });
    await act(async () => link.dispatchEvent(modified));
    expect(allowed).toBe(true); expect(document.activeElement).toBe(element(searchField));
  });
  // 기능 : 같은 도움말의 새 방문에서 끝나지 않은 조합 입력을 폐기하는지 확인한다.
  it("clears abandoned composition on a same-path new history entry", async () => {
    await act(async () => element(searchField).dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })));
    await navigate("/help?keep=new"); await input("portal"); await submit();
    expect(new URLSearchParams(location.search).get("q")).toBe("portal");
  });
  // 기능 : 라우터가 허용한 별칭에서도 실제 화면을 정규 경로와 동일하게 소비하는지 확인한다.
  it.each(["/HELP/", "/HELP/collections/96965/", "/SUPPORT/"])("normalizes %s without losing URL state", async path => {
    const state = { keep: "alias" }; await navigate(path + "?keep=alias#origin", state); await settle();
    expect(location.pathname).toBe(path.replace(/\/+$/, "").replace(/^\/HELP/, "/help").replace(/^\/SUPPORT/, "/support"));
    expect(location.search).toBe("?keep=alias"); expect(location.hash).toBe("#origin"); expect(router.state.location.state).toEqual(state);
    if (path === "/HELP/") expect(element(".help-header h1").textContent).toContain("FAQ:");
  });
  // 기능 : 분류 진입·기사 왕복에서 검색 외 조건과 문의 출발 정보를 유지하는지 확인한다.
  it("preserves collection navigation and nested support origin", async () => {
    const state = { supportOrigin: "/support?keep=parent#questions", helpReturnState: { marker: "root" } };
    await navigate("/help?keep=collection#origin", state); await settle();
    await click('.help-collection[href="/help/collections/96965?keep=collection#origin"]'); await settle();
    await click(".help-result-list a"); await click(".help-back");
    expect(currentUrl()).toBe("/help/collections/96965?keep=collection#origin");
    expect(router.state.location.state).toEqual(state);
  });
  // 기능 : 같은 기사 새 방문이 진행 중 평가를 취소하고 마지막 성공 값을 유지하는지 확인한다.
  it("cancels pending feedback on same-article reentry", async () => {
    await navigate(article); await click('.help-feedback button[aria-label="Not helpful"]'); await settle();
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    await click('.help-feedback button[aria-label="Helpful"]'); await navigate(article + "?entry=new");
    await act(async () => vi.advanceTimersByTime(200));
    expect(element('.help-feedback button[aria-label="Not helpful"]').getAttribute("aria-pressed")).toBe("true");
    expect(element('.help-feedback button[aria-label="Helpful"]').getAttribute("aria-pressed")).toBe("false");
  });
  // 기능 : 성공 직후 같은 묶음의 새 방문에서도 저장 값을 유지하고 진행 버튼 제거의 초점을 복구한다.
  it("keeps a just-saved reaction across batched navigation and restores pending focus on reentry", async () => {
    await navigate(article); vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    await click('.help-feedback button[aria-label="Helpful"]');
    await act(async () => { vi.advanceTimersByTime(100); await router.navigate(article + "?entry=after-save"); });
    expect(element('.help-feedback button[aria-label="Helpful"]').getAttribute("aria-pressed")).toBe("true");
    await click('.help-feedback button[aria-label="Not helpful"]'); element('.help-feedback [role="status"] button').focus();
    await navigate(article + "?entry=cancelled");
    expect(document.activeElement).toBe(element('.help-feedback button[aria-label="Not helpful"]'));
    expect(element('.help-feedback button[aria-label="Helpful"]').getAttribute("aria-pressed")).toBe("true");
  });
  // 기능 : 라우터 이동 확정과 React 정리 사이에 도착한 평가도 이전 방문에 저장하지 않는지 확인한다.
  it.each(["same-entry", "related"])("rejects feedback completing before route effects on %s", async target => {
    await navigate(article); vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    await click('.help-feedback button[aria-label="Helpful"]');
    const destination = target === "same-entry" ? article + "?entry=immediate" : element<HTMLAnchorElement>(".help-related a").pathname;
    await act(async () => { const moved = router.navigate(destination); vi.advanceTimersByTime(100); await moved; });
    if (target === "related") await navigate(article);
    expect(container.querySelector('.help-feedback button[aria-pressed="true"]')).toBeNull();
  });
  // 기능 : 화면 정리 전에 취소된 평가가 일회 실패를 소비하거나 이전 버튼을 다시 실행하지 않는지 확인한다.
  it("preserves the first write failure after navigation-before-cleanup", async () => {
    await scenario("write-error", article); vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    await click('.help-feedback button[aria-label="Helpful"]');
    const oldChoice = element('.help-feedback button[aria-label="Not helpful"]');
    await act(async () => { const moved = router.navigate(article + "?entry=cancel-first"); oldChoice.click(); vi.advanceTimersByTime(100); await moved; });
    expect(container.querySelector('.help-feedback button[aria-pressed="true"]')).toBeNull();
    await click('.help-feedback button[aria-label="Helpful"]'); await act(async () => vi.advanceTimersByTime(100));
    expect(element('.help-feedback [role="alert"]').textContent).toContain("could not be saved");
    await click('.help-feedback [role="alert"] button'); await act(async () => vi.advanceTimersByTime(100));
    expect(element('.help-feedback [role="status"]').textContent).toContain("saved here");
  });
  // 기능 : 성공 완료 직후 남은 이전 취소 버튼 이벤트가 이미 저장한 표시를 되돌리지 않는지 확인한다.
  it("ignores a stale cancel after feedback has already succeeded", async () => {
    await navigate(article); vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    await click('.help-feedback button[aria-label="Helpful"]');
    const cancel = element('.help-feedback [role="status"] button');
    await act(async () => { vi.advanceTimersByTime(100); cancel.focus(); cancel.click(); });
    expect(element('.help-feedback button[aria-label="Helpful"]').getAttribute("aria-pressed")).toBe("true");
    expect(element('.help-feedback [role="status"]').textContent).toContain("saved here");
    expect(document.activeElement).toBe(element('.help-feedback button[aria-label="Helpful"]'));
  });
  // 기능 : 평가 취소로 제거된 버튼의 초점이 평가 선택으로 복구되는지 확인한다.
  it("restores focus after cancelling feedback without stealing another focus", async () => {
    await navigate(article); vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    await click('.help-feedback button[aria-label="Helpful"]');
    const cancel = element('.help-feedback [role="status"] button'); cancel.focus(); await act(async () => cancel.click());
    expect(document.activeElement).toBe(element('.help-feedback button[aria-label="Helpful"]'));
    await click('.help-feedback button[aria-label="Helpful"]'); element(searchField).focus();
    await act(async () => vi.advanceTimersByTime(100)); expect(document.activeElement).toBe(element(searchField));
  });
  // 기능 : 상태 변경으로 지원 안내를 폐기하고 살아 있는 실제 호출 요소에 초점을 복구하는지 확인한다.
  it.each(["reset", "user", "workspace"])("expires support notices on %s", async kind => {
    await act(async () => runtime.setSession("preview-a")); await navigate("/support");
    const trigger = element(".support-channels article:first-child button"); trigger.focus(); await act(async () => trigger.click());
    await act(async () => {
      if (kind === "reset") runtime.reset();
      else if (kind === "user") runtime.setSession("preview-b");
      else runtime.setWorkspace(runtime.getSnapshot().session!.workspaces.find(item => item.id !== runtime.getSnapshot().workspaceId)!.id);
    });
    expect(container.querySelector("dialog")).toBeNull(); expect(document.activeElement).toBe(trigger);
  });
  // 기능 : 클릭 자체로 초점을 주지 않는 환경에서도 안내를 연 버튼으로 복귀하는지 확인한다.
  it("returns to the actual notice trigger and preserves deliberate outside focus", async () => {
    await navigate(article); element(searchField).focus(); await click(".help-video-poster"); await click(".dialog__close");
    expect(document.activeElement).toBe(element(".help-video-poster"));
    await click(".help-video-poster"); element(searchField).focus(); await navigate(article + "?entry=new");
    expect(container.querySelector("dialog")).toBeNull(); expect(document.activeElement).toBe(element(searchField));
  });
  // 기능 : 도움말 provider 교체로 제거된 안내 호출자의 초점이 새 본문으로 복구되는지 확인한다.
  it("restores a logical focus after resetting an open help notice", async () => {
    await navigate(article); element(".help-video-poster").focus(); await click(".help-video-poster");
    await act(async () => runtime.reset());
    expect(container.querySelector("dialog")).toBeNull(); expect(document.activeElement).not.toBe(document.body);
  });
});

// 기능 : 필수 DOM 누락을 명확한 검증 실패로 처리한다.
function element<T extends HTMLElement = HTMLElement>(selector: string): T {
  const target = container.querySelector<T>(selector);
  if (!target) throw new Error(`Missing element: ${selector}`);
  return target;
}
// 기능 : 로컬 지연과 React 반영이 끝날 때까지 기다린다.
async function settle(ms = 130) { await act(async () => { await new Promise(resolve => setTimeout(resolve, ms)); }); }
// 기능 : 실제 라우터에서 URL과 진입 상태를 함께 전달한다.
async function navigate(path: string, state?: unknown) { await act(async () => router.navigate(path, { state })); }
// 기능 : 실제 링크·버튼의 DOM 클릭 이벤트를 전달한다.
async function click(selector: string) {
  const entry = window.history.state?.usr?.helpOriginEntry;
  const target = element(selector);
  await act(async () => {
    const willPop = selector === ".help-back" && entry?.path === target.getAttribute("href") && window.history.state.idx === entry.index + 1;
    const changed = willPop ? new Promise<void>(resolve => window.addEventListener("popstate", () => resolve(), { once: true })) : undefined;
    target.click();
    await changed;
  });
}
// 기능 : 제어 입력의 네이티브 값 변경을 전달한다.
async function input(value: string) {
  await act(async () => {
    const target = element<HTMLInputElement>(searchField);
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(target, value);
    target.dispatchEvent(new Event("input", { bubbles: true }));
  });
}
// 기능 : 실제 history의 POP을 기다려 뒤로·앞으로 복귀를 검증한다.
async function traverse(direction: "back" | "forward") {
  await act(async () => {
    const popped = new Promise<void>(resolve => window.addEventListener("popstate", () => resolve(), { once: true }));
    window.history[direction](); await popped;
  });
}
// 기능 : 경로·검색·문서 위치를 하나의 복귀 결과로 비교한다.
function currentUrl() { return location.pathname + location.search + location.hash; }
// 기능 : 기존 목 도구로 시나리오를 선택한 뒤 지정한 공개 화면으로 돌아간다.
async function scenario(value: string, path = "/help") {
  await navigate("/components"); await select(".preview-tools label:last-of-type select", value); await navigate(path);
}
// 기능 : 실제 선택 필드에서 언어와 목 시나리오를 변경한다.
async function select(selector: string, value: string) {
  await act(async () => {
    const target = element<HTMLSelectElement>(selector); target.value = value;
    target.dispatchEvent(new Event("change", { bubbles: true }));
  });
}
// 기능 : 명시적 검색 제출을 반복하여 중복 이력과 입력 보존을 검증한다.
async function submit(times = 1) {
  await act(async () => {
    for (let index = 0; index < times; index++) element(".help-search").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  });
}

// 기능 : 도움말 탐색·문의·피드백과 직접 연결된 인증 경계의 회귀를 검증한다.
describe("G08 help, article and support journeys", () => {
  // 기능 : 공개 메뉴·푸터·문의 카드가 같은 도움말 경로로 연결되고 실제 이력으로 복귀하는지 확인한다.
  it("connects Resources, public footer and the support help card", async () => {
    const origin = "/support?entry=navigation#channels"; await navigate(origin);
    await click("#public-navigation button:nth-of-type(4)");
    await click('#public-mega-menu a[href="/help"]'); await settle();
    expect(location.pathname).toBe("/help"); expect(container.querySelector("#public-mega-menu")).toBeNull();
    await traverse("back"); expect(currentUrl()).toBe(origin);
    await click('.support-channels a[href="/help"]'); await settle(); expect(location.pathname).toBe("/help");
    await click('.help-topbar a[href="/"]'); await click('.public-footer a[href="/support"]');
    expect(location.pathname).toBe("/support");
  });

  // 기능 : 두 영어 복귀 경로가 검색·문서 위치·상위 복귀 상태를 동일하게 보존하는지 확인한다.
  it("preserves search, hash and return state through both English controls", async () => {
    const state = { helpOrigin: "/help?q=portal#results" };
    await navigate("/help/collections/96965?q=portal&lang=ko#results", state);
    await click('.help-index section a'); await settle();
    expect(currentUrl()).toBe("/help/collections/96965?q=portal#results");
    expect(router.state.location.state).toEqual(state);
    await navigate(article + "?entry=language&lang=ko#portal-branding", state);
    await select('select[aria-label="Help language"]', "en");
    expect(currentUrl()).toBe(article + "?entry=language#portal-branding");
    expect(element<HTMLAnchorElement>(".help-back").getAttribute("href")).toBe(state.helpOrigin);
  });

  // 기능 : 문의 FAQ에서 목차와 관련 기사를 거쳐도 전체 문의 URL로 돌아가는지 확인한다.
  it("keeps the support origin and article query through TOC and related articles", async () => {
    const origin = "/support?entry=faq#questions"; await navigate(origin);
    expect(container.querySelectorAll(".support-faq li")).toHaveLength(10);
    await click(`.support-faq a[href="${article}"]`);
    await navigate(article + "?entry=faq&lang=en", router.state.location.state);
    const length = window.history.length;
    await click('.help-toc a[href$="#portal-branding"]');
    expect(currentUrl()).toBe(article + "?entry=faq&lang=en#portal-branding");
    expect(window.history.length).toBe(length);
    await click(".help-related a"); expect(element(".help-missing").textContent).toContain("Article unavailable");
    await click(".help-back"); expect(currentUrl()).toBe(article + "?entry=faq&lang=en#portal-branding");
    await click(".help-back"); expect(currentUrl()).toBe(origin);
  });

  // 기능 : 검색 결과와 홈 인기 기사의 복귀가 출발 hash를 보존하는지 확인한다.
  it("returns to complete search and popular origins", async () => {
    for (const [url, selector] of [["/help?q=portal#results", ".help-result-list a"], ["/help?entry=popular#top", ".help-popular a"]] as const) {
      await navigate(url); await settle(); await click(selector);
      await click(".help-back"); expect(currentUrl()).toBe(url);
      await traverse("forward"); expect(location.pathname).toBe(article);
      await traverse("back"); expect(currentUrl()).toBe(url);
    }
  });

  // 기능 : 같은 경로의 새 이력과 POP에서 안내가 닫히고 네이티브 취소가 호출자 초점을 복원하는지 확인한다.
  it("closes dialogs on history changes and restores focus on native cancel", async () => {
    for (const [path, trigger] of [[article, ".help-video-poster"], ["/support", ".support-channels article:first-child button"]] as const) {
      await navigate(path); const opener = element(trigger); await act(async () => opener.focus()); await click(trigger);
      expect(document.querySelector('dialog')).not.toBeNull();
      await act(async () => element("dialog").dispatchEvent(new Event("cancel", { bubbles: true, cancelable: true })));
      expect(document.querySelector('dialog')).toBeNull(); expect(document.activeElement).toBe(opener);
      await click(trigger); await navigate(path + "?entry=next#position");
      expect(document.querySelector('dialog')).toBeNull();
      await click(trigger); await traverse("back"); expect(document.querySelector('dialog')).toBeNull();
    }
  });

  // 기능 : IME 조합과 종료 직후 Enter를 막고 명시적 검색·뒤로 복귀만 URL에 반영하는지 확인한다.
  it("guards IME completion, keeps drafts and avoids duplicate search history", async () => {
    const target = element(searchField);
    await act(async () => target.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })));
    await input("긴 한국어 입력 ".repeat(20)); await submit(); expect(location.search).toBe("");
    await act(async () => target.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })));
    const enter = new KeyboardEvent("keydown", { key: "Enter", keyCode: 229, bubbles: true, cancelable: true });
    await act(async () => target.dispatchEvent(enter)); expect(enter.defaultPrevented).toBe(true);
    await input(" portal "); await submit(); await settle();
    expect(element<HTMLInputElement>(searchField).value).toBe("portal"); const length = window.history.length;
    await submit(2); expect(window.history.length).toBe(length);
    await input("unsent draft"); expect(location.search).toBe("?q=portal");
    await traverse("back"); expect(element<HTMLInputElement>(searchField).value).toBe("");
    await traverse("forward"); expect(element<HTMLInputElement>(searchField).value).toBe("portal");
  });

  // 기능 : 느린 이전 조회가 최신 검색·미제출 초안과 무결과 상태를 덮지 않는지 확인한다.
  it("isolates slow search results from newer queries and unsent edits", async () => {
    await scenario("slow"); await input("portal"); await submit();
    await input("unmatched-g08"); await submit(); await input("new unsent draft");
    await settle(1600);
    expect(location.search).toBe("?q=unmatched-g08");
    expect(element<HTMLInputElement>(searchField).value).toBe("new unsent draft");
    expect(element('.help-index [role="status"]').textContent).toBe("No articles match this search.");
    await scenario("normal");
  });

  // 기능 : 읽기 실패 재시도·빈 자료·잘못된 분류와 기사 ID를 서로 다른 상태로 유지하는지 확인한다.
  it("separates retry, empty data, unknown collections and missing articles", async () => {
    const url = "/help/collections/96965?q=portal#results";
    await scenario("read-error", url); await settle(); expect(element('.help-index [role="alert"]').textContent).toContain("Help could not be loaded");
    await click('.help-index [role="alert"] button'); await settle();
    expect(currentUrl()).toBe(url); expect(container.querySelectorAll(".help-result-list a")).toHaveLength(1);
    await scenario("empty"); await settle(); expect(element(".help-index").textContent).toContain("No help articles available");
    await scenario("normal", "/help/collections/unknown"); await settle(); expect(element(".help-index h1").textContent).toBe("Collection not found");
    await navigate("/help/articles/not-included"); expect(element(".help-index h1").textContent).toBe("Article not found");
  });

  // 기능 : 실패한 평가를 보존하고 재시도한 저장값을 같은 기사 별칭과 관련 기사 왕복에서 공유하는지 확인한다.
  it("retries feedback without losing its choice and shares canonical article IDs", async () => {
    await scenario("write-error", article); await click('.help-feedback button[aria-label="Helpful"]'); await settle();
    expect(element('.help-feedback [role="alert"]').textContent).toContain("could not be saved");
    expect(element('.help-feedback button[aria-label="Helpful"]').getAttribute("aria-pressed")).toBe("true");
    await click('.help-feedback [role="alert"] button'); await settle();
    expect(element('.help-feedback [role="status"]').textContent).toContain("saved here");
    await click(".help-related a"); await click(".help-back");
    await navigate(article + "-how-can-i-use-my-client-portal");
    expect(element('.help-feedback button[aria-label="Helpful"]').getAttribute("aria-pressed")).toBe("true");
    await navigate("/components"); await click(".preview-tools button"); await navigate(article);
    expect(container.querySelector('.help-feedback button[aria-pressed="true"]')).toBeNull();
  });

  // 기능 : 빠른 평가 재선택·중복·취소와 기사 이탈이 잘못된 저장을 만들지 않는지 확인한다.
  it("saves only the last feedback and cancels pending work on cancel or article exit", async () => {
    await scenario("slow", article);
    await click('.help-feedback button[aria-label="Helpful"]'); await click('.help-feedback button[aria-label="Helpful"]');
    await click('.help-feedback button[aria-label="Not helpful"]'); await settle(1600);
    expect(element('.help-feedback button[aria-label="Not helpful"]').getAttribute("aria-pressed")).toBe("true");
    await click('.help-feedback button[aria-label="Somewhat helpful"]'); await click('.help-feedback [role="status"] button'); await settle(1600);
    expect(element('.help-feedback button[aria-label="Not helpful"]').getAttribute("aria-pressed")).toBe("true");
    await click('.help-feedback button[aria-label="Helpful"]'); await click(".help-related a"); await settle(1600); await click(".help-back");
    expect(element('.help-feedback button[aria-label="Not helpful"]').getAttribute("aria-pressed")).toBe("true");
    await navigate("/support"); await navigate(article);
    expect(container.querySelector('.help-feedback button[aria-pressed="true"]')).toBeNull(); await scenario("normal");
  }, 10000);

  // 기능 : 영상·브랜드·지원 안내가 실제 제어·전송으로 바뀌지 않고 헤더·푸터 모달도 이력에서 닫히는지 확인한다.
  it("keeps unsupported destinations inside the app with product-facing messages", async () => {
    await navigate(article); expect(container.querySelectorAll(".help-branding-image")).toHaveLength(1);
    expect(container.querySelectorAll(".help-article-body input, .help-article-body iframe")).toHaveLength(0);
    await click(".help-inline-link"); expect(document.querySelector('dialog')?.textContent).toContain("Manage your portal and document branding");
    await click(".dialog__close"); await click(".help-topbar nav > button");
    expect(document.querySelector('dialog')?.textContent).toContain("Feature requests are currently unavailable.");
    await navigate(article + "?entry=footer"); expect(document.querySelector('dialog')).toBeNull();
    await click(".help-footer nav button"); expect(document.querySelector('dialog')?.textContent).toContain("support@hellobonsai.com");
    await traverse("back"); expect(document.querySelector('dialog')).toBeNull();
    expect([...container.querySelectorAll<HTMLAnchorElement>('a')].filter(link => /^(https?:|mailto:)/.test(link.getAttribute("href") ?? ""))).toHaveLength(0);
  });

  // 기능 : 문의에서 미인증 앱 진입·뒤로 복귀·가상 로그인 후 앱 진입을 실제 라우터로 확인한다.
  it("connects support and My Account to local authentication and preserves browser return", async () => {
    const origin = "/support?entry=chat#channels"; await navigate(origin);
    await click(".support-channels article:nth-child(2) button"); await click('dialog a[href^="/login"]');
    expect(currentUrl()).toBe("/login?returnTo=%2Fapp"); await traverse("back"); expect(currentUrl()).toBe(origin);
    await navigate("/help?entry=account#top"); await settle(); await click('.help-topbar a[href^="/login"]');
    expect(location.pathname).toBe("/login"); await loginThroughForm(container); await settle(750);
    expect(location.pathname).toBe("/app"); await traverse("back"); expect(currentUrl()).toBe("/help?entry=account#top");
    await click('.help-footer a[href="/app"]'); expect(location.pathname).toBe("/app");
  });

  // 기능 : 직접 기사 진입과 새 공급자 마운트에서 방문 메모리 평가를 복구하지 않는지 확인한다.
  it("starts direct entries safely and clears feedback after a fresh provider mount", async () => {
    await navigate(article + "?entry=direct#portal-questions"); expect(element<HTMLAnchorElement>(".help-back").getAttribute("href")).toBe("/help");
    await click('.help-feedback button[aria-label="Helpful"]'); await settle();
    await act(async () => root.unmount()); root = createRoot(container); await act(async () => root.render(<App />));
    expect(currentUrl()).toBe(article + "?entry=direct#portal-questions");
    expect(container.querySelector('.help-feedback button[aria-pressed="true"]')).toBeNull();
  });
});
