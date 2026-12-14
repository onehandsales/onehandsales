import { LocaleProvider } from "@/lib/i18n/locale-provider";
import { mockNativePopover } from "@/test/native-popover";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RouterProvider } from "react-router-dom";
import { AppProviders } from "../providers/app-providers";
import { usePreviewEnvironment, type PreviewRuntime } from "@/features/preview";
import { router } from "./router";
import { RouteFailure } from "./route-boundaries";

let container: HTMLDivElement;
let root: Root;
let wide = true;
let runtime: PreviewRuntime;
let restorePopover: () => void;
// 기능 : 화면 정리 전 실행 범위 변경을 실제 공급자에서 관찰한다.
function ScopeProbe() { runtime = usePreviewEnvironment().runtime; return null; }
// 기능 : 실제 앱 공급자와 라우터에 범위 관찰자만 조립한다.
function App() { return <LocaleProvider storage={{ getItem: () => "en", setItem: () => {} }}><AppProviders><ScopeProbe /><RouterProvider router={router} /></AppProviders></LocaleProvider>; }
const listeners = new Set<() => void>();
const originalShow = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, "showModal");
const originalClose = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, "close");
// 기능 : 실제 라우터와 저장소를 조립하고 jsdom에 없는 브라우저 표시 기능만 대체한다.
beforeEach(async () => {
  restorePopover = mockNativePopover();
  wide = true; listeners.clear();
  vi.stubGlobal("matchMedia", (query: string) => ({ get matches() { return query === "(min-width: 901px)" && wide; }, media: query, addEventListener(_type: string, callback: () => void) { listeners.add(callback); }, removeEventListener(_type: string, callback: () => void) { listeners.delete(callback); } }));
  vi.stubGlobal("scrollTo", () => {});
  vi.stubGlobal("IntersectionObserver", class { observe() {} disconnect() {} unobserve() {} });
  // 기능 : 네이티브 모달 표시만 대체하며 실제 브라우저의 초점 잠금을 검증한 것으로 간주하지 않는다.
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", { configurable: true, value: function showModal(this: HTMLDialogElement) { this.open = true; } });
  // 기능 : 모달 닫기 속성을 동기화한다.
  Object.defineProperty(HTMLDialogElement.prototype, "close", { configurable: true, value: function close(this: HTMLDialogElement) { this.open = false; } });
  container = document.createElement("div"); document.body.append(container); root = createRoot(container);
  await router.navigate("/components", { replace: true }); await act(async () => root.render(<App />));
  await act(async () => { const session = element<HTMLSelectElement>(".preview-tools label:first-of-type select"); session.value = "preview-a"; session.dispatchEvent(new Event("change", { bubbles: true })); });
  await navigate("/app");
});
// 기능 : 렌더와 브라우저 대체를 정리하여 실행 간 상태가 새지 않게 한다.
afterEach(async () => {
  await act(async () => root.unmount()); container.remove(); restorePopover(); vi.restoreAllMocks(); vi.unstubAllGlobals();
  if (originalShow) Object.defineProperty(HTMLDialogElement.prototype, "showModal", originalShow); else Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal");
  if (originalClose) Object.defineProperty(HTMLDialogElement.prototype, "close", originalClose); else Reflect.deleteProperty(HTMLDialogElement.prototype, "close");
});
// 기능 : 필수 요소가 빠졌을 때 즉시 해당 시나리오를 실패시킨다.
function element<T extends HTMLElement = HTMLElement>(selector: string): T { const node = container.querySelector<T>(selector); if (!node) throw new Error(`Missing: ${selector}`); return node; }
// 기능 : 실제 앱 경로와 이력을 변경한다.
async function navigate(path: string) { await act(async () => router.navigate(path)); }
// 기능 : 실제 버튼과 링크의 클릭을 실행한다.
async function click(selector: string) { await act(async () => element(selector).click()); }
// 기능 : 반응형 경계 변경 이벤트를 전달하며 실제 화면 크기 검증과 구분한다.
async function resize(value: boolean) { await act(async () => { wide = value; [...listeners].forEach(listener => listener()); }); }
// 기능 : 브라우저 이력의 POP과 실제 라우터 반영을 기다리며 화면 렌더만 검증한다.
async function traverse(direction: "back" | "forward") {
  await act(async () => {
    const popped = new Promise<void>(resolve => window.addEventListener("popstate", () => resolve(), { once: true }));
    window.history[direction](); await popped;
  });
}
// 기능 : 셸의 복구와 탐색 초점이 실제 라우터 전환 뒤에도 유지되는지 검증한다.
describe("G14 app shell and recovery", () => {
  // 기능 : React 정리 전의 상단 Expense 링크가 새 방문·이력·작업공간·사용자에게 생성 URL을 전달하지 못하게 한다.
  it.each(["route", "same-path", "workspace", "actor"])("B01 rejects the previous New Expense link after %s changes", async change => {
    await navigate("/app?keep=b01#origin");
    await click(".app-new");
    const oldExpense = element<HTMLAnchorElement>('.app-create-menu a[href*="create=expense"]');
    await act(async () => {
      if (change === "route") void router.navigate("/app/tasks?keep=current#target", { state: { audit: "current" } });
      else if (change === "same-path") void router.navigate("/app?keep=b01#origin", { state: { audit: "new-history" } });
      else if (change === "workspace") runtime.setWorkspace("studio-a-two");
      else runtime.setSession("preview-b");
      const current = router.state.location;
      const beforeFocus = document.activeElement;
      const down = new MouseEvent("mousedown", { bubbles: true, cancelable: true, button: 0 });
      oldExpense.dispatchEvent(down);
      expect(down.defaultPrevented).toBe(true); expect(document.activeElement).toBe(beforeFocus);
      oldExpense.click();
      expect(router.state.location).toEqual(current);
    });
    expect(new URLSearchParams(location.search).has("create")).toBe(false);
    expect(container.querySelector(".ledger-expense-dialog")).toBeNull();
  });
  // 기능 : WebKit의 마우스 기본 blur를 막아 현재 링크 클릭을 보존하되 키보드 이탈·보조 버튼은 가로채지 않는다.
  it("B05 keeps pointer-selected New links alive until navigation without trapping outside focus", async () => {
    await navigate("/app?keep=b05#origin"); await click(".app-new");
    const expense = element<HTMLAnchorElement>('.app-create-menu a[href*="create=expense"]');
    await act(async () => {
      const down = new MouseEvent("mousedown", { bubbles: true, cancelable: true, button: 0 });
      expense.querySelector("svg")!.dispatchEvent(down);
      if (!down.defaultPrevented) (document.activeElement as HTMLElement).blur();
      expect(document.activeElement).toBe(expense);
    });
    expect(expense.isConnected).toBe(true);
    await act(async () => expense.click());
    expect(new URLSearchParams(router.state.location.search).get("create")).toBe("expense");
    expect(router.state.location.hash).toBe("#origin");
    await navigate("/app?keep=b05#origin"); await click(".app-new");
    const link = element<HTMLAnchorElement>('.app-create-menu a[href*="create=expense"]');
    const secondary = new MouseEvent("mousedown", { bubbles: true, cancelable: true, button: 2 });
    await act(async () => link.dispatchEvent(secondary));
    expect(secondary.defaultPrevented).toBe(false);
    const outside = element('.app-local-tools a[href="/"]');
    await act(async () => outside.focus());
    expect(container.querySelector('[role="menu"]')).toBeNull(); expect(document.activeElement).toBe(outside);
  });
  // 기능 : 모바일 메뉴를 연 채 PC 폭으로 바꿔도 숨겨진 호출자로 돌아가지 않고 배경 잠금을 해제한다.
  it("closes the mobile menu on desktop and restores visible main focus", async () => {
    await resize(false); element(".app-menu-trigger").focus(); await click(".app-menu-trigger");
    expect(element<HTMLDialogElement>(".workspace-menu-dialog").open).toBe(true);
    await resize(true);
    expect(container.querySelector(".workspace-menu-dialog")).toBeNull();
    expect(document.activeElement).toBe(element("#main-content")); expect(document.body.style.overflow).not.toBe("hidden");
  });
  // 기능 : 인증·설정·초대 제한을 404와 구분하고 보호 URL을 기존 인증 경계에 전달한다.
  it("keeps anonymous, incomplete and invited boundaries ahead of internal 404", async () => {
    await act(async () => runtime.setSession(null));
    await navigate("/app/wrong-g14?keep=auth#origin");
    expect(location.pathname).toBe("/login");
    expect(new URLSearchParams(location.search).get("returnTo")).toBe("/app/wrong-g14?keep=auth#origin");
    expect(container.querySelector(".app-not-found")).toBeNull();
    await act(async () => runtime.openSession({ id: "preview-user-999", name: "Unconfigured", role: "owner", workspaces: [{ id: "g14-new", name: "New" }] }));
    await navigate("/app/wrong-g14"); expect(location.pathname).toBe("/onboarding");
    await act(async () => runtime.setSession("preview-a")); await navigate("/app/wrong-g14");
    expect(document.title).toContain("Page not found");
    await act(async () => runtime.openSession({ id: "preview-a", name: "Restricted", role: "member", workspaces: [{ id: "studio-a", name: "Studio A" }], memberships: { "studio-a": { role: "member", invitation: { teamRowId: "g14-invite", role: "Collaborator", projectIds: [], allProjects: false } } } }));
    expect(element("h1").textContent).toBe("Workspace access restricted");
    expect(container.querySelector(".app-not-found")).toBeNull(); expect(document.title).not.toContain("Page not found");
    await click("main a");
    expect(Array.from(container.querySelectorAll('.app-primary-nav a'), node => node.getAttribute("aria-label"))).toEqual(["Projects", "Tasks"]);
    expect(container.querySelector(".workspace-menu-footer")).toBeNull();
  });
  // 기능 : 탐색은 업무 원본을 유지하고 셸을 벗어난 이전 메뉴를 다시 열지 않는다.
  it("preserves runtime data across navigation and disposes the menu on shell exit", async () => {
    const before = runtime.getSnapshot(); await click(".app-menu-trigger");
    await navigate("/app/clients?keep=next#list"); expect(runtime.getSnapshot()).toBe(before);
    expect(container.querySelector("dialog")).toBeNull();
    for (const path of ["/app/referral", "/app/perks", "/help"]) { await navigate(path); expect(container.querySelector(".app-shell")).toBeNull(); }
    await navigate("/app"); expect(container.querySelector("dialog")).toBeNull();
  });
  // 기능 : 초기화·사용자 변경 직후 이전 링크와 메뉴 열기를 차단한다.
  it("rejects stale events on reset and user changes", async () => {
    const clients = element('.app-primary-nav a[aria-label="Clients"]');
    await act(async () => { runtime.reset(); clients.click(); });
    expect(new URLSearchParams(location.search).get("returnTo")).toBe("/app");
    await act(async () => runtime.setSession("preview-a")); await navigate("/app");
    const trigger = element('.app-menu-trigger');
    await act(async () => { runtime.setSession("preview-b"); trigger.click(); });
    expect(container.querySelector(".workspace-menu-dialog")).toBeNull();
  });
  // 기능 : 이전 범위의 모바일 열기·닫기는 새 메뉴를 만들거나 현재 메뉴를 닫지 못한다.
  it("rejects stale mobile controls and does not stack workspace and creation dialogs", async () => {
    await resize(false); const trigger = element(".app-menu-trigger");
    await act(async () => { runtime.setWorkspace("studio-a-two"); trigger.click(); });
    expect(container.querySelector("dialog")).toBeNull();
    await click(".app-menu-trigger"); const oldClose = element('dialog [aria-label="Close dialog"]');
    await act(async () => { runtime.setWorkspace("studio-a"); oldClose.click(); });
    expect(container.querySelector("dialog")).toBeNull();
    await navigate("/app?create=expense");
    expect(container.querySelectorAll("dialog[open]")).toHaveLength(1);
    await click(".app-menu-trigger");
    expect(container.querySelectorAll("dialog[open]")).toHaveLength(1); expect(container.querySelector(".workspace-menu-dialog")).toBeNull();
  });
  // 기능 : 뒤로·앞으로 이동은 URL/state를 유지하되 방문을 벗어난 모바일 메뉴를 다시 열지 않는다.
  it("keeps route state through history while discarding the old mobile menu", async () => {
    await act(async () => router.navigate("/app?keep=history#origin", { state: { source: "g14" } }));
    await click('.app-primary-nav a[aria-label="Clients"]');
    await resize(false); await click(".app-menu-trigger");
    await traverse("back");
    expect(router.state.location).toMatchObject({ pathname: "/app", search: "?keep=history", hash: "#origin", state: { source: "g14" } });
    expect(container.querySelector("dialog")).toBeNull(); expect(element(".app-primary-nav")).toBeTruthy();
    await traverse("forward"); expect(location.pathname).toBe("/app/clients"); expect(container.querySelector("dialog")).toBeNull();
    await resize(true); await navigate("/APP/PROJECTS/CaseSensitive%3AId/");
    expect(element('.app-primary-nav a[aria-label="Projects"]').getAttribute("aria-current")).toBe("page");
    expect(location.pathname).toBe("/APP/PROJECTS/CaseSensitive%3AId/");
  });
  // 기능 : 라우터가 허용한 정적 별칭에서도 현재 메뉴를 표시하고 주소 상태를 변경하지 않는다.
  it("marks dashboard aliases active without rewriting their URL or state", async () => {
    for (const path of ["/APP/", "/app/"]) {
      await act(async () => router.navigate(path + "?keep=audit#origin", { state: { keep: "audit" } }));
      expect(element('.app-primary-nav a[aria-label="Home"]').getAttribute("aria-current")).toBe("page");
      expect(router.state.location).toMatchObject({ pathname: path, search: "?keep=audit", hash: "#origin", state: { keep: "audit" } });
    }
  });
  // 기능 : 범위 변경 직후 화면 정리 전의 메뉴 클릭이 새 사용자의 경로를 바꾸지 못하게 한다.
  it("rejects old menu navigation immediately after scope changes", async () => {
    const clients = element('.app-primary-nav a[aria-label="Clients"]');
    await act(async () => { runtime.setScenario("slow"); clients.click(); });
    expect(router.state.location.pathname).toBe("/app");
    await click('.app-primary-nav a[aria-label="Clients"]');
    expect(router.state.location.pathname).toBe("/app/clients");
  });
  // 기능 : 실제 라우터 이동 뒤 렌더 전의 오래된 탐색·메뉴 이벤트를 차단한다.
  it("rejects old navigation events after a committed route change", async () => {
    const clients = element('.app-primary-nav a[aria-label="Clients"]');
    const toggle = element(".app-menu-trigger");
    await act(async () => { const next = router.navigate("/app/tasks"); clients.click(); toggle.click(); await next; });
    expect(router.state.location.pathname).toBe("/app/tasks");
    expect(container.querySelector(".workspace-menu-dialog")).toBeNull();
  });
  // 기능 : 닫기 전 다른 제어로 이동한 초점을 이전 모달 복귀 처리로 빼앗지 않는다.
  it("preserves external focus when the mobile menu closes", async () => {
    await resize(false); element(".app-menu-trigger").focus(); await click(".app-menu-trigger");
    const outside = element<HTMLAnchorElement>('.app-local-tools a[href="/"]'); outside.focus();
    await click('dialog [aria-label="Close dialog"]');
    expect(document.activeElement).toBe(outside);
  });
  // 기능 : 같은 화면 재선택도 모달을 정리하고 본문으로 넘기며 이동 이력을 중복 생성하지 않는다.
  it("closes same-page mobile selection and deduplicates double navigation", async () => {
    await resize(false); await click(".app-menu-trigger"); const dashboard = element('dialog a[href="/app"]');
    const index = window.history.state.idx;
    await act(async () => { dashboard.click(); dashboard.click(); });
    expect(window.history.state.idx).toBe(index);
    expect(container.querySelector("dialog")).toBeNull(); expect(document.activeElement).toBe(element("#main-content"));
    await click(".app-menu-trigger"); const clients = element('dialog a[href="/app/clients"]');
    await act(async () => { clients.click(); clients.click(); });
    expect(window.history.state.idx).toBe(index + 1); expect(location.pathname).toBe("/app/clients");
  });
  // 기능 : 404 복구는 잘못된 생성 조건을 홈으로 복사하지 않고 오류 문서 제목을 구분한다.
  it("titles both 404 variants and drops unsafe recovery intent", async () => {
    for (const path of ["/wrong-g14", "/APP/wrong-g14/"]) {
      await act(async () => router.navigate(path + "?create=expense#origin", { state: { task: "unsafe" } }));
      expect(document.title).toContain("Page not found");
      expect(document.activeElement).toBe(element("#main-content"));
      await click('main a');
      expect(router.state.location.search).toBe(""); expect(router.state.location.hash).toBe(""); expect(router.state.location.state).toBeNull();
      expect(container.querySelector("dialog")).toBeNull();
    }
  });
  // 기능 : 메뉴 링크의 정체성을 유지하면서 사라지는 메뉴의 초점은 보이는 제어로 옮긴다.
  it("keeps navigation identity while moving hidden focus across widths", async () => {
    const link = element('.app-primary-nav a[aria-label="Clients"]'); link.focus();
    // 이유 : Chrome은 CSS로 숨겨진 링크를 media change 이전에 blur할 수 있다.
    link.blur(); await resize(false); expect(document.activeElement).toBe(element(".app-menu-trigger"));
    await resize(true); expect(document.activeElement).toBe(element("#main-content"));
    expect(element('.app-primary-nav a[aria-label="Clients"]')).toBe(link);
    await click('.app-primary-nav a[aria-label="Clients"]'); expect(location.pathname).toBe("/app/clients");
  });
  // 기능 : 화면 폭이 바뀌어도 메뉴와 무관한 고객 검색 입력의 초점과 원문을 보존한다.
  it("preserves business input focus across viewport changes", async () => {
    await navigate("/app/clients");
    await vi.waitFor(async () => {
      await act(async () => { await new Promise(resolve => setTimeout(resolve, 30)); });
      expect(container.querySelector(".client-search input")).not.toBeNull();
    });
    const input = element<HTMLInputElement>(".client-search input"); input.focus();
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, "고객 원문");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await resize(false); expect(document.activeElement).toBe(input); expect(input.value).toBe("고객 원문");
    await resize(true); expect(document.activeElement).toBe(input); expect(input.value).toBe("고객 원문");
  });
  // 기능 : 모바일 메뉴의 취소는 호출 버튼으로 복귀하고 실제 이동은 새 화면 본문으로 초점을 넘긴다.
  it("distinguishes mobile cancellation from navigation", async () => {
    await resize(false); element(".app-menu-trigger").focus(); await click(".app-menu-trigger");
    await click('dialog [aria-label="Close dialog"]'); expect(document.activeElement).toBe(element(".app-menu-trigger"));
    await click(".app-menu-trigger"); await click('dialog a[href="/app/clients"]');
    expect(container.querySelector("dialog")).toBeNull(); expect(location.pathname).toBe("/app/clients");
    expect(document.activeElement).toBe(element("#main-content"));
  });
  // 기능 : 내부 오류와 공개 오류의 화면·복구 목적지를 분리하고 이전 셸 상태가 공개 화면에 남지 않게 한다.
  it("recovers internal and public invalid URLs with separate destinations", async () => {
    await navigate("/app/unknown-g14"); expect(container.querySelector(".app-shell")).toBeNull();
    expect(element(".app-not-found a").getAttribute("href")).toBe("/app"); await click(".app-not-found a");
    expect(element(".app-shell")).toBeTruthy();
    await navigate("/unknown-g14"); expect(container.querySelector(".app-shell")).toBeNull();
    expect(element('.public-not-found a[href="/"]').textContent).toBe("Go Home");
    await click('.public-not-found a[href="/support"]'); expect(location.pathname).toBe("/support");
  });

  // 기능 : 렌더 오류의 복구 안내에 처음 초점을 두고 언어 변경 뒤에는 사용자 초점을 유지한다.
  it("keeps recovery focus when the render failure is translated", async () => {
    await act(async () => root.render(
      <LocaleProvider storage={{ getItem: () => "ko", setItem: () => {} }}>
        <RouteFailure />
      </LocaleProvider>,
    ));
    expect(document.activeElement).toBe(element("main"));
    const picker = element<HTMLSelectElement>("main select");
    picker.focus();
    await act(async () => {
      picker.value = "en";
      picker.dispatchEvent(new Event("change", { bubbles: true }));
    });
    expect(document.activeElement).toBe(picker);
    expect(document.title).toBe("The page could not be displayed. | OneHand CRM");
    expect(element<HTMLAnchorElement>("main a").getAttribute("href")).toBe("/");
  });
});
