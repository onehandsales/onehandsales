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
// 기능 : 실제 실행 문맥을 관찰해 화면 정리 전 범위 변경을 검증한다.
function ScopeProbe() { runtime = usePreviewEnvironment().runtime; return null; }
// 기능 : 제품과 동일한 공급자·라우터에 실행 문맥 관찰자만 추가한다.
function App() { return <AppProviders><ScopeProbe /><RouterProvider router={router} /></AppProviders>; }

// 기능 : 실제 앱·라우터·메모리 공급자를 조립하고 jsdom의 미지원 화면 측정만 대체한다.
beforeEach(async () => {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(min-width: 992px)", media: query, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("scrollTo", () => {});
  vi.stubGlobal("IntersectionObserver", class { observe() {} disconnect() {} unobserve() {} });
  container = document.createElement("div"); document.body.append(container); root = createRoot(container);
  await router.navigate("/affiliates", { replace: true });
  await act(async () => root.render(<App />));
});
// 기능 : 각 검증의 공급자·구독과 DOM을 정리해 목 상태를 다음 검증과 분리한다.
afterEach(async () => { await act(async () => root.unmount()); container.remove(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });
// 기능 : 필요한 화면 요소가 없으면 해당 시나리오를 실패시킨다.
function element<T extends HTMLElement = HTMLElement>(selector: string): T {
  const target = container.querySelector<T>(selector);
  if (!target) throw new Error(`Missing element: ${selector}`);
  return target;
}
// 기능 : 실제 라우터에 주소와 선택적인 이력 상태를 전달한다.
async function navigate(path: string, state?: unknown) { await act(async () => router.navigate(path, { state })); }
// 기능 : 실제 링크나 버튼의 클릭 처리와 React 반영을 기다린다.
async function click(selector: string) { await act(async () => element(selector).click()); }
// 기능 : 실제 브라우저 이력 API의 POP 이벤트를 기다려 이동 결과를 검사한다.
async function traverse(direction: "back" | "forward") {
  await act(async () => {
    const popped = new Promise<void>(resolve => window.addEventListener("popstate", () => resolve(), { once: true }));
    window.history[direction](); await popped;
  });
}
// 기능 : 복귀 버튼이 시작한 실제 이력 이동과 렌더링을 기다린다.
async function returnToSource() { await click(".company-outbound button"); await settle(); }
// 기능 : 로컬 비동기 상태와 POP 렌더링이 반영될 시간을 제공한다.
async function settle(milliseconds = 130) { await act(async () => { await new Promise(resolve => setTimeout(resolve, milliseconds)); }); }
// 기능 : 복귀 결과에 검색 조건과 문서 위치가 함께 남는지 비교한다.
function currentUrl() { return location.pathname + location.search + location.hash; }
// 기능 : 제어 입력의 네이티브 변경 이벤트를 전달한다.
async function input(selector: string, value: string) {
  await act(async () => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
    if (!setter) throw new Error("Input setter is unavailable");
    const target = element<HTMLInputElement>(selector); setter.call(target, value);
    target.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

// 기능 : 공개 회사 소개와 정책 읽기·로컬 목적지·직접 연결된 인증 복귀를 검증한다.
describe("G09 company and historical policy journeys", () => {
  // 기능 : 같은 문서의 새 이력에서는 읽던 제어와 외부 초점을 유지하고 최신 복귀 상태를 사용한다.
  it("preserves focused company controls across same-path entries", async () => {
    for (const [path, selector] of [["/legal/privacy", ".policy-links a"], ["/outbound/careers", ".company-outbound button"]]) {
      await navigate("/careers?keep=source#values", { keep: "source" });
      await click(".careers-copy a"); const source = router.state.location.state;
      await navigate(path!, source); const control = element(selector!); control.focus();
      const previousKey = router.state.location.key;
      await navigate(path + "?keep=next#reading", source);
      expect(router.state.location.key).not.toBe(previousKey);
      expect(document.activeElement).toBe(control); expect(control.isConnected).toBe(true);
      const outside = element('.public-footer a[href="/careers"]'); outside.focus();
      await navigate(path + "?keep=third#reading", source); expect(document.activeElement).toBe(outside);
      if (path === "/outbound/careers") {
        await returnToSource(); expect(currentUrl()).toBe("/careers?keep=source#values");
        expect(router.state.location.state).toEqual({ keep: "source" });
      }
    }
  });

  // 기능 : 추천에서 제휴로 나가는 링크도 범위 변경 직후의 이전 클릭과 정상 중복 실행을 구분한다.
  it("rejects stale referral entry and deduplicates current affiliate activation", async () => {
    await act(async () => runtime.setSession("preview-a"));
    const source = "/app/referral?keep=entry#link";
    await navigate(source, { keep: "entry" }); await settle(300);
    const stale = element("[data-referral-affiliate]");
    await act(async () => { runtime.setWorkspace("studio-a-two"); stale.click(); });
    await settle(300); expect(currentUrl()).toBe(source);
    const index = window.history.state.idx;
    await act(async () => { const link = element("[data-referral-affiliate]"); link.click(); link.click(); });
    expect(window.history.state.idx).toBe(index + 1); expect(location.pathname).toBe("/affiliates");
    await click(".referral-affiliate-return"); await settle(300);
    expect(currentUrl()).toBe(source); expect(router.state.location.state).toEqual({ keep: "entry" });
  });

  // 기능 : 라우터가 허용한 주소 변형에서도 원래 문서와 스타일·제목을 선택하고 식별자는 변조하지 않는다.
  it("renders company aliases with the right document and preserves destination ID case", async () => {
    for (const [path, selector, title] of [["/AFFILIATES/", ".affiliate-content", "Affiliate Program"], ["/CAREERS/", ".careers-content", "Careers"], ["/LEGAL/PRIVACY/", ".is-privacy", "Privacy"], ["/LEGAL/TERMS/", ".is-terms", "Terms & Conditions"], ["/OUTBOUND/careers/", ".company-outbound", "Open positions"]]) {
      await navigate(path + "?keep=alias#source", { alias: path });
      expect(container.querySelector(selector!)).not.toBeNull();
      expect(container.querySelector(".public-company")).not.toBeNull();
      expect(document.title).toContain(title);
      expect(currentUrl()).toBe(path + "?keep=alias#source");
    }
    await navigate("/outbound/CAREERS");
    expect(container.textContent).not.toContain("https://bonsai.crew.work/jobs");
  });

  // 기능 : 같은 CTA의 연속 이벤트는 안내 이력을 하나만 만들고 복귀 후 다시 실행할 수 있다.
  it("creates one outbound entry for repeated CTA activation", async () => {
    const index = window.history.state.idx;
    await act(async () => { const link = element(".affiliate-hero a"); link.click(); link.click(); });
    expect(window.history.state.idx).toBe(index + 1);
    await returnToSource(); expect(location.pathname).toBe("/affiliates");
    await click(".affiliate-hero a"); expect(location.pathname).toBe("/outbound/affiliate-application");
  });

  // 기능 : 공통 푸터의 소셜 안내도 연속 클릭에서 이력을 하나만 만들고 다른 소비 화면으로 복귀한다.
  it("deduplicates social footer navigation without changing the source state", async () => {
    await navigate("/support?keep=footer#channels", { keep: "social" }); const index = window.history.state.idx;
    await act(async () => { const link = element('.public-footer a[href="/outbound/linkedin"]'); link.click(); link.click(); });
    expect(window.history.state.idx).toBe(index + 1);
    const source = router.state.location.state;
    await click('.public-footer a[href="/outbound/linkedin"]');
    expect(window.history.state.idx).toBe(index + 1); expect(router.state.location.state).toEqual(source);
    await click('.public-footer a[href="/outbound/twitter"]'); expect(location.pathname).toBe("/outbound/twitter");
    await returnToSource(); expect(location.pathname).toBe("/outbound/linkedin");
    await returnToSource(); expect(currentUrl()).toBe("/support?keep=footer#channels"); expect(router.state.location.state).toEqual({ keep: "social" });
  });

  // 기능 : 오래된 CTA는 이동하지 않고 수정 키와 외부에서 취소한 클릭은 이력·잠금을 소비하지 않는다.
  it("preserves modified links and rejects obsolete CTA events", async () => {
    const link = element<HTMLAnchorElement>(".affiliate-hero a");
    const index = window.history.state.idx;
    for (const modifier of ["ctrlKey", "metaKey", "shiftKey", "altKey"]) {
      let preventedByComponent = true;
      // 기능 : 브라우저 새 문서는 열지 않고 컴포넌트의 수정 키 기본 동작 보존 여부만 관찰한다.
      const intercept = (event: MouseEvent) => { preventedByComponent = event.defaultPrevented; event.preventDefault(); };
      document.addEventListener("click", intercept, { once: true });
      await act(async () => link.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, [modifier]: true })));
      expect(preventedByComponent).toBe(false); expect(window.history.state.idx).toBe(index);
    }
    const cancelled = new MouseEvent("click", { bubbles: true, cancelable: true }); cancelled.preventDefault();
    await act(async () => link.dispatchEvent(cancelled)); expect(window.history.state.idx).toBe(index);
    await act(async () => { runtime.reset(); link.click(); }); expect(location.pathname).toBe("/affiliates");
    await click(".affiliate-hero a"); expect(location.pathname).toBe("/outbound/affiliate-application");
    for (const change of [() => runtime.setSession("preview-a"), () => runtime.setWorkspace("studio-a-two"), () => runtime.reset()]) {
      await navigate("/support?keep=scope#channels"); const social = element('.public-footer a[href="/outbound/linkedin"]');
      await act(async () => { change(); social.click(); });
      expect(currentUrl()).toBe("/support?keep=scope#channels");
      await click('.public-footer a[href="/outbound/linkedin"]'); expect(location.pathname).toBe("/outbound/linkedin");
    }
  });

  // 기능 : 위조 주소·키·위치·범위는 모두 고정 기본 주소로만 돌아가며 무관한 이력 상태를 복원하지 않는다.
  it("falls back safely for malformed origin records", async () => {
    await navigate("/careers?private=old#source", { private: "old" }); await click(".careers-copy a");
    const original = router.state.location.state.companyOriginEntry;
    for (const patch of [{ path: "https://outside.invalid" }, { path: "//outside.invalid" }, { path: "/\\outside.invalid" }, { key: "wrong-key" }, { index: -1 }, { index: original.index + 99 }, { scope: "expired" }]) {
      await navigate("/outbound/careers", { companyOriginEntry: { ...original, ...patch } });
      await returnToSource(); expect(currentUrl()).toBe("/careers"); expect(router.state.location.state).toBeNull();
    }
  });

  // 기능 : 여러 중간 이력을 건너뛰는 복귀 명령도 중복 클릭으로 두 번 실행하지 않는다.
  it("issues only one history traversal for rapid return clicks", async () => {
    await navigate("/careers?entry=once"); await click(".careers-copy a"); const state = router.state.location.state;
    await navigate("/legal/privacy"); await navigate("/outbound/careers", state);
    const go = vi.spyOn(window.history, "go");
    await act(async () => { const button = element(".company-outbound button"); button.click(); button.click(); });
    await settle(); expect(go).toHaveBeenCalledTimes(1); expect(currentUrl()).toBe("/careers?entry=once");
  });

  // 기능 : 라우터 확정 직후 이전 화면의 버튼은 새 방문을 되돌리지 않는다.
  it("rejects stale return events after router navigation before React cleanup", async () => {
    await click(".affiliate-hero a"); const button = element(".company-outbound button");
    await act(async () => { void router.navigate("/careers?entry=new"); button.click(); });
    await settle(); expect(currentUrl()).toBe("/careers?entry=new");
  });

  // 기능 : 사용자·작업공간·초기화 변경 직후에는 이전 복귀 버튼이 이력을 소비하지 않는다.
  it("rejects stale return events immediately after runtime changes", async () => {
    for (const change of [() => runtime.setSession("preview-a"), () => runtime.setWorkspace("studio-a-two"), () => runtime.reset()]) {
      await navigate("/careers?entry=scope"); await click(".careers-copy a"); const button = element(".company-outbound button");
      await act(async () => { change(); button.click(); }); await settle();
      expect(location.pathname).toBe("/outbound/careers");
      await returnToSource(); expect(currentUrl()).toBe("/careers");
    }
  });

  // 기능 : 화면에 그려지지 않은 출발 이력 교체와 앞으로 이력 분기도 실제 라우터 상태로 검증한다.
  it("rejects replaced and branched origins even when intermediate renders are skipped", async () => {
    await navigate("/careers?source=original"); await click(".careers-copy a"); const state = router.state.location.state;
    await traverse("back");
    await act(async () => { void router.navigate("/reviews?replacement=batched", { replace: true }); void router.navigate("/outbound/careers", { state }); });
    await returnToSource(); expect(currentUrl()).toBe("/careers");
    await navigate("/affiliates?branch=old"); await click(".affiliate-hero a"); const branchState = router.state.location.state;
    await traverse("back"); await traverse("back");
    await act(async () => { void router.navigate("/legal/privacy"); void router.navigate("/outbound/affiliate-application", { state: branchState }); });
    await returnToSource(); expect(currentUrl()).toBe("/affiliates");
  });

  // 기능 : 가입 중 여러 정책과 쿠키 안내를 읽어도 원래 인계와 다른 화면의 이메일 초안을 보존한다.
  it("preserves signup intent across nested policies and outbound history", async () => {
    await navigate("/"); await input(".public-signup-form input", "unrelated@example.test");
    const source = "/CAREERS/?keep=signup#values", sourceState = { keep: ["original"] };
    await navigate(source, sourceState); await click('.public-auth-links a[href="/signup"]');
    const intent = router.state.location.state;
    await click('.auth-terms a'); await click('.policy-links a[href="/legal/privacy"]');
    await click('.privacy-bottom a'); await returnToSource();
    await traverse("back"); await traverse("back");
    expect(location.pathname).toBe("/signup"); expect(router.state.location.state).toEqual(intent);
    await click('.auth-header a[href="/login"]'); await click('.auth-header a[href="/signup"]');
    await click(".auth-below > .auth-secondary"); expect(currentUrl()).toBe(source); expect(router.state.location.state).toEqual(sourceState);
    await navigate("/"); expect(element<HTMLInputElement>(".public-signup-form input").value).toBe("unrelated@example.test");
  });

  // 기능 : 추천에서 제휴·외부 안내를 왕복한 뒤 같은 호출 요소로 돌아가며 이전 범위 복귀는 거부한다.
  it("preserves referral return and rejects stale referral links after scope changes", async () => {
    await act(async () => runtime.setSession("preview-a"));
    const url = "/app/referral?keep=original#link", sourceState = { keep: "referral" };
    await navigate(url, sourceState); await settle(300); const referralId = element('[data-referral-id]').getAttribute('data-referral-id');
    await click('[data-referral-affiliate]'); const origin = router.state.location.state;
    await click('.affiliate-hero a'); await returnToSource();
    await click('.referral-affiliate-return'); await settle(300);
    expect(currentUrl()).toBe(url); expect(router.state.location.state).toEqual(sourceState);
    expect(document.activeElement).toBe(element('[data-referral-affiliate]'));
    expect(element('[data-referral-id]').getAttribute('data-referral-id')).toBe(referralId);
    await click('[data-referral-affiliate]'); const staleLink = element('.referral-affiliate-return');
    await act(async () => { runtime.setWorkspace("studio-a-two"); staleLink.click(); }); await settle();
    expect(location.pathname).toBe("/affiliates");
    await act(async () => runtime.setWorkspace("studio-a")); await navigate("/affiliates", origin);
    expect(container.querySelector('.referral-affiliate-return')).toBeNull();
  });
  // 기능 : 정적 소개를 실제 폼이나 지급 상태로 바꾸지 않고 관찰된 카드와 서로 다른 사진을 유지한다.
  it("keeps affiliate illustrations and career benefits as static historical content", async () => {
    expect(container.querySelectorAll(".affiliate-benefits article")).toHaveLength(6);
    expect(container.querySelectorAll(".affiliate-steps-grid h3")).toHaveLength(3);
    expect(element(".affiliate-content").textContent).toContain("200% CPA");
    expect(element(".affiliate-content").textContent).toContain("30% CPA");
    expect(element(".affiliate-benefits").textContent).toContain("Business yearly: $200");
    expect(container.querySelector(".affiliate-content input, .affiliate-content form")).toBeNull();
    await navigate("/careers");
    expect(container.querySelectorAll(".careers-benefits article")).toHaveLength(6);
    expect(container.querySelectorAll(".careers-values article")).toHaveLength(3);
    const photos = Array.from(container.querySelectorAll<HTMLImageElement>(".careers-group"));
    expect(photos).toHaveLength(2); expect(photos[0]?.src).not.toBe(photos[1]?.src);
    expect(container.querySelector(".company-history-note")).toBeNull();
  });

  // 기능 : 정책의 보이는 문단·마지막 목록 항목을 보존하고 발췌와 날짜의 의미를 구분한다.
  it("preserves the visible privacy fragment and every request item without inventing the missing policy", async () => {
    await navigate("/legal/privacy");
    const items = Array.from(container.querySelectorAll(".policy-request-items li"), item => item.textContent);
    expect(items).toHaveLength(5); expect(items.at(-1)).toBe("- What processes are using this information");
    expect(element(".policy-copy").textContent).toContain("In particular, Bonsai offers a Google");
    expect(element(".policy-omission").textContent).toContain("Some sections of this document are currently unavailable");
    expect(container.querySelectorAll('.privacy-bottom a[href="/outbound/cookie-policy"]')).toHaveLength(1);
    await click('.policy-links a[href="/legal/terms"]');
    expect(element(".policy-copy").textContent).toContain("Last Updated: June 30, 2020");
    expect(element(".policy-omission").textContent).toContain("Some sections of this document are currently unavailable");
    expect(container.querySelector(".policy-copy form, .policy-copy input")).toBeNull();
    await traverse("back"); expect(location.pathname).toBe("/legal/privacy");
  });

  // 기능 : 제휴·채용·정책 CTA의 모든 등록 목적지가 정확한 출발 URL과 이력 상태로 돌아가게 한다.
  it("returns each company CTA to its exact source entry and supports forward and repeat visits", async () => {
    for (const [path, selector, id] of [
      ["/affiliates", ".affiliate-hero a", "affiliate-application"],
      ["/affiliates", ".affiliate-steps-grid a", "affiliate-application"],
      ["/affiliates", ".affiliate-join a:first-child", "affiliate-application"],
      ["/affiliates", ".affiliate-join a:last-child", "affiliate-contact"],
      ["/careers", ".careers-copy a", "careers"],
      ["/legal/privacy", ".privacy-bottom a", "cookie-policy"],
      ["/legal/privacy", '.policy-links a[href="/outbound/privacy-contact"]', "privacy-contact"],
    ] as const) {
      const origin = path + "?entry=company#reading"; const state = { reading: id };
      await navigate(origin, state); const key = router.state.location.key;
      await click(selector); expect(location.pathname).toBe("/outbound/" + id);
      expect(router.state.location.state.companyOrigin).toBe(origin);
      expect(container.querySelector('.company-outbound a[href^="http"], .company-outbound a[href^="mailto:"]')).toBeNull();
      await returnToSource(); expect(currentUrl()).toBe(origin);
      expect(router.state.location.key).toBe(key); expect(router.state.location.state).toEqual(state);
      await traverse("forward"); expect(location.pathname).toBe("/outbound/" + id);
      await returnToSource(); expect(currentUrl()).toBe(origin);
    }
  });

  // 기능 : 중간에 다른 화면을 방문해도 단순 한 단계 뒤가 아닌 원래 이력으로 복귀한다.
  it("returns past intervening entries and rejects a replaced source entry", async () => {
    const origin = "/careers?source=original#values";
    await navigate(origin); const originalKey = router.state.location.key;
    await click(".careers-copy a"); const outboundState = router.state.location.state;
    await navigate("/legal/privacy"); await navigate("/outbound/careers", outboundState);
    await returnToSource(); expect(currentUrl()).toBe(origin); expect(router.state.location.key).toBe(originalKey);
    await act(async () => router.navigate("/reviews?replacement=yes", { replace: true }));
    await navigate("/outbound/careers", outboundState); await returnToSource();
    expect(currentUrl()).toBe("/careers");
  });

  // 기능 : 소셜 링크 소비 화면의 공개 이메일·검색·문서 위치를 같은 출발 이력에서 보존한다.
  it("preserves footer origins across public consumers and keeps the email draft", async () => {
    await navigate("/?entry=email#trial"); await input(".public-signup-form input", "company-reader@example.test");
    for (const path of ["/?entry=email#trial", "/blog?q=invoice#results", "/templates?search=invoice#catalog", "/support?entry=footer#channels", "/legal/terms?entry=footer#terms"]) {
      for (const id of ["linkedin", "twitter"]) {
        await navigate(path); await click(`.public-footer a[href="/outbound/${id}"]`);
        expect(router.state.location.state.companyOrigin).toBe(path);
        await returnToSource(); expect(currentUrl()).toBe(path);
      }
    }
    await navigate("/"); expect(element<HTMLInputElement>(".public-signup-form input").value).toBe("company-reader@example.test");
  });

  // 기능 : 직접 진입·위조된 이전 상태·재초기화 이력은 확인된 기본 경로로만 복귀한다.
  it("uses safe fallbacks for direct entries, stale state and a fresh provider", async () => {
    await navigate("/outbound/affiliate-application", { companyOrigin: "//outside.invalid", companyOriginKey: "old" });
    await returnToSource(); expect(currentUrl()).toBe("/affiliates");
    await navigate("/outbound/cookie-policy"); await returnToSource(); expect(currentUrl()).toBe("/legal/privacy");
    await navigate("/careers?entry=before-reload#benefits"); await click(".careers-copy a");
    await act(async () => root.unmount()); root = createRoot(container); await act(async () => root.render(<App />));
    expect(location.pathname).toBe("/outbound/careers"); await returnToSource(); expect(currentUrl()).toBe("/careers");
    await navigate("/outbound/not-a-destination"); expect(container.textContent).toContain("does not exist");
    await click('a[href="/"]'); expect(location.pathname).toBe("/");
  });

  // 기능 : 회사 페이지와 외부 안내에서 가입 취소 후에도 원래 URL과 중첩 출발 정보를 보존한다.
  it("preserves company URLs and the outbound return chain through signup cancellation", async () => {
    await navigate("/careers?entry=signup#values"); await click('.public-auth-links a[href="/signup"]');
    await click(".auth-below > .auth-secondary"); expect(currentUrl()).toBe("/careers?entry=signup#values");
    await navigate("/blog?q=company#results"); const key = router.state.location.key;
    await click('.public-footer a[href="/outbound/linkedin"]');
    await click('.public-auth-links a[href="/signup"]'); await click('.auth-terms a[href="/legal/terms"]');
    expect(element(".policy-omission").textContent).toContain("Some sections of this document are currently unavailable");
    await traverse("back"); await click(".auth-below > .auth-secondary");
    expect(location.pathname).toBe("/outbound/linkedin"); await returnToSource();
    expect(currentUrl()).toBe("/blog?q=company#results"); expect(router.state.location.key).toBe(key);
  });

  // 기능 : 연속 복귀는 가상 세션을 보존하고 Reset은 이전 출발 이력을 폐기하는지 확인한다.
  it("preserves the mock session on repeated return and expires the origin on Reset", async () => {
    await navigate("/components");
    await act(async () => {
      const select = element<HTMLSelectElement>(".preview-tools select"); select.value = "preview-a";
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    await navigate("/legal/terms?entry=session#reading"); const key = router.state.location.key;
    await click('.public-footer a[href="/outbound/linkedin"]');
    await act(async () => { const button = element(".company-outbound button"); button.click(); button.click(); });
    await settle(); expect(currentUrl()).toBe("/legal/terms?entry=session#reading");
    expect(router.state.location.key).toBe(key);
    expect(container.querySelector('.public-auth-links a[href="/app"]')).not.toBeNull();
    await navigate("/careers?entry=before-reset#values"); await click(".careers-copy a");
    const state = router.state.location.state;
    await navigate("/components"); await click(".preview-tools button");
    await navigate("/outbound/careers", state); await returnToSource();
    expect(currentUrl()).toBe("/careers");
    expect(container.querySelector('.public-auth-links a[href="/app"]')).toBeNull();
  });

  // 기능 : 공개 푸터 진입과 로그인 이력 왕복이 정책 문서를 다른 역할 화면으로 바꾸지 않게 한다.
  it("keeps footer and login navigation local without changing the session", async () => {
    for (const path of ["/affiliates", "/careers", "/legal/privacy", "/legal/terms"]) {
      await navigate("/?entry=footer"); await click(`.public-footer a[href="${path}"]`);
      expect(location.pathname).toBe(path); expect(document.activeElement).toBe(element("#main-content"));
      await click('.public-auth-links a[href="/login"]'); expect(location.pathname).toBe("/login");
      await traverse("back"); expect(location.pathname).toBe(path);
      expect(container.querySelector('.public-auth-links a[href="/app"]')).toBeNull();
    }
  });
});
