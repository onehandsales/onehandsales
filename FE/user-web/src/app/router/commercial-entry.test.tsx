import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RouterProvider } from "react-router-dom";
import { AppProviders } from "../providers/app-providers";
import { usePreviewEnvironment, type PreviewRuntime } from "@/features/preview";
import { usePublicExperience } from "@/features/public-web";
import { useSubscriptionStore } from "@/features/product-subscription";
import { router } from "./router";

let container: HTMLDivElement;
let root: Root;
let runtime: PreviewRuntime;
let publicState: ReturnType<typeof usePublicExperience>;
let subscriptions: ReturnType<typeof useSubscriptionStore>["store"];

// 기능 : 실제 공급자의 공개 인계·실행 문맥·구독 저장소를 관찰하며 동작을 대체하지 않는다.
function ScopeProbe() {
  runtime = usePreviewEnvironment().runtime;
  publicState = usePublicExperience();
  subscriptions = useSubscriptionStore().store;
  return null;
}

// 기능 : 앱과 동일한 공급자·라우터에 관찰자만 추가해 실제 상태 전이를 검증한다.
function TestApp() { return <AppProviders><ScopeProbe /><RouterProvider router={router} /></AppProviders>; }
const missingDomMethods = [
  [HTMLElement.prototype, "scrollIntoView"],
  [HTMLDialogElement.prototype, "showModal"],
  [HTMLDialogElement.prototype, "close"],
] as const;
const originalMethods = missingDomMethods.map(([prototype, name]) => Object.getOwnPropertyDescriptor(prototype, name));

// 기능 : 실제 공급자·라우터를 사용하고 jsdom에 없는 화면·네이티브 모달 기능만 대체한다.
beforeEach(async () => {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(min-width: 992px)", media: query, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("scrollTo", () => {});
  vi.stubGlobal("IntersectionObserver", class { observe() {} disconnect() {} unobserve() {} });
  Object.defineProperty(HTMLElement.prototype, "scrollIntoView", { configurable: true, value() {} });
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", { configurable: true, value(this: HTMLDialogElement) { this.open = true; } });
  Object.defineProperty(HTMLDialogElement.prototype, "close", { configurable: true, value(this: HTMLDialogElement) { this.open = false; } });
  container = document.createElement("div"); document.body.append(container); root = createRoot(container);
  await router.navigate("/pricing", { replace: true });
  await act(async () => root.render(<TestApp />));
});

// 기능 : 검증마다 공급자 메모리와 DOM·대체 기능을 정리한다.
afterEach(async () => {
  await act(async () => root.unmount()); container.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals();
  missingDomMethods.forEach(([prototype, name], index) => {
    const descriptor = originalMethods[index];
    if (descriptor) Object.defineProperty(prototype, name, descriptor);
    else Reflect.deleteProperty(prototype, name);
  });
});

// 기능 : 필수 표시 요소의 누락을 즉시 실패로 판정한다.
function element<T extends HTMLElement = HTMLElement>(selector: string): T {
  const node = container.querySelector<T>(selector);
  if (!node) throw new Error(`Missing element: ${selector}`);
  return node;
}

// 기능 : 실제 DOM 클릭으로 이동과 상태 전이를 실행한다.
async function click(selector: string) { await act(async () => element(selector).click()); }
// 기능 : 이동 함수를 대체하지 않고 실제 앱 라우터로 경로를 전환한다.
async function navigate(path: string) { await act(async () => router.navigate(path)); }
// 기능 : 실제 history의 이동 이벤트까지 기다려 이력별 복귀를 확인한다.
async function traverse(direction: "back" | "forward") {
  await act(async () => {
    const changed = new Promise<void>(resolve => window.addEventListener("popstate", () => resolve(), { once: true }));
    window.history[direction](); await changed;
  });
}
// 기능 : 후기 출처에서 원래 이력 복귀가 완료될 때까지 기다리고 연속 입력도 검증할 수 있게 한다.
async function returnFromReview(activateTwice = false) {
  const control = element(".public-pending button");
  await act(async () => {
    const changed = new Promise<void>(resolve => window.addEventListener("popstate", () => resolve(), { once: true }));
    control.click();
    if (activateTwice) control.click();
    await changed;
  });
}
// 기능 : 제어 입력에 네이티브 값 변경과 입력 이벤트를 전달한다.
async function input(value: string) {
  const field = element<HTMLInputElement>(".intro-hero input");
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(field, value);
    field.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

// 기능 : 기존 구독의 실제 로컬 조회 지연을 React 처리 범위에서 기다리고 표시 실패를 제한 시간 안에 보고한다.
async function waitForSubscription() {
  const deadline = Date.now() + 3000;
  while (true) {
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 100)); });
    if (container.querySelector("[data-open-subscription], [data-subscription-id]")) return;
    if (Date.now() >= deadline) throw new Error("Existing subscription view did not finish loading");
  }
}

