import { LocaleProvider } from "@/lib/i18n/locale-provider";
import { mockNativePopover } from "@/test/native-popover";
import { act, StrictMode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RouterProvider } from "react-router-dom";
import { AppProviders } from "../providers/app-providers";
import { usePreviewEnvironment, type PreviewRuntime } from "@/features/preview";
import { useCompanySetup, type CompanyStore } from "@/features/company-setup";
import { useMockAuth, type AuthStore } from "@/features/mock-auth";
import { router } from "./router";

let restorePopover: () => void;
let container: HTMLDivElement;
let root: Root;
let runtime: PreviewRuntime;
let company: CompanyStore;
let auth: AuthStore;
// 기능 : 실제 저장소와 실행 범위를 관찰해 렌더 정리 전의 오래된 이벤트를 재현한다.
function ScopeProbe() { runtime = usePreviewEnvironment().runtime; company = useCompanySetup().store; auth = useMockAuth().store; return null; }
// 기능 : 실제 앱 공급자와 라우터에 검증 관찰자만 조립한다.
function App() { return <LocaleProvider storage={{ getItem: () => "en", setItem: () => {} }}><AppProviders><ScopeProbe /><RouterProvider router={router} /></AppProviders></LocaleProvider>; }
const password = "PreviewOnly123!";
const destination = "/app?from=setup#summary";
const query = "?returnTo=" + encodeURIComponent(destination);
const scrollDescriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollIntoView");
const showDescriptor = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, "showModal");
const closeDescriptor = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, "close");

// 기능 : 실제 공급자·라우터를 사용하고 jsdom에 없는 화면 API만 대체한다.
beforeEach(async () => {
  restorePopover = mockNativePopover();
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(min-width: 992px)", media: query, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("scrollTo", () => {});
  vi.stubGlobal("IntersectionObserver", class { observe() {} disconnect() {} unobserve() {} });
  Object.defineProperty(HTMLElement.prototype, "scrollIntoView", { configurable: true, value: () => {} });
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", { configurable: true, value(this: HTMLDialogElement) { this.setAttribute("open", ""); } });
  Object.defineProperty(HTMLDialogElement.prototype, "close", { configurable: true, value(this: HTMLDialogElement) { this.removeAttribute("open"); } });
  container = document.createElement("div"); document.body.append(container); root = createRoot(container);
  await router.navigate("/signup" + query, { replace: true });
  await act(async () => root.render(<App />));
});
// 기능 : 진행 요청과 메모리 공급자를 폐기해 다음 사례와 격리한다.
afterEach(async () => {
  await act(async () => root?.unmount()); container?.remove();
  for (const [prototype, name, descriptor] of [[HTMLElement.prototype, "scrollIntoView", scrollDescriptor], [HTMLDialogElement.prototype, "showModal", showDescriptor], [HTMLDialogElement.prototype, "close", closeDescriptor]] as const) {
    if (descriptor) Object.defineProperty(prototype, name, descriptor); else Reflect.deleteProperty(prototype, name);
  }
  restorePopover(); vi.restoreAllMocks(); vi.unstubAllGlobals();
});
// 기능 : 필수 화면 요소를 찾아 없으면 해당 시나리오를 실패시킨다.
function element<T extends HTMLElement = HTMLElement>(selector: string): T {
  const target = container.querySelector<T>(selector);
  if (!target) throw new Error(`Missing element: ${selector}`);
  return target;
}
// 기능 : 제어 입력의 네이티브 이벤트로 사용자의 초안을 변경한다.
async function input(selector: string, value: string) {
  await act(async () => {
    const target = element<HTMLInputElement>(selector);
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(target, value);
    target.dispatchEvent(new Event("input", { bubbles: true }));
  });
}
// 기능 : 실제 버튼과 링크의 클릭 핸들러를 실행한다.
async function click(selector: string) { await act(async () => element(selector).click()); }
// 기능 : 목 응답의 완료를 기다리며 React 상태 반영을 포함한다.
async function settle(ms = 500) { await act(async () => { await new Promise(resolve => setTimeout(resolve, ms)); }); }
// 기능 : 실제 선택 요소의 변경 이벤트를 전달한다.
async function select(selector: string, value: string) { await act(async () => { const target = element<HTMLSelectElement>(selector); target.value = value; target.dispatchEvent(new Event("change", { bubbles: true })); }); }
// 기능 : 직접 URL 이동을 실제 앱 라우터에 전달한다.
async function navigate(path: string, state?: unknown) { await act(async () => router.navigate(path, { state })); }
// 기능 : jsdom의 history POP을 실제 라우터에 전달하고 브라우저 엔진 검증과 구분한다.
async function traverse(direction: "back" | "forward") {
  await act(async () => { const popped = new Promise<void>(resolve => window.addEventListener("popstate", () => resolve(), { once: true })); window.history[direction](); await popped; });
}
// 기능 : 가입 화면으로 새 가상 계정과 같은 작업공간을 만든다.
async function register() {
  await input("#signup-email", "setup@example.test"); await input("#signup-name", "Joe Doe");
  await input('.auth-signup input[type="password"]', password); await click(".auth-captcha input");
  await click('.auth-signup button[type="submit"]'); await settle();
  expect(location.pathname).toBe("/onboarding");
}
// 기능 : 관찰된 업종·사업 형태를 선택하고 팀 단계로 이동한다.
async function reachTeam() {
  await click('[role="combobox"]');
  const option = [...container.querySelectorAll<HTMLElement>('[role="option"]')].find(item => item.textContent === "Design")!;
  await act(async () => option.click()); await input("#business-name", "Joe Studio"); await click(".setup-next");
  await select("#business-type", "Registered / Incorporated Business");
  await select("#business-type", "Unregistered Business"); await select("#business-revenue", "RM0 - RM50,000");
  await click(".setup-next");
  expect(container.querySelector(".setup-missing")).toBeNull();
}
// 기능 : 팀 제안과 사용 목적을 유지한 최종 저장 단계로 진입한다.
async function reachFinal() { await reachTeam(); await input('.setup-invites input', "sample@example.test"); await click(".setup-next"); }

