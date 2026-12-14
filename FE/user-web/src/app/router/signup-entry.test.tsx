import { LocaleProvider } from "@/lib/i18n/locale-provider";
import { mockNativePopover } from "@/test/native-popover";
import { act, StrictMode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RouterProvider } from "react-router-dom";
import { AppProviders } from "../providers/app-providers";
import { usePreviewEnvironment, type PreviewRuntime } from "@/features/preview";
import { useMockAuth, type AuthStore } from "@/features/mock-auth";
import { usePublicExperience } from "@/features/public-web";
import { router } from "./router";

let restorePopover: () => void;
let container: HTMLDivElement;
let root: Root;
let runtime: PreviewRuntime;
let auth: AuthStore;
let publicState: ReturnType<typeof usePublicExperience>;
// 기능 : 실제 공급자의 범위·인증 변경을 렌더 정리 전에도 재현한다.
function ScopeProbe() { runtime = usePreviewEnvironment().runtime; auth = useMockAuth().store; publicState = usePublicExperience(); return null; }
// 기능 : 실제 앱 공급자와 라우터에 읽기용 검증 관찰자만 조립한다.
function App() { return <LocaleProvider storage={{ getItem: () => "en", setItem: () => {} }}><AppProviders><ScopeProbe /><RouterProvider router={router} /></AppProviders></LocaleProvider>; }
const password = "SampleOnly123!";
const originalShow = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, "showModal");
const originalClose = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, "close");

// 기능 : 실제 앱과 라우터를 사용하고 jsdom에 없는 화면 측정·네이티브 모달만 보완한다.
beforeEach(async () => {
  restorePopover = mockNativePopover();
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(min-width: 992px)", media: query, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("scrollTo", () => {});
  vi.stubGlobal("IntersectionObserver", class { observe() {} disconnect() {} unobserve() {} });
  // 기능 : jsdom에 없는 네이티브 모달 표시만 대체하며 초점 잠금이나 실제 브라우저 검증으로 해석하지 않는다.
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", { configurable: true, value: function showModal(this: HTMLDialogElement) { this.open = true; } });
  // 기능 : 모달 닫기의 열린 속성만 동기화한다.
  Object.defineProperty(HTMLDialogElement.prototype, "close", { configurable: true, value: function close(this: HTMLDialogElement) { this.open = false; } });
  container = document.createElement("div"); document.body.append(container); root = createRoot(container);
  await router.navigate("/signup", { replace: true });
  await act(async () => root.render(<App />));
});
// 기능 : 진행 중 요청·공급자·이벤트 대체를 정리해 각 검증을 독립시킨다.
afterEach(async () => {
  await act(async () => root?.unmount()); container?.remove(); restorePopover(); vi.restoreAllMocks(); vi.unstubAllGlobals();
  if (originalShow) Object.defineProperty(HTMLDialogElement.prototype, "showModal", originalShow); else Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal");
  if (originalClose) Object.defineProperty(HTMLDialogElement.prototype, "close", originalClose); else Reflect.deleteProperty(HTMLDialogElement.prototype, "close");
});
// 기능 : 화면에 필요한 요소가 없으면 해당 흐름을 즉시 실패시킨다.
function element<T extends HTMLElement = HTMLElement>(selector: string): T {
  const target = container.querySelector<T>(selector);
  if (!target) throw new Error(`Missing element: ${selector}`);
  return target;
}
// 기능 : 제어 입력의 네이티브 값과 input 이벤트를 함께 변경한다.
async function input(selector: string, value: string) {
  await act(async () => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
    if (!setter) throw new Error("Input setter is unavailable");
    const target = element<HTMLInputElement>(selector); setter.call(target, value);
    target.dispatchEvent(new Event("input", { bubbles: true }));
  });
}
// 기능 : 실제 링크·버튼의 이벤트를 통해 이동과 입력 처리를 실행한다.
async function click(selector: string) { await act(async () => element(selector).click()); }
// 기능 : 주소와 이력 상태를 실제 앱 라우터에 전달한다.
async function navigate(path: string, state?: unknown) { await act(async () => router.navigate(path, { state })); }
// 기능 : 실제 브라우저 이력의 POP 이벤트와 렌더링을 기다린다.
async function traverse(direction: "back" | "forward") {
  await act(async () => {
    const popped = new Promise<void>(resolve => window.addEventListener("popstate", () => resolve(), { once: true }));
    window.history[direction](); await popped;
  });
}
// 기능 : 로컬 인증 지연과 완료 이동을 기다린다.
async function settle(ms = 500) { await act(async () => { await new Promise(resolve => setTimeout(resolve, ms)); }); }
// 기능 : 가상 인증 장애 조건만 선택하고 실제 서비스를 호출하지 않는다.
async function scenario(value: string) {
  await act(async () => { const select = element<HTMLSelectElement>(".auth-tools select"); select.value = value; select.dispatchEvent(new Event("change", { bubbles: true })); });
}
// 기능 : 각 시나리오에서 동일한 표본 입력 경로를 사용한다.
async function fill(email = "signup-review@example.test", name = "검토 사용자") {
  await input("#signup-email", email); await input("#signup-name", name); await input(".auth-password input", password);
  if (!element<HTMLInputElement>(".auth-captcha input").checked) await click(".auth-captcha input");
}
// 기능 : 화면을 재조립하여 같은 URL의 새 문서에서 메모리가 초기화되는 경계를 확인한다.
async function newProvider() { await act(async () => root.unmount()); root = createRoot(container); await act(async () => root.render(<App />)); }