// 기능 : 가격·후기와 인증·구독 인계의 실제 라우터 회귀를 검증한다.
describe("G04 commercial routes and connected handoffs", () => {
  // 기능 : CTA 이동 직후 원래 화면으로 새 이력이 덮어써져도 이전 제출 잠금이 재진입을 막지 않는다.
  it.each(["pricing", "reviews"])("allows a new %s handoff after an interrupted navigation", async function checkInterruptedEntry(page) {
    const origin = `/${page}?keep=interrupted#origin`;
    await navigate(origin);
    const selector = page === "pricing" ? ".pricing-bottom-cta" : ".reviews-ratings a";
    await act(async () => {
      element(selector).click();
      await router.navigate(origin, { state: { entry: "returned" } });
    });
    expect(window.location.pathname).toBe(`/${page}`);
    const count = Object.keys(publicState.intents).length;
    await click(selector);
    expect(window.location.pathname).toBe(page === "pricing" ? "/signup" : "/outbound/reviews/g2");
    expect(Object.keys(publicState.intents)).toHaveLength(count + 1);
  });

  // 기능 : 새 이력 대신 실제 뒤로가기가 먼저 도착해도 같은 키의 화면에서 다시 인계할 수 있다.
  it.each(["pricing", "reviews"])("allows a new %s handoff after immediate history return", async function checkInterruptedHistory(page) {
    await navigate(`/${page}?keep=history#origin`);
    const originalKey = router.state.location.key;
    const selector = page === "pricing" ? ".pricing-bottom-cta" : ".reviews-ratings a";
    await act(async () => {
      element(selector).click();
      const changed = new Promise<void>(resolve => window.addEventListener("popstate", () => resolve(), { once: true }));
      window.history.back(); await changed;
    });
    expect(router.state.location.key).toBe(originalKey);
    await click(selector);
    expect(window.location.pathname).toBe(page === "pricing" ? "/signup" : "/outbound/reviews/g2");
  });

  // 기능 : 가격·후기가 공유하는 가입 링크도 빠른 새 이력과 뒤로가기 이후 다시 실행할 수 있다.
  it.each([
    ["review hero", "/reviews", ".reviews-heading > a"],
    ["pricing support", "/pricing", '.public-support a[href="/signup"]'],
    ["reviews trial", "/reviews", ".public-trial-banner a"],
  ] as const)("releases interrupted shared signup from %s", async function checkSharedSignup(_label, path, selector) {
    for (const mode of ["new-entry", "history"]) {
      const origin = `${path}?keep=${mode}#origin`;
      await navigate(origin);
      await act(async () => {
        element(selector).click();
        if (mode === "new-entry") await router.navigate(origin);
        else {
          const changed = new Promise<void>(resolve => window.addEventListener("popstate", () => resolve(), { once: true }));
          window.history.back(); await changed;
        }
      });
      await click(selector);
      expect(window.location.pathname).toBe("/signup");
      await click(".auth-below > .auth-secondary");
      expect(window.location.pathname + window.location.search + window.location.hash).toBe(origin);
    }
  });

  // 기능 : 주기 선택은 billing만 변경하고 출발 이력의 중첩 상태와 라디오 초점을 보존한다.
  it("preserves entry state and radio focus when changing billing", async () => {
    const state = { entry: { source: "audit", selected: ["price"] } };
    await act(async () => router.navigate("/pricing?keep=audit#plans", { state }));
    await act(async () => element('input[value="monthly"]').focus());
    await click('input[value="monthly"]');
    expect(router.state.location.state).toEqual(state);
    expect(document.activeElement).toBe(element('input[value="monthly"]'));
  });

  // 기능 : 가격·후기 전용 CTA도 복귀 상태를 제출 시점의 독립 snapshot으로 전달한다.
  it.each(["guest-plan", "owner-plan", "review"])("snapshots return state for %s", async function checkSnapshot(kind) {
    if (kind === "owner-plan") await act(async () => runtime.setSession("preview-a"));
    const path = kind === "review" ? "/reviews?keep=audit#review-11-brianna" : "/pricing?billing=monthly&keep=audit#plans";
    const state = { entry: { selected: [kind] } };
    await act(async () => router.navigate(path, { state }));
    await click(kind === "review" ? ".reviews-ratings a" : ".pricing-plan[aria-labelledby=plan-professional] .pricing-bottom-cta");
    const intent = publicState.intents[router.state.location.state.publicIntentId];
    expect(intent?.returnState).toEqual(state);
    state.entry.selected.push("later");
    expect(intent?.returnState).toEqual({ entry: { selected: [kind] } });
  });

  // 기능 : 유효한 인계를 받은 로컬 안내는 명시적 취소에서 URL과 중첩 복귀 상태를 함께 복원한다.
  it.each(["/preview/subscription", "/outbound/reviews/g2"])("restores return state when cancelling %s", async function checkCancel(path) {
    const origin = path === "/preview/subscription" ? "/pricing?keep=audit#plans" : "/reviews?keep=audit#review-11-brianna";
    const state = { entry: { source: path } };
    await act(async () => {
      const publicIntentId = publicState.start("audit", origin.split("?")[0]!, false, { returnTo: origin, returnState: state });
      await router.navigate(path, { state: { publicIntentId } });
    });
    await click(".public-pending button");
    expect(window.location.pathname + window.location.search + window.location.hash).toBe(origin);
    expect(router.state.location.state).toEqual(state);
  });

  // 기능 : 새 이력·사용자·작업공간에서는 이전 영상 안내와 잠금을 폐기하고 유효한 초점을 복구한다.
  it.each(["history", "user", "workspace"])("releases video state across %s changes", async function checkVideoLifetime(kind) {
    await act(async () => runtime.setSession("preview-a"));
    await navigate("/reviews?keep=video#origin");
    const overflow = document.body.style.overflow;
    await act(async () => element(".review-video-poster").focus());
    await click(".review-video-poster");
    if (kind === "history") await navigate("/reviews?keep=video#origin");
    else if (kind === "user") await act(async () => runtime.setSession("preview-b"));
    else {
      const other = runtime.getSnapshot().session!.workspaces.find(item => item.id !== runtime.getSnapshot().workspaceId)!;
      await act(async () => runtime.setWorkspace(other.id));
    }
    expect(container.querySelector("dialog") === null).toBe(true);
    expect(document.body.style.overflow).toBe(overflow);
    expect(document.activeElement === document.body).toBe(false);
    await click(".review-video-poster"); await click(".dialog__close");
  });

  // 기능 : 범위 변경 전에 다른 살아 있는 제어로 옮긴 초점은 영상 안내 정리가 빼앗지 않는다.
  it("preserves focus moved outside the video before a scope change", async () => {
    await navigate("/reviews");
    await act(async () => element(".review-video-poster").focus()); await click(".review-video-poster");
    const control = element("#public-navigation button");
    await act(async () => control.focus());
    await act(async () => runtime.setSession("preview-a"));
    expect(container.querySelector("dialog") === null).toBe(true);
    expect(document.activeElement === control).toBe(true);
  });

  // 기능 : 안내가 닫힌 동안의 범위 변경은 이후 새 안내의 포스터 복귀를 가로채지 않는다.
  it("does not reuse outside focus from an earlier closed entry", async () => {
    await navigate("/reviews");
    await act(async () => element("#public-navigation button").focus());
    await act(async () => runtime.setSession("preview-a"));
    await act(async () => element(".review-video-poster").focus());
    await click(".review-video-poster"); await click(".dialog__close");
    expect(document.activeElement).toBe(element(".review-video-poster"));
  });

  // 기능 : 공개 선택과 실제 기존 G79 표시·복귀가 구독·영수증·역할을 변경하지 않는지 확인한다.
  it.each(["empty", "saved"])("round trips through G79 without writing %s subscription data", async function checkSubscriptionBoundary(mode) {
    await act(async () => runtime.setSession("preview-a"));
    const preview = runtime.getSnapshot();
    const scope = { actorId: preview.session!.id, workspaceId: preview.workspaceId!, revision: preview.revision };
    if (mode === "saved") {
      await act(async () => {
        const request = subscriptions.begin(scope, "monthly", "virtual-valid");
        await subscriptions.verify(scope, request.id, new AbortController().signal);
        await subscriptions.commit(scope, request.id, new AbortController().signal);
      });
    }
    const before = await subscriptions.read(scope, new AbortController().signal);
    const begin = vi.spyOn(subscriptions, "begin"), commit = vi.spyOn(subscriptions, "commit");
    const state = { entry: { source: "owner-price" } };
    const origin = "/pricing?billing=yearly&keep=audit#plans";
    await act(async () => router.navigate(origin, { state }));
    await click(".pricing-plan[aria-labelledby=plan-professional] .pricing-bottom-cta");
    const intentId = router.state.location.state.publicIntentId;
    await click(".public-pending a.public-button");
    expect(window.location.pathname + window.location.search).toBe("/app/settings/subscription?plan=professional&cycle=yearly");
    await waitForSubscription();
    expect(container.querySelector("dialog")).toBeNull();
    if (mode === "saved") expect(element("[data-subscription-id]").getAttribute("data-subscription-id")).toBe(before.subscription?.id);
    await click("[data-return-pricing]");
    expect(router.state.location.state.publicIntentId).toBe(intentId);
    await click(".public-pending button");
    expect(window.location.pathname + window.location.search + window.location.hash).toBe(origin);
    expect(router.state.location.state).toEqual(state);
    expect(await subscriptions.read(scope, new AbortController().signal)).toEqual(before);
    expect(runtime.getSnapshot()).toEqual(preview);
    expect(begin).not.toHaveBeenCalled(); expect(commit).not.toHaveBeenCalled();
    begin.mockRestore(); commit.mockRestore();
  });

  // 기능 : 모든 후기 출처 링크가 기존 목적지 ID와 동일 출발 상태로 왕복하며 재선택도 가능한지 확인한다.
  it("preserves all review destination identities and reentry", async () => {
    const origin = "/reviews?keep=links#review-11-brianna", state = { entry: { source: "reviews" } };
    await act(async () => router.navigate(origin, { state }));
    const paths = Array.from(container.querySelectorAll<HTMLAnchorElement>('.reviews-ratings a, .review-card a'), link => link.pathname);
    expect(new Set(paths).size).toBe(13);
    for (const path of paths) {
      await click(`a[href="${path}"]`);
      expect(window.location.pathname).toBe(path);
      expect(element(".public-pending").textContent).toContain("지금은 원래 출처를 열 수 없어요");
      await returnFromReview();
      expect(window.location.pathname + window.location.search + window.location.hash).toBe(origin);
      expect(router.state.location.state).toEqual(state);
    }
    await act(async () => router.navigate(origin, { state }));
    await click('.reviews-ratings a'); await returnFromReview();
    expect(router.state.location.state).toEqual(state);
  });

  // 기능 : 수정 키 클릭은 새 탭용 href만 제공하고 일반 클릭의 선택 인계나 제출 잠금을 만들지 않는다.
  it.each(["pricing", "reviews"])("keeps modified %s links independent of handoff memory", async function checkModifiedLink(page) {
    await navigate(`/${page}?keep=modifier#origin`);
    const selector = page === "pricing" ? ".pricing-bottom-cta" : ".reviews-ratings a";
    const target = element<HTMLAnchorElement>(selector), intents = publicState.intents;
    expect(target.pathname).toBe(page === "pricing" ? "/signup" : "/outbound/reviews/g2");
    let handled = true;
    // 기능 : jsdom의 실제 새 탭 생성만 막고 앱 핸들러가 기본 동작을 막았는지는 별도로 관찰한다.
    function preventNativeNavigation(event: MouseEvent) { handled = event.defaultPrevented; event.preventDefault(); }
    document.addEventListener("click", preventNativeNavigation, { once: true });
    await act(async () => target.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, ctrlKey: true, button: 0 })));
    expect(handled).toBe(false); expect(publicState.intents).toBe(intents);
    expect(window.location.pathname).toBe(`/${page}`);
    await click(selector);
    expect(publicState.intents[router.state.location.state.publicIntentId]).toBeDefined();
  });

  // 기능 : 주기 전환이 다른 query·hash와 이력별 선택을 유지하는지 확인한다.
  it("preserves the full URL through billing changes and history", async () => {
    await navigate("/pricing?entry=footer&billing=unknown#plans");
    expect(element<HTMLInputElement>('input[value="yearly"]').checked).toBe(true);
    await click('input[value="monthly"]');
    expect(window.location.search).toBe("?entry=footer&billing=monthly");
    expect(window.location.hash).toBe("#plans");
    await traverse("back"); expect(element<HTMLInputElement>('input[value="yearly"]').checked).toBe(true);
    await traverse("forward"); expect(element<HTMLInputElement>('input[value="monthly"]').checked).toBe(true);
  });

  // 기능 : 세 플랜·두 주기·상하단 열두 CTA의 가격 의미와 가입 왕복 뒤 출발 주소·상태를 검증한다.
  it("hands off the same plan from both CTAs and restores query and hash on cancel", async () => {
    const plans = [["starter", "Starter", 25, 21], ["professional", "Professional", 39, 32], ["business", "Business", 79, 66]] as const;
    for (const billing of ["monthly", "yearly"] as const) for (const [id, name, monthly, equivalent] of plans) {
      for (const selector of [".pricing-plan-summary a", ".pricing-bottom-cta"]) {
        const origin = `/pricing?billing=${billing}&entry=footer#plans`, state = { entry: { id, billing, selector } };
        await act(async () => router.navigate(origin, { state }));
        await click(`article[aria-labelledby="plan-${id}"] ${selector}`);
        expect(window.location.pathname + window.location.search).toBe("/signup");
        const selected = publicState.intents[router.state.location.state.publicIntentId]?.selection;
        expect(selected).toEqual({ planId: id, planName: name, billing, priceVersion: "bonsai-public-legacy-20240118-catalog2146", currency: "USD", displayedMonthlyAmount: billing === "yearly" ? equivalent : monthly, amountMeaning: billing === "yearly" ? "annual-monthly-equivalent" : "monthly-price", derivedAnnualSubtotal: billing === "yearly" ? equivalent * 12 : null });
        await click('.auth-header a[href="/login"]'); await click('.auth-header a[href="/signup"]');
        await click(".auth-below > .auth-secondary");
        expect(window.location.pathname + window.location.search + window.location.hash).toBe(origin);
        expect(router.state.location.state).toEqual(state);
      }
    }
  });

  // 기능 : 같은 프레임의 연속 주기 선택과 중복 CTA가 마지막 주기·첫 플랜만 인계하는지 확인한다.
  it("uses the latest billing value and ignores duplicate plan submission", async () => {
    await act(async () => {
      element('input[value="monthly"]').click(); element('input[value="yearly"]').click();
      const first = element('.pricing-plan[aria-labelledby=plan-professional] .pricing-plan-summary a');
      const second = element('.pricing-plan:last-child .pricing-bottom-cta');
      first.click(); second.click();
    });
    expect(element(".plan-handoff-summary").textContent).toContain("Professional");
    expect(element(".plan-handoff-summary").textContent).toContain("$384 USD");
    await traverse("back"); expect(window.location.pathname).toBe("/pricing");
    await traverse("forward"); expect(element(".plan-handoff-summary").textContent).toContain("Professional");
  });

  // 기능 : 이전 플랜 이력·로그인 왕복·다른 소개 초안을 새 플랜 선택과 분리한다.
  it("keeps older plan snapshots and unrelated drafts through auth round trips", async () => {
    await navigate("/crm"); await input("crm@example.test");
    await navigate("/pricing"); await click('.pricing-plan:first-child .pricing-plan-summary a');
    await click('.auth-header a[href="/login"]');
    expect(element(".plan-handoff-summary").textContent).toContain("$252 USD");
    await traverse("back");
    await navigate("/pricing?billing=monthly"); await click('.pricing-plan:last-child .pricing-bottom-cta');
    expect(element(".plan-handoff-summary").textContent).toContain("$79 USD");
    await traverse("back"); await traverse("back");
    expect(element(".plan-handoff-summary").textContent).toContain("$252 USD");
    await click(".auth-below > .auth-secondary");
    await navigate("/crm"); expect(element<HTMLInputElement>(".intro-hero input").value).toBe("crm@example.test");
  });

  // 기능 : 명시적 가상 세션만 G79 경계를 열고 사용자 변경과 Reset이 오래된 인계를 폐기하는지 확인한다.
  it("limits signed-in selection to G79 and invalidates intent on scope change and reset", async () => {
    await navigate("/components");
    await act(async () => {
      const select = element<HTMLSelectElement>(".preview-tools select"); select.value = "preview-a";
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    await navigate("/pricing?billing=yearly"); await click('.pricing-plan:last-child .pricing-bottom-cta');
    expect(window.location.pathname).toBe("/preview/subscription");
    expect(element(".plan-handoff-summary").textContent).toContain("$792 USD");
    expect(element(".plan-handoff-summary").textContent).toContain("계속하기 전에 플랜과 청구 주기를 확인해 주세요");
    await click(".public-pending button");
    expect(window.location.pathname + window.location.search).toBe("/pricing?billing=yearly");
    await click('.pricing-plan:last-child .pricing-bottom-cta');
    await navigate("/components");
    expect(element<HTMLSelectElement>(".preview-tools select").value).toBe("preview-a");
    await act(async () => {
      const select = element<HTMLSelectElement>(".preview-tools select"); select.value = "preview-b";
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    await traverse("back"); expect(container.querySelector(".plan-handoff-summary")).toBeNull();
    await navigate("/pricing?billing=monthly"); await click('.pricing-plan[aria-labelledby=plan-professional] .pricing-bottom-cta');
    expect(element(".plan-handoff-summary").textContent).toContain("$39 USD");
    await navigate("/components"); await click(".preview-tools button");
    await traverse("back"); expect(container.querySelector(".plan-handoff-summary")).toBeNull();
  });

  // 기능 : 후기 출처 안내의 취소와 이력 복귀가 query·hash를 잃지 않는지 확인한다.
  it("keeps review origin query and hash through local outbound cancellation", async () => {
    const origin = "/reviews?entry=footer#review-11-brianna";
    await navigate(origin);
    const originKey = router.state.location.key;
    await click('.reviews-ratings a');
    expect(window.location.pathname).toBe("/outbound/reviews/g2");
    await traverse("back"); await traverse("forward");
    await returnFromReview(true);
    expect(router.state.location.key).toBe(originKey);
    expect(window.location.pathname + window.location.search + window.location.hash).toBe(origin);
    expect(container.querySelectorAll(".review-card")).toHaveLength(30);
    expect(container.querySelectorAll('.reviews-ratings a[href^="/outbound/reviews/"], .review-card a[href^="/outbound/reviews/"]')).toHaveLength(13);
  });

  // 기능 : 후기 가입 CTA도 출발 URL을 보존하고 로그인 왕복 후 취소할 수 있는지 확인한다.
  it("restores the reviews URL after signup and login cancellation", async () => {
    const origin = "/reviews?entry=footer#review-11-brianna";
    await navigate(origin); await click('.reviews-heading > a');
    await click('.auth-header a[href="/login"]'); await traverse("back");
    await click(".auth-below > .auth-secondary");
    expect(window.location.pathname + window.location.search + window.location.hash).toBe(origin);
  });

  // 기능 : 영상 안내의 닫기·초점·스크롤 복원과 미디어 미제공 경계를 확인한다.
  it("restores focus and scroll lock after video cancel and clears modal on reentry", async () => {
    await navigate("/reviews");
    const trigger = element(".review-video-poster"); trigger.focus();
    const overflow = document.body.style.overflow;
    await click(".review-video-poster");
    expect(element("dialog").textContent).toContain("현재 이 영상을 재생할 수 없어요");
    expect(container.querySelector("video, iframe, audio")).toBeNull();
    expect(document.activeElement).toBe(element("[data-dialog-heading]"));
    await act(async () => element("dialog").dispatchEvent(new Event("cancel", { cancelable: true })));
    expect(document.activeElement).toBe(trigger); expect(document.body.style.overflow).toBe(overflow);
    await click(".review-video-poster"); await click(".dialog__close"); expect(document.activeElement).toBe(trigger);
    await click(".review-video-poster"); await navigate("/pricing"); await traverse("back");
    expect(container.querySelector("dialog")).toBeNull(); expect(document.body.style.overflow).toBe(overflow);
  });

  // 기능 : 등록된 별칭에는 같은 화면과 복귀를 제공하고 후기 ID는 원래 대소문자로 확인한다.
  it("keeps pricing and review meaning across accepted URL aliases", async () => {
    await navigate("/PRICING/?billing=monthly#plans");
    expect(element('.public-header a[href="/pricing"]').getAttribute("aria-current")).toBe("page");
    expect(element<HTMLInputElement>('input[name="billing"][value="monthly"]').checked).toBe(true);
    await navigate("/PREVIEW/SUBSCRIPTION/");
    expect(element(".public-pending h1").textContent).toBe("선택한 구독 플랜");
    await click(".public-pending button");
    expect(location.pathname).toBe("/pricing");

    await navigate("/OUTBOUND/REVIEWS/g2/");
    expect(element(".commercial-source-url dd").textContent).toBe("https://www.g2.com/products/bonsai/reviews");
    await click(".public-pending button");
    expect(location.pathname).toBe("/reviews");
    await navigate("/outbound/reviews/G2/");
    expect(container.querySelector(".commercial-source-url")).toBeNull();
  });

  // 기능 : 선택 없는 직접 URL에서는 로그인 상태여도 임의 플랜을 인계하지 않는다.
  it("requires a retained selection before entering signed-in subscription settings", async () => {
    await act(async () => runtime.setSession("preview-a"));
    await navigate("/preview/subscription");
    expect(element(".public-pending").textContent).toContain("요금 페이지에서 플랜과 청구 주기를 선택해 주세요");
    expect(container.querySelector(".public-pending a.public-button")).toBeNull();
    await click(".public-pending button");
    expect(window.location.pathname).toBe("/pricing");
  });

  // 기능 : 새 공급자 수명에서는 이력 ID가 있어도 이전 메모리 선택을 재사용하지 않는지 확인한다.
  it("discards handoff memory on provider remount while retaining the URL cycle", async () => {
    await navigate("/pricing?billing=monthly"); await click('.pricing-plan[aria-labelledby=plan-professional] .pricing-bottom-cta');
    await act(async () => root.unmount()); root = createRoot(container);
    await act(async () => root.render(<TestApp />));
    expect(container.querySelector(".plan-handoff-summary")).toBeNull();
    await traverse("back"); expect(element<HTMLInputElement>('input[value="monthly"]').checked).toBe(true);
  });
});