describe("G13 local business setup journeys", () => {
  // 기능 : 열린 업종 입력칸을 다시 클릭해도 검색어와 키보드 후보를 유지하고 닫힌 목록의 재열기는 별도로 초기화한다.
  it.each(["Design", "a"])("G13 followup preserves an open industry search on input clicks: %s", async query => {
    await register(); await click('[role="combobox"]'); await input('[role="combobox"]', query);
    const field = element<HTMLInputElement>('[role="combobox"]');
    await act(async () => { field.focus(); field.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true })); });
    const options = [...container.querySelectorAll('[role="option"]')].map(option => option.textContent);
    const activeId = field.getAttribute("aria-activedescendant")!;
    const expectedIndustry = document.getElementById(activeId)!.textContent;
    await click('[role="combobox"]');
    expect(field.value).toBe(query);
    expect([...container.querySelectorAll('[role="option"]')].map(option => option.textContent)).toEqual(options);
    expect(field.getAttribute("aria-activedescendant")).toBe(activeId);
    expect(document.activeElement).toBe(field);
    await act(async () => field.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })));
    expect(field.value).toBe(expectedIndustry);
    expect(field.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(element("#business-name"));
    await click('[role="combobox"]');
    expect(field.value).toBe("");
    expect(element('[role="option"][aria-selected="true"]').textContent).toBe(expectedIndustry);
    await input('[role="combobox"]', "no such industry");
    expect(container.querySelectorAll('[role="option"]')).toHaveLength(0);
    await click('[role="combobox"]');
    expect(field.value).toBe("no such industry");
    expect(container.textContent).toContain("No results found.");
    await act(async () => field.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })));
    expect(field.value).toBe(expectedIndustry);
    expect(field.getAttribute("aria-expanded")).toBe("false");
  });
  // 기능 : 저장 중 이동과 실행 범위 변경은 React 정리 전에 요청을 중단한다.
  it.each(["entry", "actor", "workspace", "reset", "scenario"])("G13 revision aborts a pending save immediately on %s", async mode => {
    await register(); await reachFinal(); await select(".setup-local select", "slow"); await click(".setup-next");
    const workspace = runtime.getSnapshot().workspaceId!; const actor = runtime.getSnapshot().session!.id;
    await act(async () => {
      if (mode === "entry") void router.navigate("/onboarding?step=4&visit=new");
      else if (mode === "actor") runtime.setSession("preview-a");
      else if (mode === "workspace") runtime.setWorkspace(workspace);
      else if (mode === "reset") runtime.reset();
      else company.setScenario("normal");
      await new Promise(resolve => setTimeout(resolve, 1650));
    });
    expect(company.company(workspace)).toBeUndefined();
    expect(auth.getAccount(actor)?.setupComplete ?? false).toBe(false);
  });
  // 기능 : 같은 렌더의 여러 입력 이벤트도 최신 답변에 누적하고 확정 Enter는 제출과 구분한다.
  it("G13 revision merges rapid answers and guards composition-end Enter", async () => {
    await register(); await reachTeam();
    await act(async () => {
      for (const [index, value] of ["ONE@example.test", "two@example.test"].entries()) {
        const field = element<HTMLInputElement>(`.setup-invites .setup-field:nth-child(${index + 1}) input`);
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(field, value);
        field.dispatchEvent(new Event("input", { bubbles: true }));
      }
    });
    expect(element<HTMLInputElement>(".setup-invites .setup-field:nth-child(1) input").value).toBe("ONE@example.test");
    expect(element<HTMLInputElement>(".setup-invites .setup-field:nth-child(2) input").value).toBe("two@example.test");
    await act(async () => {
      const field = element(".setup-invites input"); field.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
      element(".setup-form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      field.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
      const enter = new KeyboardEvent("keydown", { key: "Enter", keyCode: 229, bubbles: true, cancelable: true }); field.dispatchEvent(enter); expect(enter.defaultPrevented).toBe(true);
    });
    expect(container.querySelector(".setup-invites")).not.toBeNull(); await click(".setup-next");
    await act(async () => { element(".setup-purposes label:nth-child(3) input").click(); element(".setup-purposes label:nth-child(4) input").click(); element(".setup-purposes label:nth-child(5) input").click(); });
    expect(container.querySelectorAll(".setup-purposes input:checked")).toHaveLength(4);
    await click(".setup-next"); await settle();
    expect(company.company(runtime.getSnapshot().workspaceId!)?.invites).toEqual(["one@example.test", "two@example.test"]);
  });
  // 기능 : 선택한 공개 플랜은 설문과 회사 저장을 거쳐 명시적인 원래 선택 검토에 남는다.
  it("G13 revision retains a selected public plan through setup and explicit review", async () => {
    await navigate("/pricing?billing=monthly&keep=setup#plans", { selectedFrom: "pricing" });
    await click(".pricing-plan:last-child .pricing-bottom-cta"); await register();
    const handoff = structuredClone(auth.getSnapshot().handoff); expect(handoff?.intent.selection).toMatchObject({ planId: "business", billing: "monthly", currency: "USD" });
    await reachFinal(); await click(".setup-next"); await settle(); await settle(1100);
    expect(auth.getSnapshot().handoff).toEqual(handoff); expect(container.textContent).toContain("Review your selection");
    await click('a[href="/auth/continue"]'); expect(location.pathname).toBe("/auth/continue"); expect(auth.getSnapshot().handoff).toEqual(handoff);
    await click(".auth-boundary button"); expect(location.pathname).toBe("/preview/subscription");
    expect(auth.getSnapshot().handoff).toEqual(handoff);
  });
  // 기능 : 중단된 이력 이동 뒤에는 취소한 저장을 되살리지 않고 새 제출만 실행한다.
  it("G13 revision retries after an interrupted same-entry navigation", async () => {
    await register(); await reachFinal(); await select(".setup-local select", "slow"); await click(".setup-next");
    await act(async () => { await router.navigate("/onboarding?step=4&interrupted=1"); const popped = new Promise<void>(resolve => window.addEventListener("popstate", () => resolve(), { once: true })); window.history.back(); await popped; });
    await settle(1650); expect(location.pathname).toBe("/onboarding"); expect(element(".setup-form").getAttribute("aria-busy")).toBe("false");
    await select(".setup-local select", "normal"); await click(".setup-next"); await settle(); expect(location.pathname).toBe("/app");
  });
  // 기능 : 이전 저장의 취소 핸들러를 재호출해도 새 저장 요청은 취소되지 않는다.
  it("G13 revision rejects an old cancel handler after retry", async () => {
    await register(); await reachFinal(); await select(".setup-local select", "slow"); await click(".setup-next");
    const cancel = element(".setup-cancel"); const propsKey = Object.keys(cancel).find(key => key.startsWith("__reactProps"))!;
    const oldCancel = (Reflect.get(cancel, propsKey) as { onClick: () => void }).onClick;
    await click(".setup-cancel"); await click(".setup-next");
    await act(async () => oldCancel()); await settle(1650);
    expect(location.pathname).toBe("/app");
  });
  // 기능 : 업종 선택 직후 사용자가 외부로 초점을 옮기면 회사명 초점 예약을 폐기한다.
  it("G13 revision preserves external focus after an industry choice", async () => {
    await register(); await click('[role="combobox"]'); const outside = element('.setup-exit a[href="/"]');
    await act(async () => { element('[role="combobox"]').focus(); [...container.querySelectorAll<HTMLElement>('[role="option"]')].find(item => item.textContent === "Design")!.click(); outside.focus(); });
    expect(element("#business-name")).not.toBeNull(); expect(document.activeElement).toBe(outside);
  });
  // 기능 : 보호 화면의 설정 경계가 목적지 state를 설문과 완료까지 유지한다.
  it("G13 revision retains protected destination state through setup", async () => {
    await register(); const target = "/APP/settings/profile?keep=Case#profile"; const state = { keep: { origin: "help" } };
    await navigate(target, state); expect(location.pathname).toBe("/onboarding"); expect(router.state.location.state).toEqual(state);
    await reachFinal(); await click(".setup-next"); await settle();
    expect(location.pathname + location.search + location.hash).toBe(target); expect(router.state.location.state).toEqual(state);
  });
  // 기능 : 라우터 이동 직후 이전 폼 제출이 새 방문의 회사를 저장하지 못하게 한다.
  it("G13 revision rejects submit immediately after route navigation", async () => {
    await register(); await reachFinal();
    const finish = vi.spyOn(company, "finish"); const form = element(".setup-form");
    await act(async () => { const moving = router.navigate("/onboarding?step=4&visit=new"); form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); await moving; });
    expect(finish).not.toHaveBeenCalled(); await settle(); expect(location.pathname).toBe("/onboarding");
    await click(".setup-next"); await settle(); expect(location.pathname).toBe("/app");
  });
  // 기능 : 사용자 변경 직후 이전 세션 종료 버튼이 새 사용자를 로그아웃시키지 못하게 한다.
  it("G13 revision rejects stale end-session and next events after scope changes", async () => {
    await register(); await reachFinal(); const form = element(".setup-form"); const finish = vi.spyOn(company, "finish");
    await act(async () => { runtime.setSession("preview-a"); form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); });
    expect(runtime.getSnapshot().session?.id).toBe("preview-a"); expect(finish).not.toHaveBeenCalled();
  });
  // 기능 : 같은 주소의 새 방문은 업종 검색과 조합 잠금만 정리하고 설문 답변은 유지한다.
  it("G13 revision clears transient composition on reentry and preserves answers", async () => {
    await register(); await reachFinal(); await navigate("/onboarding" + query + "&step=0");
    const name = element("#business-name");
    await act(async () => name.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })));
    await navigate("/ONBOARDING/" + query + "&step=0&visit=new");
    expect(document.title).toContain("Business setup"); expect(element<HTMLInputElement>("#business-name").value).toBe("Joe Studio");
    await click(".setup-next"); expect(container.querySelector("#business-type")).not.toBeNull();
  });
  // 기능 : 취소·실패 후 이미 외부 제어로 옮긴 초점을 다시 빼앗지 않는다.
  it.each(["cancel", "failure"])("G13 revision preserves external focus after %s", async mode => {
    await register(); await reachFinal(); await select(".setup-local select", mode === "cancel" ? "slow" : "fail-once"); await click(".setup-next");
    const outside = element('.setup-exit a[href="/"]');
    await act(async () => { outside.focus(); if (mode === "cancel") element(".setup-cancel").click(); });
    await settle(); expect(document.activeElement).toBe(outside);
  });
  // 기능 : 완료 목적지의 중첩 출발 상태를 보존하며 대시보드 이외에는 초기 로딩을 전달하지 않는다.
  it("G13 revision keeps completion state without dashboard markers on another destination", async () => {
    await register(); await reachFinal(); const target = "/app/settings/profile?keep=Case#profile";
    const state = { publicIntentId: "missing-intent", helpOrigin: "/support?keep=1#faq", helpReturnState: { source: "original" } };
    await navigate("/onboarding?step=4&returnTo=" + encodeURIComponent(target), state);
    await click(".setup-next"); await settle();
    expect(location.pathname + location.search + location.hash).toBe(target); expect(router.state.location.state).toEqual(state);
  });
  // 기능 : StrictMode 재연결 이후에도 최종 저장을 정상적으로 다시 실행한다.
  it("G13 revision completes setup under StrictMode", async () => {
    await act(async () => root.render(<StrictMode><App /></StrictMode>)); await register(); await reachFinal(); await click(".setup-next"); await settle();
    expect(location.pathname).toBe("/app"); expect(runtime.getSnapshot().session?.name).toBe("Joe Doe");
  });
  // 기능 : 조합 중 Enter가 검색 옵션 선택이나 다음 단계 제출로 해석되지 않게 한다.
  it("does not select an industry during synthetic composition", async () => {
    await register(); await click('[role="combobox"]');
    await act(async () => element('[role="combobox"]').dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })));
    await act(async () => element('[role="combobox"]').dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })));
    expect(container.querySelector("#business-name")).toBeNull();
    expect(element('[role="combobox"]').getAttribute("aria-expanded")).toBe("true");
    await act(async () => element('[role="combobox"]').dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })));
    await act(async () => element('[role="combobox"]').dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
    await input('[role="combobox"]', "not-recorded"); expect(container.textContent).toContain("No results found.");
    await act(async () => element('[role="combobox"]').dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
    await act(async () => element('[role="combobox"]').dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true })));
    expect(container.querySelectorAll('[role="option"]')).toHaveLength(12);
    await input('[role="combobox"]', "Design");
    await act(async () => element('[role="combobox"]').dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })));
    expect(element<HTMLInputElement>('[role="combobox"]').value).toBe("Design"); expect(document.activeElement).toBe(element("#business-name"));
  });
  // 기능 : 단계 이동·뒤로·앞으로가 복귀 주소와 현재 이력의 query/hash를 보존한다.
  it("preserves the location context and draft across step navigation and pause", async () => {
    await register(); await navigate("/onboarding" + query + "&source=review#business", { reviewEntry: true });
    await click('[role="combobox"]'); await act(async () => [...container.querySelectorAll<HTMLElement>('[role="option"]')].find(item => item.textContent === "Design")!.click());
    expect(document.activeElement).toBe(element("#business-name"));
    await input("#business-name", "아주 긴 한국어 사업 이름을 입력한 조 스튜디오"); await click(".setup-next");
    expect(new URLSearchParams(location.search).get("source")).toBe("review"); expect(location.hash).toBe("#business");
    expect(router.state.location.state).toMatchObject({ reviewEntry: true });
    await traverse("back"); expect(element<HTMLInputElement>("#business-name").value).toContain("한국어");
    await traverse("forward"); expect(container.querySelector("#business-type")).not.toBeNull();
    await click('.setup-exit a[href="/"]'); await traverse("back");
    expect(new URLSearchParams(location.search).get("returnTo")).toBe(destination);
    expect(container.querySelector("#business-type")).not.toBeNull();
  });
  // 기능 : Pause 뒤 명시적 대시보드 선택은 사업 초안을 유지하면서 새 복귀 목적지를 사용한다.
  it("resumes the draft with a new destination when Go to dashboard is chosen after pause", async () => {
    await register(); await reachTeam(); await input('.setup-invites input', "paused@example.test");
    await click('.setup-exit a[href="/"]'); await click('.public-auth-links a[href="/app"]');
    expect(location.pathname).toBe("/onboarding"); expect(new URLSearchParams(location.search).get("returnTo")).toBe("/app");
    expect(element<HTMLInputElement>('.setup-invites input').value).toBe("paused@example.test");
    await click(".setup-next"); await click(".setup-next"); await settle();
    expect(location.pathname + location.search + location.hash).toBe("/app");
  });
  // 기능 : 무효·미방문 단계와 수정으로 무효화된 이전 답변을 정상 입력 화면으로 복구한다.
  it("normalizes invalid steps and blocks revisiting a future step with invalid earlier answers", async () => {
    await register(); await navigate("/onboarding" + query + "&step=9");
    expect(new URLSearchParams(location.search).has("step")).toBe(false);
    await reachFinal(); await navigate("/onboarding" + query + "&step=1");
    await select("#business-type", ""); await navigate("/onboarding" + query + "&step=4");
    expect(new URLSearchParams(location.search).get("step")).toBe("1");
    expect(element<HTMLSelectElement>("#business-type").value).toBe("");
  });
  // 기능 : 새 문서·익명 직접 온보딩은 유효한 내부 복귀 주소만 가입 경계에 보존한다.
  it("retains a safe destination when an anonymous user enters onboarding directly", async () => {
    await navigate("/onboarding" + query + "&step=4");
    expect(location.pathname + location.search).toBe("/signup" + query);
    await navigate("/onboarding?returnTo=https%3A%2F%2Fevil.test%2Fapp&step=4");
    expect(location.pathname).toBe("/signup"); expect(location.search).toBe("");
  });
  // 기능 : 잘못된 팀 이메일을 입력과 오류에 연결하고 초안을 유지해 수정·건너뛰기를 허용한다.
  it("announces invalid and duplicate teammate suggestions without sending invitations", async () => {
    await register(); await reachTeam();
    expect(container.querySelectorAll(".setup-invites input")).toHaveLength(3);
    await input('.setup-invites .setup-field:nth-child(1) input', "invalid"); await click(".setup-next");
    expect(document.activeElement).toBe(element('.setup-invites .setup-field:nth-child(1) input'));
    expect(element('.setup-invites .setup-field:nth-child(1) input').getAttribute("aria-invalid")).toBe("true");
    expect(element('.setup-invites .setup-field:nth-child(1) input').getAttribute("aria-describedby")).toBe("setup-error");
    await input('.setup-invites .setup-field:nth-child(1) input', "SAMPLE@example.test");
    await input('.setup-invites .setup-field:nth-child(2) input', "sample@example.test"); await click(".setup-next");
    expect(element("#setup-error").textContent).toContain("different");
    await input('.setup-invites .setup-field:nth-child(2) input', ""); await click(".setup-next");
    expect(container.querySelectorAll('.setup-purposes input')).toHaveLength(7);
  });
  // 기능 : 저장 중 같은 경로의 새 이력은 이전 요청을 취소하고 최신 목적지로만 완료한다.
  it("cancels stale saves on same-route history changes", async () => {
    await register(); await reachFinal(); await select(".setup-local select", "slow"); await click(".setup-next");
    const nextDestination = "/app?from=latest#new";
    await navigate("/onboarding?step=4&returnTo=" + encodeURIComponent(nextDestination)); await settle(1650);
    expect(location.pathname).toBe("/onboarding"); expect(element(".setup-form").getAttribute("aria-busy")).toBe("false");
    await select(".setup-local select", "normal"); await click(".setup-next"); await settle();
    expect(location.pathname + location.search + location.hash).toBe(nextDestination);
  });
  // 기능 : 취소·일회 실패·중복 제출에서 초안과 초점을 지키고 재시도 한 번만 저장한다.
  it("preserves answers and focus on cancel and failure before a single retry", async () => {
    await register(); await reachFinal(); await select(".setup-local select", "slow"); await click(".setup-next");
    expect(document.activeElement?.textContent).toBe("Cancel saving");
    await click(".setup-cancel"); expect(document.activeElement).toBe(element(".setup-next"));
    await settle(1650); expect(location.pathname).toBe("/onboarding");
    await select(".setup-local select", "fail-once"); await click(".setup-next"); await settle();
    expect(element("#setup-error").textContent).toContain("input is still here");
    expect(element<HTMLInputElement>('.setup-purposes input').checked).toBe(true);
    await act(async () => { element(".setup-next").click(); element(".setup-next").click(); }); await settle();
    expect(location.pathname + location.search + location.hash).toBe(destination);
    await settle(1100); expect(company.company(runtime.getSnapshot().workspaceId!)?.name).toBe("Joe Studio");
  });
  // 기능 : 초기 대시보드 로딩 중 같은 경로로 이동해도 이전 타이머 취소가 영구 로딩을 남기지 않게 한다.
  it("clears initial dashboard loading after navigation to the same route", async () => {
    await register(); await reachFinal(); await click(".setup-next"); await settle();
    expect(container.querySelectorAll(".setup-loading")).toHaveLength(2);
    await navigate(destination); await settle(1100);
    expect(container.querySelectorAll(".setup-loading")).toHaveLength(0);
    expect(container.querySelector(".setup-checklist")).not.toBeNull();
    expect(container.querySelectorAll("[data-activity-id]").length).toBeGreaterThan(0);
    expect(element(".dashboard-activities").textContent).toContain("created project");
    expect(company.company(runtime.getSnapshot().workspaceId!)?.name).toBe("Joe Studio");
  });
  // 기능 : 같은 회사 저장·초기 점 로딩·빈 집계·팀 제안과 후속 회사 편집 연결을 확인한다.
  it("connects the saved company to the initial dashboard without currency conversion or fake invitations", async () => {
    await register(); await reachFinal();
    await click('.setup-purposes label:nth-child(1) input'); expect(element<HTMLButtonElement>('.setup-next').disabled).toBe(true);
    await click('.setup-purposes label:nth-child(1) input');
    await click('.setup-purposes label:nth-child(3) input'); await click('.setup-purposes label:nth-child(4) input'); await click('.setup-purposes label:nth-child(5) input');
    expect(container.querySelectorAll('.setup-purposes input:checked')).toHaveLength(4);
    await click(".setup-next"); await settle();
    expect(container.querySelectorAll(".setup-loading")).toHaveLength(2);
    expect(container.querySelectorAll(".setup-loading i")).toHaveLength(8);
    expect(element(".setup-greeting h1").textContent).toBe("Your work today");
    expect(element(".workspace-home-greeting").textContent).toContain("Joe");
    await settle(1100); await settle(500);
    expect(container.textContent).toContain("No current activity in time frame."); expect(container.querySelectorAll("[data-activity-id]").length).toBeGreaterThan(0);
    expect(element(".dashboard-activities").textContent).toContain("created project");
    expect(container.textContent).toContain("No tasks yet."); expect(container.textContent).toContain("USD");
    expect(company.company(runtime.getSnapshot().workspaceId!)?.currency).toBe("MYR");
    expect(company.company(runtime.getSnapshot().workspaceId!)?.invites.filter(Boolean)).toEqual(["sample@example.test"]);
    const companyId = element('[data-company-id]').getAttribute("data-company-id");
    await click('.setup-checklist-detail button.setup-solid'); await settle();
    expect(element<HTMLInputElement>('#company-details-form > label input').value).toBe("Joe Studio");
    expect(element('[data-company-id]').getAttribute("data-company-id")).toBe(companyId);
    await act(async () => element('dialog').dispatchEvent(new Event("cancel", { bubbles: true, cancelable: true })));
    await click('.auth-account > button'); await click('#account-popover nav button'); await settle();
    expect(location.pathname).toBe("/login");
    await input('#login-email', "setup@example.test"); await input('#login-password', password); await click('.auth-captcha input');
    await click('.auth-login button[type="submit"]'); await settle();
    expect(location.pathname + location.search + location.hash).toBe(destination);
    expect(element('[data-company-id]').getAttribute("data-company-id")).toBe(companyId);
    expect(container.querySelector('.setup-form')).toBeNull();
    await click('.auth-account > button'); await click('#account-popover a[href="/app/settings/team"]'); await settle();
    expect(location.pathname).toBe("/app/settings/team");
    expect(element(".team-table tbody tr:first-child").textContent).toContain("setup@example.test");
    expect(container.textContent).not.toContain("sample@example.test");
  }, 10000);
});

// 기능 : 설정 화면의 업종과 회사명은 표시 언어가 바뀌어도 같은 저장 값과 입력을 유지한다.
it("TG01 preserves business draft and localizes industry labels", async () => {
  await register(); await click('[role="combobox"]');
  await act(async () => [...container.querySelectorAll<HTMLElement>('[role="option"]')].find(item => item.textContent === "Design")!.click());
  await input("#business-name", "한손 山田 Studio"); const original = element("#business-name");
  for (const [locale, label] of [["ko", "디자인"], ["ja", "デザイン"], ["en", "Design"]]) {
    await select(".entry-header select", locale!);
    expect(element("#business-name")).toBe(original); expect(element<HTMLInputElement>("#business-name").value).toBe("한손 山田 Studio");
    expect(element<HTMLInputElement>('[role="combobox"]').value).toBe(label);
  }
});