// 기능 : 가입 입력·오류·진행·취소와 직접 연결된 공개 인계 및 첫 사업 설정을 검증한다.
describe("G10 signup journeys", () => {
  // 기능 : 객체 기본 속성과 같은 잘못된 인계 ID를 실제 선택으로 표시하거나 로그인에 전달하지 않는다.
  it.each(["__proto__", "constructor", "toString"])("treats inherited property %s as a missing handoff", async id => {
    await navigate("/signup", { publicIntentId: id });
    expect(container.querySelector(".auth-intent")).toBeNull();
    expect(element<HTMLInputElement>("#signup-email").value).toBe("");
    await click('.auth-header a[href="/login"]');
    expect(container.querySelector(".auth-intent")).toBeNull();
    await click('.auth-header a[href="/signup"]');
    await click(".auth-below > .auth-secondary");
    expect(location.pathname).toBe("/");
  });
  // 기능 : 없는 인계 ID가 자바스크립트 기본 속성과 같아도 정상 입력의 가상 가입을 막지 않는다.
  it("allows signup when an invalid handoff ID matches an object property", async () => {
    await navigate("/signup", { publicIntentId: "constructor" });
    await fill("invalid-handoff@example.test");
    await click('.auth-signup button[type="submit"]'); await settle();
    expect(location.pathname).toBe("/onboarding");
    expect(auth.getSnapshot().handoff).toBeNull();
  });
  // 기능 : 인계 생성·복원·선택 취소·Reset 이후에도 잘못된 ID를 거절하고 정상 선택을 보존한다.
  it("keeps missing handoffs isolated through create, restore, clear and reset", async () => {
    let first = ""; let restored = "";
    await act(async () => { publicState.setEmail("/", "preserved@example.test"); });
    await act(async () => { first = publicState.start("landing", "/", true); });
    const selected = structuredClone(publicState.intents[first]);
    if (!selected) throw new Error("Missing selected handoff");
    await act(async () => { restored = publicState.restore(selected); });
    await navigate("/signup", { publicIntentId: "__proto__" });
    await click(".auth-below > .auth-secondary");
    expect(publicState.intents[first]).toEqual(selected);
    expect(publicState.intents[restored]).toEqual(selected);
    expect(publicState.emails["/"]).toBe("preserved@example.test");
    await act(async () => { publicState.clear(first); });
    await navigate("/preview/subscription", { publicIntentId: "constructor" });
    expect(container.querySelector(".public-pending dl")).toBeNull();
    expect(publicState.intents[restored]).toEqual(selected);
    await act(async () => runtime.reset());
    await navigate("/signup", { publicIntentId: "toString" });
    expect(container.querySelector(".auth-intent")).toBeNull();
    await newProvider();
    expect(container.querySelector(".auth-intent")).toBeNull();
  });
  // 기능 : 범위 변경과 새 가입 방문이 한 번에 일어나도 이전 인계를 폼 초기값으로 재사용하지 않는다.
  it.each(["actor", "workspace", "reset"] as const)("does not hydrate a new signup entry with an old handoff during %s changes", async kind => {
    await act(async () => runtime.setSession("preview-a"));
    await navigate("/"); await input(".public-signup-form input", "old-scope@example.test"); await click(".public-signup-form button");
    const oldState = router.state.location.state;
    await act(async () => {
      if (kind === "actor") runtime.setSession("preview-b");
      else if (kind === "workspace") runtime.setWorkspace("studio-a-two");
      else runtime.reset();
      await router.navigate("/signup?entry=new", { state: oldState });
    });
    expect(publicState.intents[oldState.publicIntentId]).toBeUndefined();
    expect(element<HTMLInputElement>("#signup-email").value).toBe("");
    expect(element<HTMLInputElement>("#signup-name").value).toBe("");
    expect(element<HTMLInputElement>(".auth-password input").value).toBe("");
  });
  // 기능 : 같은 공개 출처의 이전 가입 취소가 새 이메일 초안이나 다른 이력의 인계를 지우지 않는다.
  it("cancels only the selected handoff and preserves a newer draft from the same source", async () => {
    await navigate("/?keep=A#start", { from: "A" }); await input(".public-signup-form input", "first@example.test"); await click(".public-signup-form button");
    const first = router.state.location.state;
    await navigate("/?keep=B#start", { from: "B" }); await input(".public-signup-form input", "second@example.test"); await click(".public-signup-form button");
    const second = router.state.location.state;
    await navigate("/signup", first); await click(".auth-below > .auth-secondary");
    expect(location.pathname + location.search + location.hash).toBe("/?keep=A#start");
    expect(router.state.location.state).toEqual({ from: "A" });
    expect(element<HTMLInputElement>(".public-signup-form input").value).toBe("second@example.test");
    expect(publicState.intents[first.publicIntentId]).toBeUndefined();
    expect(publicState.intents[second.publicIntentId]?.email).toBe("second@example.test");
    await navigate("/signup", second); await click(".auth-below > .auth-secondary");
    expect(element<HTMLInputElement>(".public-signup-form input").value).toBe("");
  });
  // 기능 : 가입 인계 뒤 다시 편집한 이메일과 이메일 없는 링크형 가입은 취소 권한을 공유하지 않는다.
  it("preserves an edited draft and a link-unrelated email on explicit cancellation", async () => {
    await navigate("/"); await input(".public-signup-form input", "same@example.test"); await click(".public-signup-form button");
    const first = router.state.location.state;
    await navigate("/"); await input(".public-signup-form input", "edited@example.test"); await input(".public-signup-form input", "same@example.test");
    await navigate("/signup", first); await click(".auth-below > .auth-secondary");
    expect(element<HTMLInputElement>(".public-signup-form input").value).toBe("same@example.test");
    await click('.public-auth-links a[href="/signup"]'); await click(".auth-below > .auth-secondary");
    expect(element<HTMLInputElement>(".public-signup-form input").value).toBe("same@example.test");
  });
  // 기능 : 가입 성공 자체의 범위 변경 뒤에도 선택한 공개 플랜만 같은 가상 계정의 첫 설정에 전달한다.
  it.each(["normal", "verify-email"])("keeps the selected plan across %s signup success", async mode => {
    await navigate("/pricing?billing=monthly&keep=signup#plans", { selectedFrom: "pricing" });
    await click('.pricing-plan:last-child .pricing-bottom-cta');
    const id = router.state.location.state.publicIntentId;
    const selected = structuredClone(publicState.intents[id]);
    await fill("plan-join@example.test", "Joe Doe"); await scenario(mode);
    await click('.auth-signup button[type="submit"]'); await settle();
    if (mode === "verify-email") {
      expect(auth.getSnapshot().emailChallenge?.intent).toEqual(selected);
      await click(".auth-boundary .auth-primary"); await settle();
    }
    expect(location.pathname).toBe("/onboarding");
    expect(auth.getSnapshot().handoff?.intent).toEqual(selected);
    expect(auth.getSnapshot().handoff?.actorId).toBe(runtime.getSnapshot().session?.id);
    expect(publicState.intents).toEqual({});
    expect(element(".setup-form h1").textContent).toBe("Welcome, Joe.");
  });
  // 기능 : 포인터가 이전 입력에 초점을 둔 경우에도 Google 안내 취소는 호출 버튼으로 복귀한다.
  it("returns Google dialog focus to its trigger without stealing an external selection", async () => {
    await act(async () => element("#signup-email").focus()); await click(".auth-social");
    await act(async () => element("dialog").dispatchEvent(new Event("cancel", { cancelable: true })));
    expect(document.activeElement).toBe(element(".auth-social"));
    await click(".auth-social"); const outside = element(".auth-header nav>a");
    await act(async () => { outside.focus(); element(".dialog__close").click(); });
    expect(document.activeElement).toBe(outside); expect(document.body.style.overflow).not.toBe("hidden");
  });
  // 기능 : 개발 환경의 효과 재연결 뒤에도 입력·취소·정상 가입을 실행할 수 있다.
  it("keeps signup usable after StrictMode reconnects effects", async () => {
    await act(async () => root.unmount()); root = createRoot(container);
    await act(async () => root.render(<StrictMode><App /></StrictMode>));
    await fill("strict@example.test"); await click('.auth-signup button[type="submit"]'); await settle();
    expect(location.pathname).toBe("/onboarding");
  });
  // 기능 : 허용된 가입 별칭에서도 로그인 연결과 기존 출발 상태를 보존한다.
  it("renders the signup header for an accepted alias without changing its URL or state", async () => {
    await navigate("/SIGNUP/?keep=audit#origin", { sentinel: "G10" });
    expect(element(".auth-header").textContent).toContain("OneHand CRM");
    expect(element<HTMLAnchorElement>(".auth-header nav>a").pathname).toBe("/login");
    expect(router.state.location.state).toEqual({ sentinel: "G10" });
    expect(location.pathname + location.search + location.hash).toBe("/SIGNUP/?keep=audit#origin");
  });
  // 기능 : 범위 변경은 조합·비밀번호 표시·Google 안내를 폐기하며 새 입력 제출은 허용한다.
  it("clears scope-bound Google, password visibility and IME state before a fresh signup", async () => {
    await fill(); await click('.auth-password button[aria-label="Show password"]');
    await act(async () => element("#signup-name").dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })));
    await click(".auth-social");
    await act(async () => runtime.reset());
    expect(container.querySelector("dialog")).toBeNull();
    expect(element<HTMLInputElement>(".auth-password input").type).toBe("password");
    expect(element<HTMLInputElement>("#signup-email").value).toBe("");
    await fill("fresh-scope@example.test"); await click('.auth-signup button[type="submit"]'); await settle();
    expect(location.pathname).toBe("/onboarding");
  });
  // 기능 : 라우터 이동 직후 아직 남은 취소 버튼은 새 화면과 공개 인계를 바꾸지 않는다.
  it("ignores stale cancel and submit events immediately after router navigation", async () => {
    await fill(); const cancel = element(".auth-below > .auth-secondary"); const form = element(".auth-signup form");
    await act(async () => {
      const moving = router.navigate("/signup?fresh=1#new", { state: { sentinel: "new" } });
      cancel.click(); form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); await moving;
    });
    await settle();
    expect(location.pathname + location.search + location.hash).toBe("/signup?fresh=1#new");
    expect(router.state.location.state).toEqual({ sentinel: "new" });
    expect(runtime.getSnapshot().session).toBeNull();
  });
  // 기능 : 사용자 변경 직후 남은 Google 계속 버튼이 새 범위의 가입을 시작하지 못하게 한다.
  it("ignores old Google continuation before scope-change cleanup", async () => {
    await click(".auth-social"); const proceed = element("dialog .dialog__content > button");
    await act(async () => { runtime.setSession("preview-b"); proceed.click(); });
    await settle();
    expect(runtime.getSnapshot().session?.id).toBe("preview-b");
    expect(location.pathname).toBe("/signup");
    expect(container.querySelector("dialog")).toBeNull();
  });
  // 기능 : 실패로 진행 화면이 사라져도 사용자가 옮긴 외부 제어의 초점은 유지한다.
  it("does not steal external focus when the progress overlay ends", async () => {
    await fill(); await scenario("fail-once"); await click('.auth-signup button[type="submit"]');
    const outside = element<HTMLAnchorElement>(".auth-header nav>a");
    await act(async () => outside.focus()); await settle();
    expect(element(".auth-error-box").textContent).toContain("failed");
    expect(document.activeElement).toBe(outside);
  });
  // 기능 : 취소한 일회 실패 가입은 실패 표본을 소비하지 않아 다음 제출에서 그대로 관찰된다.
  it("does not consume the one-shot failure when an attempt is cancelled", async () => {
    await fill(); await scenario("fail-once"); await click('.auth-signup button[type="submit"]');
    await click(".auth-progress button"); await settle();
    await click('.auth-signup button[type="submit"]'); await settle();
    expect(element(".auth-error-box").textContent).toContain("failed");
    expect(runtime.getSnapshot().session).toBeNull();
  });
  // 기능 : 인증 시나리오를 바꾸면 이전 Google 안내와 조작을 폐기하고 새 시나리오에서 다시 실행한다.
  it("rejects old Google events immediately after changing the authentication scenario", async () => {
    await click(".auth-social"); const proceed = element("dialog .dialog__content > button");
    await act(async () => { auth.setScenario("slow"); proceed.click(); });
    expect(container.querySelector("dialog")).toBeNull();
    expect(container.querySelector(".auth-progress")).toBeNull();
    await scenario("normal"); await click(".auth-social"); await click("dialog .dialog__content > button"); await settle();
    expect(location.pathname).toBe("/signup"); expect(runtime.getSnapshot().session).toBeNull();
  });
  // 기능 : 가입 제출 직후 주소가 바뀌면 계정을 저장하거나 실패 표본을 소비하지 않는다.
  it("aborts a submitted signup when navigation wins before React cleanup", async () => {
    await fill(); await scenario("fail-once");
    await act(async () => {
      element(".auth-signup form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      await router.navigate("/signup?next=1");
    });
    await settle(); expect(runtime.getSnapshot().session).toBeNull();
    await fill(); await click('.auth-signup button[type="submit"]'); await settle();
    expect(element(".auth-error-box").textContent).toContain("failed");
    await click('.auth-signup button[type="submit"]'); await settle(); expect(location.pathname).toBe("/onboarding");
  });
  // 기능 : 이메일 확인 화면의 오래된 버튼은 새 이력으로 이동한 후 계정을 활성화하지 않는다.
  it("rejects an old verification event before its route cleanup", async () => {
    await fill(); await scenario("verify-email"); await click('.auth-signup button[type="submit"]'); await settle();
    const confirm = element(".auth-boundary .auth-primary");
    const accountId = auth.getSnapshot().emailChallenge!.actorId;
    await act(async () => {
      const moving = router.navigate("/verify-email?new=1"); confirm.click(); await moving;
    });
    await settle();
    expect(location.pathname + location.search).toBe("/verify-email?new=1");
    expect(auth.getAccount(accountId)?.verified).toBe(false);
    expect(runtime.getSnapshot().session).toBeNull();
    await click(".auth-boundary .auth-primary"); await settle(); expect(location.pathname).toBe("/onboarding");
  });
  // 기능 : 범위 변경 직후 남은 폼·취소 이벤트는 새 사용자·작업공간·Reset 상태를 건드리지 않는다.
  it.each(["actor", "workspace", "reset"] as const)("rejects old form events immediately after %s changes", async kind => {
    await act(async () => runtime.setSession("preview-a")); await fill();
    const form = element(".auth-signup form"); const cancel = element(".auth-below > .auth-secondary");
    await act(async () => {
      if (kind === "actor") runtime.setSession("preview-b");
      else if (kind === "workspace") runtime.setWorkspace(runtime.getSnapshot().session!.workspaces[1]!.id);
      else runtime.reset();
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); cancel.click();
    });
    const expected = runtime.getSnapshot(); await settle();
    expect(runtime.getSnapshot()).toBe(expected); expect(location.pathname).toBe("/signup");
    expect(container.querySelector(".auth-progress")).toBeNull();
    expect(element<HTMLInputElement>(".auth-password input").value).toBe("");
  });
  // 기능 : 조합 종료 직후 keyCode229의 Enter는 제출하지 않고 다음 일반 제출은 허용한다.
  it("blocks IME completion Enter while allowing the next explicit submission", async () => {
    await fill("completion@example.test");
    await act(async () => {
      const name = element("#signup-name");
      name.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
      name.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
      const event = new KeyboardEvent("keydown", { key: "Enter", keyCode: 229, bubbles: true, cancelable: true });
      name.dispatchEvent(event); expect(event.defaultPrevented).toBe(true);
    });
    expect(container.querySelector(".auth-progress")).toBeNull();
    await click('.auth-signup button[type="submit"]'); await settle(); expect(location.pathname).toBe("/onboarding");
  });
  // 기능 : 검증 오류와 비밀번호의 약함·길이·수정 상태를 분리하고 해결한 CAPTCHA 오류를 지운다.
  it("clears corrected errors and keeps password strength distinct from the length tooltip", async () => {
    await click('.auth-signup button[type="submit"]');
    expect(document.activeElement).toBe(element("#signup-email"));
    expect(element(".auth-captcha input").getAttribute("aria-invalid")).toBe("true");
    await click(".auth-captcha input");
    expect(element(".auth-captcha input").getAttribute("aria-invalid")).toBe("false");
    expect(container.querySelector(".auth-captcha-wrap .auth-error")).toBeNull();
    await input("#signup-email", "review@example.test"); await input("#signup-name", "한국어 이름");
    await input(".auth-password input", "short");
    expect(element(".auth-label-row").textContent).toContain("Too Weak");
    await act(async () => { element(".auth-password input").focus(); element("#signup-name").focus(); });
    expect(element(".auth-password-tooltip").textContent).toBe("The password must be no less than 10 characters long.");
    expect(element(".auth-label-row").textContent).not.toContain("Too Weak");
    await input(".auth-password input", password);
    expect(container.querySelector(".auth-password-tooltip")).toBeNull();
    expect(element(".auth-label-row").textContent).not.toContain("Strong");
    await act(async () => { element(".auth-password input").focus(); element("#signup-name").focus(); });
    expect(element(".auth-label-row").textContent).toContain("Strong");
    await click('.auth-password button[aria-label="Show password"]');
    expect(element<HTMLInputElement>(".auth-password input").type).toBe("text");
    await click('.auth-password button[aria-label="Hide password"]');
    expect(element<HTMLInputElement>(".auth-password input").type).toBe("password");
    expect(element<HTMLInputElement>("#signup-name").value).toBe("한국어 이름");
  });

  // 기능 : 처리 중 가려진 링크와 중복 제출을 막고 취소 뒤 같은 입력으로 다시 가입한다.
  it("locks the covered form, focuses cancellation and discards the late cancelled response", async () => {
    await fill("signup-review@example.test", "Joe Doe"); await scenario("slow");
    // 이유 : 제출 버튼에 초점이 없거나 inert 적용으로 사라져도 취소 뒤 복원 대상을 보장한다.
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    await click('.auth-signup button[type="submit"]');
    expect(element(".auth-signup form").getAttribute("aria-busy")).toBe("true");
    expect(element<HTMLFieldSetElement>(".auth-signup fieldset").disabled).toBe(true);
    expect(element<HTMLAnchorElement>(".auth-terms a").tabIndex).toBe(-1);
    expect(document.activeElement).toBe(element(".auth-progress button"));
    await click(".auth-terms a"); expect(location.pathname).toBe("/signup");
    await act(async () => { element(".auth-signup form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); });
    await click(".auth-progress button"); await settle(1650);
    expect(document.activeElement).toBe(element('.auth-signup button[type="submit"]'));
    expect(location.pathname).toBe("/signup"); expect(container.querySelector(".auth-progress")).toBeNull();
    expect(element<HTMLInputElement>(".auth-password input").value).toBe(password);
    expect(element<HTMLInputElement>(".auth-captcha input").checked).toBe(true);
    await scenario("normal"); await click('.auth-signup button[type="submit"]'); await settle();
    expect(location.pathname).toBe("/onboarding");
    expect(element(".setup-form h1").textContent).toBe("Welcome, Joe.");
    expect(container.querySelectorAll('.setup-header li[aria-current="step"]')).toHaveLength(1);
    expect(element<HTMLButtonElement>(".setup-next").disabled).toBe(true);
    expect(container.querySelector("#business-name")).toBeNull();
    await navigate("/app/clients?source=signup#list");
    expect(location.pathname).toBe("/onboarding");
    expect(new URLSearchParams(location.search).get("returnTo")).toBe("/app/clients?source=signup#list");
  });

  // 기능 : 실패 한 번 이후 초안과 체크를 보존하고 정상 가입으로만 첫 설정 화면에 진입한다.
  it("preserves all input after failure and retries without forcing email verification", async () => {
    await fill(); await scenario("fail-once"); await click('.auth-signup button[type="submit"]'); await settle();
    expect(element(".auth-error-box").textContent).toContain("failed");
    expect(element<HTMLInputElement>("#signup-email").value).toBe("signup-review@example.test");
    expect(element<HTMLInputElement>("#signup-name").value).toBe("검토 사용자");
    expect(element<HTMLInputElement>(".auth-password input").value).toBe(password);
    expect(element<HTMLInputElement>(".auth-captcha input").checked).toBe(true);
    await click('.auth-signup button[type="submit"]'); await settle(); expect(location.pathname).toBe("/onboarding");
    expect(location.href + JSON.stringify(history.state) + JSON.stringify({ ...localStorage, ...sessionStorage })).not.toContain(password);
  });

  // 기능 : 약관·로그인 이력 왕복에서는 유입 이메일만 복원하고 명시적 취소는 출발 초안을 지운다.
  it("preserves the landing handoff through terms and login while clearing private form drafts", async () => {
    await navigate("/?entry=signup#trial"); await input(".public-signup-form input", "landing@example.test");
    await click(".public-signup-form button"); expect(element<HTMLInputElement>("#signup-email").value).toBe("landing@example.test");
    const intentId = router.state.location.state.publicIntentId;
    await input("#signup-name", "Private Name"); await input(".auth-password input", password); await click(".auth-captcha input");
    await click(".auth-terms a"); expect(location.pathname).toBe("/legal/terms");
    expect(element(".policy-omission").textContent).toContain("Some sections of this document are currently unavailable");
    await traverse("back");
    expect(element<HTMLInputElement>("#signup-email").value).toBe("landing@example.test");
    expect(element<HTMLInputElement>("#signup-name").value).toBe("");
    expect(element<HTMLInputElement>(".auth-password input").value).toBe("");
    expect(element<HTMLInputElement>(".auth-captcha input").checked).toBe(false);
    await click('.auth-header a[href="/login"]'); expect(router.state.location.state.publicIntentId).toBe(intentId);
    await traverse("back"); await traverse("forward"); expect(location.pathname).toBe("/login");
    await traverse("back"); await click(".auth-below > .auth-secondary");
    expect(location.pathname + location.search + location.hash).toBe("/?entry=signup#trial");
    expect(element<HTMLInputElement>(".public-signup-form input").value).toBe("");
  });

  // 기능 : 조합 중 Enter와 합성 submit은 무시하고 조합 종료 뒤에만 가입을 처리한다.
  it("does not submit during synthetic IME composition", async () => {
    await fill("ime@example.test", "긴한국어이름".repeat(10));
    await act(async () => {
      const name = element("#signup-name"); name.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
      const enter = new KeyboardEvent("keydown", { key: "Enter", isComposing: true, bubbles: true, cancelable: true });
      name.dispatchEvent(enter); expect(enter.defaultPrevented).toBe(true);
      element(".auth-signup form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    });
    expect(container.querySelector(".auth-progress")).toBeNull();
    await act(async () => { element("#signup-name").dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })); });
    await click('.auth-signup button[type="submit"]'); await settle(); expect(location.pathname).toBe("/onboarding");
  });

  // 기능 : 이탈·새 공급자·Reset 뒤에는 이전 가입 응답이나 민감한 초안을 복구하지 않는다.
  it("invalidates slow submissions on exit and resets memory at a new document boundary", async () => {
    await fill(); await scenario("slow"); await click('.auth-signup button[type="submit"]');
    await navigate("/login"); await settle(1650); expect(location.pathname).toBe("/login");
    await navigate("/signup"); await fill(); await newProvider();
    expect(element<HTMLInputElement>("#signup-email").value).toBe("");
    expect(element<HTMLInputElement>(".auth-password input").value).toBe("");
    await fill(); await scenario("slow"); await click('.auth-signup button[type="submit"]');
    await navigate("/components"); await click(".preview-tools button"); await settle(1650);
    await navigate("/signup"); await fill(); await click('.auth-signup button[type="submit"]'); await settle();
    expect(location.pathname).toBe("/onboarding");
  });

  // 기능 : 가상 Google 창은 취소 때 초안을 유지하고 명시적 샘플 선택 후에만 계정을 만든다.
  it("keeps unavailable Google signup separate from email signup and preserves input when dismissed", async () => {
    await fill(); await click(".auth-social"); expect(element("dialog").textContent).toContain("currently unavailable");
    await click('.dialog__close'); expect(element<HTMLInputElement>(".auth-password input").value).toBe(password);
    await click(".auth-social"); await click("dialog .dialog__content > button"); await settle();
    expect(location.pathname).toBe("/signup"); expect(runtime.getSnapshot().session).toBeNull(); await click('.auth-signup button[type="submit"]'); await settle(); expect(location.pathname).toBe("/onboarding");
  });

  // 기능 : 명시적으로 고른 이메일 목 분기의 만료·취소·재가입·확인을 같은 입력으로 검증한다.
  it("expires and cancels the optional email challenge before a fresh successful verification", async () => {
    await fill(); await scenario("verify-email"); await click('.auth-signup button[type="submit"]'); await settle();
    expect(location.pathname).toBe("/verify-email"); expect(container.textContent).toContain("Verify your email");
    await act(async () => auth.expireEmailChallenge()); expect(element<HTMLButtonElement>(".auth-boundary .auth-primary").disabled).toBe(true);
    await click('.auth-boundary > a[href="/signup"]');
    await fill(); await click('.auth-signup button[type="submit"]'); await settle();
    expect(location.pathname).toBe("/verify-email");
    await click(".auth-boundary .auth-primary"); await settle(); expect(location.pathname).toBe("/onboarding");
  });

  // 기능 : 이메일 확인이 실패한 뒤 취소 링크가 소유한 초점만 재시도로 되돌린다.
  it.each([false, true])("preserves the right verification focus after a failure with outside focus %s", async outside => {
    await fill(); await scenario("verify-email"); await click('.auth-signup button[type="submit"]'); await settle();
    await scenario("fail-once");
    const confirm = element(".auth-boundary .auth-primary");
    const returnLink = element('.auth-boundary a[href="/signup"]');
    const language = element(".entry-header select");
    await act(async () => { confirm.focus(); confirm.click(); });
    expect(document.activeElement).toBe(returnLink);
    if (outside) await act(async () => language.focus());
    await settle();
    expect(element(".auth-boundary [role=alert]").textContent).toContain("Unable to verify your email");
    expect(document.activeElement).toBe(outside ? language : confirm);
    await click(".auth-boundary .auth-primary"); await settle(); expect(location.pathname).toBe("/onboarding");
  });

  // 기능 : 같은 탭에서 세션을 끝내도 가상 계정은 남아 중복 이메일을 거절한다.
  it("rejects a duplicate account after ending the local session without losing corrections", async () => {
    await fill(); await click('.auth-signup button[type="submit"]'); await settle();
    await act(async () => { auth.expireSession(); void router.navigate("/signup"); }); expect(location.pathname).toBe("/signup");
    await fill(); await click('.auth-signup button[type="submit"]'); await settle();
    expect(element(".auth-error-box").textContent).toContain("already exists");
    expect(element<HTMLInputElement>(".auth-password input").value).toBe(password);
    await input("#signup-email", "other-signup@example.test"); expect(container.querySelector(".auth-error-box")).toBeNull();
    await click('.auth-signup button[type="submit"]'); await settle(); expect(location.pathname).toBe("/onboarding");
  });
});

// 기능 : 가입 오류와 작성 중인 비밀 초안은 언어 변경으로 초기화하거나 다시 제출하지 않는다.
it("TG01 keeps signup fields, errors and request count across three languages", async () => {
  await fill(); await input("#signup-email", "invalid"); await click('.auth-signup button[type="submit"]');
  const original = element<HTMLInputElement>("#signup-name"); const register = vi.spyOn(auth, "register");
  for (const [locale, message] of [["ko", "이메일 주소"], ["ja", "メールアドレス"], ["en", "email address"]]) {
    await act(async () => { const select = element<HTMLSelectElement>(".entry-header select"); select.value = locale!; select.dispatchEvent(new Event("change", { bubbles: true })); });
    expect(element("#signup-name")).toBe(original); expect(original.value).toBe("검토 사용자");
    expect(element<HTMLInputElement>(".auth-password input").value).toBe(password); expect(element<HTMLInputElement>(".auth-captcha input").checked).toBe(true);
    expect(element("#signup-email-error").textContent).toContain(message); expect(register).not.toHaveBeenCalled();
  }
});
