import { LocaleProvider } from "@/lib/i18n/locale-provider";
import { mockNativePopover } from "@/test/native-popover";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RouterProvider } from "react-router-dom";
import { AppProviders } from "../providers/app-providers";
import { usePreviewEnvironment, type PreviewRuntime } from "@/features/preview";
import { router } from "./router";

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
  vi.stubGlobal("matchMedia", (query: string) => ({ get matches() { return query === "(min-width: 761px)" && wide; }, media: query, addEventListener(_type: string, callback: () => void) { listeners.add(callback); }, removeEventListener(_type: string, callback: () => void) { listeners.delete(callback); } }));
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
  // 기능 : 모바일 열기와 데스크톱 전환이 렌더 전에 겹쳐도 숨겨진 메뉴 모달을 남기지 않는다.
  it("cancels a pending mobile opening when the viewport becomes desktop", async () => {
    await resize(false); element(".app-mobile-toggle").focus();
    await act(async () => {
      element(".app-mobile-toggle").click();
      wide = true; [...listeners].forEach(listener => listener());
    });
    expect(container.querySelector(".workspace-menu-dialog") === null).toBe(true);
    expect(document.activeElement === element('[aria-label="Collapse sidebar"]')).toBe(true);
    expect(document.body.style.overflow).not.toBe("hidden");
    await resize(false); await click(".app-mobile-toggle");
    expect(element<HTMLDialogElement>(".workspace-menu-dialog").open).toBe(true);
  });
  // 기능 : 폭 왕복 뒤 사용자가 다시 연 마지막 의도는 이전 닫기 처리에 덮이지 않는다.
  it("preserves a fresh mobile opening after a batched width round trip", async () => {
    await resize(false); element(".app-mobile-toggle").focus();
    await act(async () => {
      element(".app-mobile-toggle").click();
      wide = true; [...listeners].forEach(listener => listener());
      wide = false; [...listeners].forEach(listener => listener());
      element(".app-mobile-toggle").click();
    });
    expect(element<HTMLDialogElement>(".workspace-menu-dialog").open).toBe(true);
    await click('dialog [aria-label="Close dialog"]');
    expect(document.activeElement === element(".app-mobile-toggle")).toBe(true);
    expect(document.body.style.overflow).not.toBe("hidden");
  });
  // 기능 : 범위 초기화로 제거된 접힘 제어의 초점만 복구하고 외부 제어의 초점은 유지한다.
  it("recovers removed collapse focus on scope reset without stealing external focus", async () => {
    await click('[aria-label="Collapse sidebar"]');
    await act(async () => runtime.setWorkspace("studio-a-two"));
    expect(document.activeElement).toBe(element('[aria-label="Collapse sidebar"]'));
    await click('[aria-label="Collapse sidebar"]');
    const outside = element('.app-local-tools a[href="/"]'); outside.focus();
    await act(async () => runtime.setWorkspace("studio-a"));
    expect(document.activeElement).toBe(outside);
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
    expect(Array.from(container.querySelectorAll('.app-sidebar-desktop nav a'), node => node.getAttribute("aria-label"))).toEqual(["Projects", "Tasks"]);
    expect(container.querySelector(".app-sidebar-bottom")).toBeNull();
  });
  // 기능 : 접힘은 내부 이동에 유지하고 셸 이탈에는 폐기하며 가상 실행 데이터는 바꾸지 않는다.
  it("preserves data and collapse across internal entries but resets after leaving the shell", async () => {
    const before = runtime.getSnapshot();
    await click('[aria-label="Collapse sidebar"]'); await navigate("/app/clients?keep=next#list");
    await navigate("/app/clients?keep=third#list");
    expect(element(".app-shell").classList.contains("has-collapsed-sidebar")).toBe(true);
    expect(runtime.getSnapshot()).toBe(before);
    await navigate("/app/referral"); expect(container.querySelector(".app-shell")).toBeNull();
    await navigate("/app/perks"); expect(container.querySelector(".app-shell")).toBeNull();
    await navigate("/help"); expect(container.querySelector(".app-shell")).toBeNull();
    await navigate("/app"); expect(element(".app-shell").classList.contains("has-collapsed-sidebar")).toBe(false);
  });
  // 기능 : 취소·폭·빠른 토글에서 이미 외부로 이동한 초점을 빼앗지 않고 같은 문맥 재실행을 허용한다.
  it("handles Escape, repeated toggles and external focus during resizing", async () => {
    const toggle = element('[aria-label="Collapse sidebar"]');
    const outside = element('.app-local-tools a[href="/"]');
    await act(async () => { toggle.click(); toggle.click(); outside.focus(); });
    expect(document.activeElement).toBe(outside); expect(element('[aria-label="Collapse sidebar"]')).toBeTruthy();
    await resize(false); element(".app-mobile-toggle").focus(); await click(".app-mobile-toggle");
    await act(async () => element("dialog").dispatchEvent(new Event("cancel", { cancelable: true })));
    expect(document.activeElement).toBe(element(".app-mobile-toggle"));
    await click(".app-mobile-toggle"); outside.focus(); await resize(true);
    expect(document.activeElement).toBe(outside); expect(container.querySelector("dialog")).toBeNull();
  });
  // 기능 : Reset 직후 이전 메뉴가 로그인 복귀 목적지를 바꾸지 못하며 새 로그인에서는 접힘을 초기화한다.
  it("rejects stale events on Reset and after user changes", async () => {
    const clients = element('.app-sidebar-desktop a[aria-label="Clients"]');
    await act(async () => { runtime.reset(); clients.click(); });
    expect(new URLSearchParams(location.search).get("returnTo")).toBe("/app");
    await act(async () => runtime.setSession("preview-a")); await navigate("/app");
    await click('[aria-label="Collapse sidebar"]'); const expand = element('[aria-label="Expand sidebar"]');
    await act(async () => { runtime.setSession("preview-b"); expand.click(); });
    expect(element(".app-shell").classList.contains("has-collapsed-sidebar")).toBe(false);
  });
  // 기능 : 이전 범위의 모바일 열기·닫기는 새 메뉴를 만들거나 현재 메뉴를 닫지 못한다.
  it("rejects stale mobile controls and does not stack workspace and creation dialogs", async () => {
    await resize(false); const trigger = element(".app-mobile-toggle");
    await act(async () => { runtime.setWorkspace("studio-a-two"); trigger.click(); });
    expect(container.querySelector("dialog")).toBeNull();
    await click(".app-mobile-toggle"); const oldClose = element('dialog [aria-label="Close dialog"]');
    await act(async () => { runtime.setWorkspace("studio-a"); oldClose.click(); });
    expect(container.querySelector("dialog")).toBeNull();
    await navigate("/app?create=expense");
    expect(container.querySelectorAll("dialog[open]")).toHaveLength(1);
    await click(".app-mobile-toggle");
    expect(container.querySelectorAll("dialog[open]")).toHaveLength(1); expect(container.querySelector(".workspace-menu-dialog")).toBeNull();
  });
  // 기능 : 뒤로·앞으로 이동은 접힘과 URL/state를 유지하되 방문을 벗어난 모바일 메뉴를 다시 열지 않는다.
  it("keeps collapse and route state through history while discarding the old mobile menu", async () => {
    await act(async () => router.navigate("/app?keep=history#origin", { state: { source: "g14" } }));
    await click('[aria-label="Collapse sidebar"]'); await click('.app-sidebar-desktop a[aria-label="Clients"]');
    await resize(false); await click(".app-mobile-toggle");
    await traverse("back");
    expect(router.state.location).toMatchObject({ pathname: "/app", search: "?keep=history", hash: "#origin", state: { source: "g14" } });
    expect(container.querySelector("dialog")).toBeNull(); expect(element(".app-shell").classList.contains("has-collapsed-sidebar")).toBe(true);
    await traverse("forward"); expect(location.pathname).toBe("/app/clients"); expect(container.querySelector("dialog")).toBeNull();
    await resize(true); await navigate("/APP/PROJECTS/CaseSensitive%3AId/");
    expect(element('.app-sidebar-desktop a[aria-label="Projects"]').getAttribute("aria-current")).toBe("page");
    expect(location.pathname).toBe("/APP/PROJECTS/CaseSensitive%3AId/");
  });
  // 기능 : 라우터가 허용한 정적 별칭에서도 현재 메뉴를 표시하고 주소 상태를 변경하지 않는다.
  it("marks dashboard aliases active without rewriting their URL or state", async () => {
    for (const path of ["/APP/", "/app/"]) {
      await act(async () => router.navigate(path + "?keep=audit#origin", { state: { keep: "audit" } }));
      expect(element('.app-sidebar-desktop a[aria-label="Dashboard"]').getAttribute("aria-current")).toBe("page");
      expect(router.state.location).toMatchObject({ pathname: path, search: "?keep=audit", hash: "#origin", state: { keep: "audit" } });
    }
  });
  // 기능 : 범위 변경 직후 화면 정리 전의 메뉴 클릭이 새 사용자의 경로를 바꾸지 못하게 한다.
  it("rejects old menu navigation immediately after scope changes", async () => {
    const clients = element('.app-sidebar-desktop a[aria-label="Clients"]');
    await act(async () => { runtime.setScenario("slow"); clients.click(); });
    expect(router.state.location.pathname).toBe("/app");
    await click('.app-sidebar-desktop a[aria-label="Clients"]');
    expect(router.state.location.pathname).toBe("/app/clients");
  });
  // 기능 : 실제 라우터 이동 뒤 렌더 전의 오래된 메뉴·접힘 이벤트를 차단한다.
  it("rejects old sidebar events after a committed route change", async () => {
    const clients = element('.app-sidebar-desktop a[aria-label="Clients"]');
    const toggle = element('[aria-label="Collapse sidebar"]');
    await act(async () => { const next = router.navigate("/app/tasks"); clients.click(); toggle.click(); await next; });
    expect(router.state.location.pathname).toBe("/app/tasks");
    expect(element(".app-shell").classList.contains("has-collapsed-sidebar")).toBe(false);
  });
  // 기능 : 빠른 폭 왕복은 마지막 폭에 보이는 호출 요소로만 초점을 복구한다.
  it("uses the final width when closing an open mobile menu", async () => {
    await resize(false); element(".app-mobile-toggle").focus(); await click(".app-mobile-toggle");
    await act(async () => { wide = true; [...listeners].forEach(listener => listener()); wide = false; [...listeners].forEach(listener => listener()); });
    expect(container.querySelector("dialog")).toBeNull();
    expect(document.activeElement).toBe(element(".app-mobile-toggle"));
    expect(document.body.style.overflow).not.toBe("hidden");
  });
  // 기능 : 닫기 전 다른 제어로 이동한 초점을 이전 모달 복귀 처리로 빼앗지 않는다.
  it("preserves external focus when the mobile menu closes", async () => {
    await resize(false); element(".app-mobile-toggle").focus(); await click(".app-mobile-toggle");
    const outside = element<HTMLAnchorElement>('.app-local-tools a[href="/"]'); outside.focus();
    await click('dialog [aria-label="Close dialog"]');
    expect(document.activeElement).toBe(outside);
  });
  // 기능 : 같은 화면 재선택도 모달을 정리하고 본문으로 넘기며 이동 이력을 중복 생성하지 않는다.
  it("closes same-page mobile selection and deduplicates double navigation", async () => {
    await resize(false); await click(".app-mobile-toggle"); const dashboard = element('dialog a[aria-label="Dashboard"]');
    const index = window.history.state.idx;
    await act(async () => { dashboard.click(); dashboard.click(); });
    expect(window.history.state.idx).toBe(index);
    expect(container.querySelector("dialog")).toBeNull(); expect(document.activeElement).toBe(element("#main-content"));
    await click(".app-mobile-toggle"); const clients = element('dialog a[aria-label="Clients"]');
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
  // 기능 : 축소 시 접근 이름을 유지하고 펼침 및 경로 이동 뒤에도 같은 메뉴 상태를 보존한다.
  it("preserves collapse state and focus across workspace navigation", async () => {
    await click('[aria-label="Collapse sidebar"]');
    expect(document.activeElement).toBe(element('[aria-label="Expand sidebar"]'));
    expect(element('nav[aria-label="Workspace navigation"] a[aria-label="Clients"]').title).toBe("Clients");
    await click('.app-sidebar-desktop a[aria-label="Clients"]');
    expect(location.pathname).toBe("/app/clients"); expect(element(".app-shell").classList.contains("has-collapsed-sidebar")).toBe(true);
    await click('[aria-label="Expand sidebar"]'); expect(document.activeElement).toBe(element('[aria-label="Collapse sidebar"]'));
  });
  // 기능 : 폭 변경으로 숨겨지는 메뉴의 초점을 보이는 제어로 옮기고 닫힌 모달의 스크롤 잠금을 해제한다.
  it("moves focus out of hidden navigation in both width directions", async () => {
    element('.app-sidebar-desktop a[aria-label="Clients"]').focus(); await resize(false);
    expect(document.activeElement).toBe(element(".app-mobile-toggle"));
    await resize(true); expect(document.activeElement).toBe(element('[aria-label="Collapse sidebar"]'));
    await resize(false); await click(".app-mobile-toggle"); expect(element<HTMLDialogElement>("dialog").open).toBe(true);
    await resize(true); expect(container.querySelector("dialog")).toBeNull();
    expect(document.activeElement).toBe(element('[aria-label="Collapse sidebar"]')); expect(document.body.style.overflow).not.toBe("hidden");
  });
  // 기능 : 모바일 메뉴의 취소는 호출 버튼으로 복귀하고 실제 이동은 새 화면 본문으로 초점을 넘긴다.
  it("distinguishes mobile cancellation from navigation", async () => {
    await resize(false); element(".app-mobile-toggle").focus(); await click(".app-mobile-toggle");
    await click('dialog [aria-label="Close dialog"]'); expect(document.activeElement).toBe(element(".app-mobile-toggle"));
    await click(".app-mobile-toggle"); await click('dialog a[aria-label="Clients"]');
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
});
