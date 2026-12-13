import { LocaleProvider } from "@/lib/i18n/locale-provider";
import { mockNativePopover } from "@/test/native-popover";
import { act, StrictMode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RouterProvider } from "react-router-dom";
import { AppProviders } from "../providers/app-providers";
import { usePreviewEnvironment, type PreviewRuntime } from "@/features/preview";
import { useMockAuth, type AuthStore } from "@/features/mock-auth";
import { router } from "./router";

let restorePopover: () => void;
let container: HTMLDivElement;
let root: Root;
let runtime: PreviewRuntime;
let auth: AuthStore;
// 기능 : 실제 공급자의 도전·범위를 렌더 정리 전에도 관찰하여 오래된 이벤트를 재현한다.
function ScopeProbe() { runtime = usePreviewEnvironment().runtime; auth = useMockAuth().store; return null; }
// 기능 : 실제 앱과 같은 공급자·라우터에 읽기 전용 검증 관찰자만 조립한다.
function App() { return <LocaleProvider storage={{ getItem: () => "en", setItem: () => {} }}><AppProviders><ScopeProbe /><RouterProvider router={router} /></AppProviders></LocaleProvider>; }
const oldPassword = "PreviewOnly123!";
const newPassword = "Replacement123!";
const destination = "/app/clients?from=reset#list";
const query = "?returnTo=" + encodeURIComponent(destination);

// 기능 : 실제 앱 공급자와 라우터를 독립적으로 조립하고 jsdom에 없는 화면 API만 보완한다.
beforeEach(async () => {
  restorePopover = mockNativePopover();
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(min-width: 992px)", media: query, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("scrollTo", () => {});
  vi.stubGlobal("IntersectionObserver", class { observe() {} disconnect() {} unobserve() {} });
  container = document.createElement("div"); document.body.append(container); root = createRoot(container);
  await router.navigate("/login" + query, { replace: true });
  await act(async () => root.render(<App />));
});
// 기능 : 폼·메모리 저장소·진행 요청을 정리해 다음 시나리오에 상태를 넘기지 않는다.
afterEach(async () => { await act(async () => root.unmount()); container.remove(); restorePopover(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
// 기능 : 필요한 화면 요소의 존재를 검증하고 접근할 수 있는 DOM을 반환한다.
function element<T extends HTMLElement = HTMLElement>(selector: string): T {
  const target = container.querySelector<T>(selector);
  if (!target) throw new Error(`Missing element: ${selector}`);
  return target;
}
// 기능 : 네이티브 입력 이벤트로 제어 폼의 초안을 변경한다.
async function input(selector: string, value: string) {
  await act(async () => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
    if (!setter) throw new Error("Input setter unavailable");
    const target = element<HTMLInputElement>(selector); setter.call(target, value); target.dispatchEvent(new Event("input", { bubbles: true }));
  });
}
// 기능 : 실제 링크나 버튼을 눌러 앱의 사용자 이벤트와 라우팅을 실행한다.
async function click(selector: string) { await act(async () => element(selector).click()); }
// 기능 : 실제 앱 라우터에 직접 경로와 비밀 없는 이력 상태를 전달한다.
async function navigate(path: string, state?: unknown) { await act(async () => router.navigate(path, { state })); }
// 기능 : 취소 가능한 목 지연의 완료까지 React 상태 갱신을 기다린다.
async function settle(ms = 500) { await act(async () => { await new Promise(resolve => setTimeout(resolve, ms)); }); }
// 기능 : 인증 목 도구에서 지연·실패 조건을 명시적으로 선택한다.
async function scenario(value: string) { await act(async () => { const select = element<HTMLSelectElement>(".auth-tools select"); select.value = value; select.dispatchEvent(new Event("change", { bubbles: true })); }); }
// 기능 : 정상 복구 요청에서 안내와 유효한 로컬 링크를 구분해 새 비밀번호 화면에 진입한다.
async function openReset(email = "alex@example.test") {
  await navigate("/password/reset" + query); await input("#reset-email", email); await click(".auth-captcha input");
  await click('.auth-reset button[type="submit"]'); await settle(); await click('a[href^="/password/new"]');
}
// 기능 : 같은 가상 계정을 로그인 폼으로 인증하고 실제 앱 이동을 기다린다.
async function login(password: string, email = "alex@example.test") {
  await input("#login-email", email); await input("#login-password", password);
  if (!element<HTMLInputElement>(".auth-captcha input").checked) await click(".auth-captcha input");
  await click('.auth-login button[type="submit"]'); await settle();
}
// 기능 : jsdom의 이력 POP을 실제 라우터에 전달하며 브라우저 엔진 검증과 구분한다.
async function traverse(direction: "back" | "forward") {
  await act(async () => { const popped = new Promise<void>(resolve => window.addEventListener("popstate", () => resolve(), { once: true })); window.history[direction](); await popped; });
}

describe("G12 password reset journeys", () => {
  // 기능 : 요청 안내가 폼을 대체하면 제거된 제어의 초점만 안내로 옮기고 외부 초점은 보존한다.
  it.each([false, true])("G12 followup restores receipt focus with outside focus %s", async outside => {
    await navigate("/password/reset" + query); await input("#reset-email", "unknown@example.test"); await click(".auth-captcha input");
    await click('.auth-reset button[type="submit"]');
    const external = element(".auth-reset-verification");
    if (outside) await act(async () => external.focus());
    await settle();
    expect(document.activeElement).toBe(outside ? external : element(".auth-reset-message"));
    expect(container.querySelector('a[href^="/password/new"]')).toBeNull();
  });
  // 기능 : 재요청 준비 버튼이 사라지면 이메일로 초점을 복구하며 이미 선택한 외부 제어는 유지한다.
  it.each([false, true])("G12 followup restores another-request focus with outside focus %s", async outside => {
    await openReset(); await navigate("/password/reset" + query);
    const restart = element("#reset-another-request"); const external = element(".auth-reset-verification");
    await act(async () => { (outside ? external : restart).focus(); restart.click(); });
    expect(document.activeElement).toBe(outside ? external : element("#reset-email"));
    expect(element<HTMLInputElement>("#reset-email").value).toBe("alex@example.test");
    expect(auth.getSnapshot().resetChallenge).toBeNull();
  });
  // 기능 : 복원 예약 뒤라도 사용자가 초점을 옮기거나 새 방문으로 이동하면 이전 초점 의도를 폐기한다.
  it.each(["external", "entry", "scope"])("G12 followup discards planned focus after %s changes", async mode => {
    await openReset(); await navigate("/password/reset" + query);
    const restart = element("#reset-another-request"); const external = element(".auth-reset-verification");
    await act(async () => {
      restart.focus(); restart.click();
      if (mode === "external") external.focus();
      else if (mode === "entry") await router.navigate("/password/reset?new=visit");
      else runtime.reset();
    });
    if (mode === "external") expect(document.activeElement).toBe(external);
    else expect(document.activeElement).not.toBe(element("#reset-email"));
    expect(auth.getSnapshot().resetChallenge).toBeNull();
  });
  // 기능 : 렌더 전 조합 시작·입력·종료와 완료 Enter를 구분하고 새 방문에서 조합 잠금을 해제한다.
  it("G12 revision guards request composition and retries after a fresh entry", async () => {
    await navigate("/password/reset" + query); await input("#reset-email", "alex@example.test"); await click(".auth-captcha input");
    const request = vi.spyOn(auth, "requestReset"); const email = element("#reset-email");
    await act(async () => {
      email.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
      element(".auth-reset form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      email.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
      const enter = new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key: "Enter", keyCode: 229 }); email.dispatchEvent(enter); expect(enter.defaultPrevented).toBe(true);
      email.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
    });
    expect(request).not.toHaveBeenCalled(); await navigate("/password/reset?fresh=1");
    await click('.auth-reset button[type="submit"]'); await settle(); expect(request).toHaveBeenCalledTimes(1);
  });
  // 기능 : 제출 직후 비활성 렌더 전 편집도 이전 snapshot 요청을 취소하고 새 입력을 보존한다.
  it("G12 revision cancels a request edited before the pending render", async () => {
    await navigate("/password/reset"); await input("#reset-email", "alex@example.test"); await click(".auth-captcha input");
    const request = vi.spyOn(auth, "requestReset"); const field = element<HTMLInputElement>("#reset-email");
    await act(async () => {
      element('.auth-reset button[type="submit"]').click();
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(field, "blair@example.test"); field.dispatchEvent(new Event("input", { bubbles: true }));
    });
    const first = request.mock.calls[0]; if (!first) throw new Error("Missing request attempt");
    expect(first[3].aborted).toBe(true); expect(field.value).toBe("blair@example.test");
    await click('.auth-reset button[type="submit"]'); await settle(); expect(auth.getSnapshot().resetChallenge?.actorId).toBe("preview-b");
  });
  // 기능 : 다른 계정의 새 도전은 기존 비밀 초안을 폐기하고 잘못된 ID는 입력 화면을 열지 않는다.
  it("G12 revision rejects malformed link IDs and clears the draft on account replacement", async () => {
    await openReset(); await input("#new-password", newPassword);
    let id = ""; await act(async () => { id = (await auth.requestReset("blair@example.test", true, runtime.getSnapshot().revision, new AbortController().signal)).id; });
    await navigate("/password/new", { resetChallengeId: id }); expect(element<HTMLInputElement>("#new-password").value).toBe("");
    for (const invalid of ["constructor", "__proto__", "toString", 1, { nested: id }]) {
      await navigate("/password/new", { resetChallengeId: invalid }); expect(container.querySelector("#new-password")).toBeNull();
    }
  });
  // 기능 : 저장 직후 공급자가 제거되면 이전 완료 Promise가 새 문서를 로그인으로 이동시키지 않는다.
  it("G12 revision ignores completion after its provider is removed", async () => {
    await openReset(); await input("#new-password", newPassword); const state = router.state.location.state;
    const release = auth.subscribe(() => { if (auth.getSnapshot().resetChallenge?.status === "used") { release(); root.unmount(); } });
    await click('.auth-reset button[type="submit"]'); await settle();
    expect(location.pathname).toBe("/password/new"); root = createRoot(container); await act(async () => root.render(<App />));
    await navigate("/password/new", state); expect(container.querySelector("#new-password")).toBeNull(); expect(runtime.getSnapshot().session).toBeNull();
  });
  // 기능 : 범위 변경 직후 이전 폼과 대기 처리가 새 사용자에게 요청이나 저장을 남기지 않는다.
  it.each(["actor", "workspace", "reset", "scenario"])("G12 revision rejects reset events immediately after %s changes", async mode => {
    if (mode === "workspace") await act(async () => runtime.setSession("preview-a"));
    await navigate("/password/reset" + query); await input("#reset-email", "alex@example.test"); await click(".auth-captcha input");
    const form = element(".auth-reset form"); const request = vi.spyOn(auth, "requestReset");
    await act(async () => {
      if (mode === "actor") runtime.setSession("preview-b");
      else if (mode === "workspace") runtime.setWorkspace("studio-a");
      else if (mode === "reset") runtime.reset();
      else auth.setScenario("slow");
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    });
    expect(request).not.toHaveBeenCalled(); expect(auth.getSnapshot().resetChallenge).toBeNull();
    if (mode !== "scenario") expect(element<HTMLInputElement>("#reset-email").value).toBe("");
  });
  // 기능 : 진행 저장은 실제 범위 알림에서 바로 중단되고 이전 취소·제출은 새 범위를 건드리지 않는다.
  it.each(["actor", "workspace", "reset", "scenario"])("G12 revision aborts saving immediately after %s changes", async mode => {
    if (mode === "workspace") await act(async () => runtime.setSession("preview-a"));
    await openReset(); await input("#new-password", newPassword); await scenario("slow");
    const save = vi.spyOn(auth, "resetPassword"); await click('.auth-reset button[type="submit"]');
    const form = element(".auth-reset form"); const cancel = element(".auth-reset-cancel");
    const attempt = save.mock.calls[0]; if (!attempt) throw new Error("Missing save attempt");
    await act(async () => {
      if (mode === "actor") runtime.setSession("preview-b");
      else if (mode === "workspace") runtime.setWorkspace("studio-a");
      else if (mode === "reset") runtime.reset();
      else auth.setScenario("normal");
      expect(attempt[3].aborted).toBe(true); cancel.click(); form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    });
    expect(save).toHaveBeenCalledTimes(1); expect(location.pathname).toBe("/password/new");
    expect(auth.getSnapshot().resetChallenge?.status).not.toBe("used");
  });
  // 기능 : 이전 요청 안내의 링크와 재요청 제어가 새 도전의 이력이나 상태를 폐기하지 않는다.
  it("G12 revision rejects obsolete Open and Prepare controls after a replacement", async () => {
    await openReset(); await navigate("/password/reset" + query);
    const open = element('a[href^="/password/new"]'); const restart = element("#reset-another-request"); const cancel = vi.spyOn(auth, "cancelReset");
    await act(async () => { const replacing = auth.requestReset("blair@example.test", true, runtime.getSnapshot().revision, new AbortController().signal); open.click(); restart.click(); await replacing; });
    expect(cancel).not.toHaveBeenCalled(); expect(location.pathname).toBe("/password/reset"); expect(auth.getSnapshot().resetChallenge?.actorId).toBe("preview-b");
  });
  // 기능 : 이동 렌더 전 즉시 뒤로가기도 이전 요청을 취소하되 다시 제출할 수 있게 한다.
  it("G12 revision restarts after an interrupted navigation without reviving the old request", async () => {
    await navigate("/password/reset" + query); await input("#reset-email", "alex@example.test"); await click(".auth-captcha input"); await scenario("slow");
    const request = vi.spyOn(auth, "requestReset"); await click('.auth-reset button[type="submit"]'); const first = request.mock.calls[0]; if (!first) throw new Error("Missing request attempt");
    await act(async () => { await router.navigate("/password/reset?next=1"); }); await traverse("back");
    expect(first[3].aborted).toBe(true); expect(element<HTMLInputElement>("#reset-email").value).toBe("alex@example.test");
    await scenario("normal"); await click('.auth-reset button[type="submit"]'); await settle(); expect(request).toHaveBeenCalledTimes(2); expect(container.querySelector('a[href^="/password/new"]')).not.toBeNull();
  });
  // 기능 : 저장은 완료됐어도 사용자가 이미 다른 이력으로 이동했다면 늦은 로그인 이동을 차단한다.
  it("G12 revision does not redirect a different entry after a committed save", async () => {
    await openReset(); await input("#new-password", newPassword);
    const release = auth.subscribe(() => { if (auth.getSnapshot().resetChallenge?.status === "used") void router.navigate("/password/new?after=commit", { state: router.state.location.state }); });
    await click('.auth-reset button[type="submit"]'); await settle(); release();
    expect(location.pathname + location.search).toBe("/password/new?after=commit"); expect(auth.getSnapshot().resetChallenge?.status).toBe("used");
    await navigate("/login"); await login(newPassword); expect(runtime.getSnapshot().session?.id).toBe("preview-a");
  });
  // 기능 : StrictMode 재연결에서도 현재 링크만 저장하고 빈 로그인 성공 안내는 한 번 표시한다.
  it("G12 revision preserves the normal reset success through StrictMode", async () => {
    await act(async () => root.unmount()); root = createRoot(container); await act(async () => root.render(<StrictMode><App /></StrictMode>));
    await openReset(); await input("#new-password", newPassword); await click('.auth-reset button[type="submit"]'); await settle();
    expect(location.pathname).toBe("/login"); expect(element<HTMLInputElement>("#login-email").value).toBe(""); expect(runtime.getSnapshot().session).toBeNull();
    expect(container.textContent).toContain("Your new password has been set successfully.");
    await navigate("/login?new=visit"); expect(container.textContent).not.toContain("Your new password has been set successfully.");
  });
  // 기능 : 제거되는 만료 버튼의 초점만 링크 상태 안내로 복원하고 외부 초점은 보존한다.
  it.each([false, true])("G12 revision handles removed expiry focus with external focus %s", async outside => {
    await openReset(); const expire = element("#new-password"); const external = element(".auth-reset-verification");
    await act(async () => { (outside ? external : expire).focus(); auth.expireReset(); });
    expect(document.activeElement).toBe(outside ? external : element("[data-reset-unavailable]"));
  });
  // 기능 : 라우터가 허용한 별칭에서도 복구 헤더·제목·동일 도전과 별도 인증 안내를 유지한다.
  it("G12 revision preserves reset aliases and their current challenge", async () => {
    await openReset(); const state = router.state.location.state; const id = auth.getSnapshot().resetChallenge?.id;
    await navigate("/PASSWORD/NEW/" + query, state);
    expect(auth.getSnapshot().resetChallenge?.id).toBe(id);
    expect(container.querySelector(".onehand-entry")).not.toBeNull();
    expect(document.title).toContain("Reset password");
    await navigate("/PASSWORD/RESET/" + query); expect(document.title).toContain("Reset password");
    await navigate("/VERIFY-EMAIL/REQUEST/" + query);
    expect(element("h1").textContent).toBe("Resend Verification Email");
    expect(container.textContent).not.toContain("next G12 task");
  });
  // 기능 : 실제 이력 이동 직후 이전 요청 이벤트가 새 도전 생성을 시작하지 못하게 한다.
  it("G12 revision rejects request events before route cleanup", async () => {
    await navigate("/password/reset" + query); await input("#reset-email", "alex@example.test"); await click(".auth-captcha input");
    const form = element(".auth-reset form"); const request = vi.spyOn(auth, "requestReset");
    await act(async () => { const moving = router.navigate("/password/reset?visit=next"); form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); await moving; });
    expect(request).not.toHaveBeenCalled();
  });
  // 기능 : 링크 교체 직후 이전 만료 버튼은 새 도전을 만료시키지 않는다.
  it("G12 revision rejects old expiry after challenge replacement", async () => {
    await openReset(); const expire = element('.auth-reset button[type="submit"]'); const expiry = vi.spyOn(auth, "resetPassword");
    const release = auth.subscribe(() => { if (auth.getSnapshot().resetChallenge?.actorId === "preview-b") expire.click(); });
    await act(async () => { await auth.requestReset("blair@example.test", true, runtime.getSnapshot().revision, new AbortController().signal); }); release();
    expect(expiry).not.toHaveBeenCalled(); expect(auth.getSnapshot().resetChallenge?.actorId).toBe("preview-b");
  });
  // 기능 : 새 이력은 조합 잠금만 정리하고 같은 링크의 비밀번호 초안은 보존한다.
  it("G12 revision clears composition on a new entry without discarding the same-link draft", async () => {
    await openReset(); const state = router.state.location.state; await input("#new-password", newPassword);
    await act(async () => element("#new-password").dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })));
    await navigate("/password/new?visit=next", state);
    expect(element<HTMLInputElement>("#new-password").value).toBe(newPassword);
    const save = vi.spyOn(auth, "resetPassword"); await click('.auth-reset button[type="submit"]');
    expect(save).toHaveBeenCalledTimes(1); await settle(); expect(location.pathname).toBe("/login");
  });
  // 기능 : 도전 만료는 진행 저장을 즉시 중단하여 일회 실패를 소비하지 않는다.
  it("G12 revision aborts expired saving before consuming a one-time failure", async () => {
    await openReset(); await input("#new-password", newPassword); await scenario("fail-once");
    const save = vi.spyOn(auth, "resetPassword"); await click('.auth-reset button[type="submit"]');
    const attempt = save.mock.calls[0]; if (!attempt) throw new Error("Missing save attempt");
    await act(async () => { auth.expireReset(); expect(attempt[3].aborted).toBe(true); });
    await settle();
    await act(async () => { await expect(auth.requestReset("alex@example.test", true, runtime.getSnapshot().revision, new AbortController().signal)).rejects.toThrow("failed"); });
  });
  // 기능 : 약함 오류 처리 중 외부 제어로 이동한 초점은 입력으로 빼앗지 않는다.
  it("G12 revision preserves moved focus after weak-password rejection", async () => {
    await openReset(); await input("#new-password", "weak"); const elsewhere = element(".auth-reset-verification");
    await act(async () => { element('.auth-reset button[type="submit"]').click(); elsewhere.focus(); });
    expect(element<HTMLInputElement>("#new-password").value).toBe("");
    expect(document.activeElement).toBe(elsewhere);
  });
  // 기능 : 같은 요청 화면의 이력이 바뀌면 이전 복귀 문맥에서 시작한 발송 안내를 반영하지 않는다.
  it("cancels a pending reset request when the same route receives a new history entry", async () => {
    await navigate("/password/reset" + query); await input("#reset-email", "alex@example.test"); await click(".auth-captcha input");
    await scenario("slow"); await click('.auth-reset button[type="submit"]');
    const nextQuery = "?returnTo=" + encodeURIComponent("/app/projects?from=latest#items");
    await navigate("/password/reset" + nextQuery, { publicIntentId: "new-selection" });
    await settle(1650);
    expect(location.pathname + location.search).toBe("/password/reset" + nextQuery);
    expect(container.querySelector(".auth-reset-message")).toBeNull();
    expect(element<HTMLInputElement>("#reset-email").value).toBe("alex@example.test");
    expect(element(".auth-reset form").getAttribute("aria-busy")).toBe("false");
    await scenario("normal"); await click('.auth-reset button[type="submit"]'); await settle();
    expect(element<HTMLAnchorElement>('a[href^="/password/new"]').getAttribute("href")).toBe("/password/new" + nextQuery);
  });
  // 기능 : 저장 중 같은 링크의 복귀 문맥을 바꾸면 이전 저장을 취소하고 새 제출만 현재 목적지로 돌려준다.
  it("cancels a pending password save when the return context changes on the same route", async () => {
    await openReset(); const linkState = router.state.location.state; await input("#new-password", newPassword);
    await scenario("slow"); await click('.auth-reset button[type="submit"]');
    const nextDestination = "/app/projects?from=latest#items"; const nextQuery = "?returnTo=" + encodeURIComponent(nextDestination);
    await navigate("/password/new" + nextQuery, linkState); await settle(1650);
    expect(location.pathname + location.search).toBe("/password/new" + nextQuery);
    expect(element<HTMLInputElement>("#new-password").value).toBe(newPassword);
    expect(element(".auth-reset form").getAttribute("aria-busy")).toBe("false");
    await scenario("normal"); await click('.auth-reset button[type="submit"]'); await settle();
    expect(location.pathname + location.search).toBe("/login" + nextQuery);
    await login(newPassword); expect(location.pathname + location.search + location.hash).toBe(nextDestination);
  });
  // 기능 : 설정 미완료 계정은 비밀번호 재설정 뒤에도 같은 계정의 온보딩으로 복귀한다.
  it("retains the unfinished account setup boundary after reset", async () => {
    await navigate("/signup" + query); await input("#signup-email", "reset-new@example.test");
    await input("#signup-name", "새 계정 재설정 검토"); await input('.auth-signup input[type="password"]', oldPassword);
    await click(".auth-captcha input"); await click('.auth-signup button[type="submit"]'); await settle();
    expect(location.pathname).toBe("/onboarding");
    await openReset("reset-new@example.test"); await input("#new-password", newPassword);
    await click('.auth-reset button[type="submit"]'); await settle(); expect(location.pathname).toBe("/login");
    await navigate(destination); expect(location.pathname).toBe("/login");
    await login(newPassword, "reset-new@example.test"); expect(location.pathname).toBe("/onboarding"); expect(location.search).toBe(query);
  });
  // 기능 : 빈 이메일·CAPTCHA 오류를 해당 입력과 연결하고 수정한 오류만 해제한다.
  it("associates invalid fields with errors and focuses the corrected local check", async () => {
    await click('.login-recovery a[href^="/password/reset"]');
    await click('.auth-reset button[type="submit"]');
    expect(element("#reset-email").getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(element("#reset-email"));
    await input("#reset-email", "invalid"); await click('.auth-reset button[type="submit"]');
    expect(element('[role="alert"]').textContent).toContain("valid email");
    await input("#reset-email", "alex@example.test"); await click('.auth-reset button[type="submit"]');
    expect(document.activeElement).toBe(element(".auth-captcha input"));
    expect(element(".auth-captcha input").getAttribute("aria-invalid")).toBe("true");
    await click(".auth-captcha input"); expect(container.querySelector('[role="alert"]')).toBeNull();
  });
  // 기능 : 두 복구 화면의 인증 메일 안내를 실제 재설정 재발송과 분리하고 복귀 목적지를 보존한다.
  it("keeps returnTo across verification detours from both reset screens", async () => {
    await navigate("/password/reset" + query); await click(".auth-reset-verification");
    expect(location.pathname).toBe("/verify-email/request"); expect(location.search).toBe(query);
    await click('main a[href^="/login"]'); expect(location.search).toBe(query);
    await openReset(); await click(".auth-reset-verification"); expect(location.search).toBe(query);
    await traverse("back"); expect(location.pathname).toBe("/password/new"); expect(container.querySelector("#new-password")).toBeNull();
  });
  // 기능 : 요청 취소는 초안과 초점을 복원하고 없는 계정에는 유효한 링크를 만들지 않는다.
  it("cancels pending requests without a late receipt and retains input after failure", async () => {
    await navigate("/password/reset"); await input("#reset-email", "unknown@example.test"); await click(".auth-captcha input");
    await scenario("slow"); await click('.auth-reset button[type="submit"]');
    expect(document.activeElement?.textContent).toBe("Cancel request");
    await click(".auth-reset-controls > button"); expect(document.activeElement).toBe(element('.auth-reset button[type="submit"]'));
    await settle(1650); expect(container.querySelector(".auth-reset-message")).toBeNull();
    await scenario("fail-once"); await click('.auth-reset button[type="submit"]'); await settle();
    expect(element<HTMLInputElement>("#reset-email").value).toBe("unknown@example.test");
    expect(container.textContent).toContain("failed");
    await click('.auth-reset button[type="submit"]'); await settle();
    expect(container.querySelector("#reset-email")).toBeNull(); expect(container.querySelector('a[href^="/password/new"]')).toBeNull();
    expect(element(".auth-reset-message").textContent).toContain("Please check your email address");
    expect(container.textContent).toContain("Try another email address");
    await navigate("/login"); await login(oldPassword, "unknown@example.test"); expect(location.pathname).toBe("/login");
  });
  // 기능 : 약한 입력만 비우고 재입력 중 오류를 유지하며 성공 뒤 같은 ID와 새 암호로만 로그인한다.
  it("preserves source weak-password states then returns to blank login without authenticating", async () => {
    await openReset(); const usedState = router.state.location.state;
    expect(container.querySelectorAll('.auth-reset input[type="password"]')).toHaveLength(1);
    await input("#new-password", "weak"); await click('.auth-reset button[type="submit"]'); await settle();
    expect(element<HTMLInputElement>("#new-password").value).toBe(""); expect(document.activeElement).toBe(element("#new-password"));
    expect(element(".auth-reset-error").textContent).toContain("The password is too weak");
    expect(element("#new-password").getAttribute("aria-describedby")).toBe("reset-password-error");
    await input("#new-password", newPassword); expect(element(".auth-reset-error").textContent).toContain("too weak");
    await click('.auth-reset button[type="submit"]'); await settle();
    expect(location.pathname + location.search).toBe("/login" + query);
    expect(element<HTMLInputElement>("#login-email").value).toBe(""); expect(element<HTMLInputElement>("#login-password").value).toBe("");
    expect(element<HTMLInputElement>(".auth-captcha input").checked).toBe(false);
    expect(container.textContent).toContain("Your new password has been set successfully.");
    expect(container.querySelector(".login-changelog")).toBeNull(); expect(container.textContent).toContain("OneHand CRM");
    expect(location.href + JSON.stringify(history.state) + JSON.stringify({ ...localStorage, ...sessionStorage })).not.toContain(newPassword);
    await navigate("/password/new" + query, usedState); expect(container.querySelector("#new-password")).toBeNull();
    await navigate("/login" + query); await login(oldPassword); expect(container.textContent).toContain("incorrect");
    await login(newPassword); expect(location.pathname + location.search + location.hash).toBe(destination);
    expect(element(".auth-account > button").getAttribute("aria-label")).toBe("Alex");
  });
  // 기능 : 일반 실패·취소는 새 암호를 보존하고 중복·조합 제출과 이탈 뒤 지연 저장을 막는다.
  it("retains failed drafts, cancels saves and blocks duplicate or composing submissions", async () => {
    await openReset(); await input("#new-password", newPassword); await scenario("fail-once");
    await click('.auth-reset button[type="submit"]'); await settle();
    expect(element<HTMLInputElement>("#new-password").value).toBe(newPassword); expect(container.textContent).toContain("failed");
    await scenario("slow"); await click('.auth-reset button[type="submit"]');
    expect(document.activeElement?.textContent).toBe("Cancel password change"); await click(".auth-reset-controls > button");
    expect(document.activeElement).toBe(element('.auth-reset button[type="submit"]')); expect(element<HTMLInputElement>("#new-password").value).toBe(newPassword);
    await act(async () => {
      element("#new-password").dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
      const enter = new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key: "Enter", isComposing: true });
      element("#new-password").dispatchEvent(enter); expect(enter.defaultPrevented).toBe(true);
      element(".auth-reset form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    });
    expect(element(".auth-reset form").getAttribute("aria-busy")).toBe("false");
    await act(async () => element("#new-password").dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })));
    await click('.auth-reset button[type="submit"]');
    await act(async () => element(".auth-reset form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
    await click('.auth-reset-controls a[href^="/login"]'); await settle(1650); await scenario("normal");
    await login(oldPassword); expect(location.pathname + location.search + location.hash).toBe(destination);
  });
  // 기능 : 같은 페이지에서 링크 대상이 바뀌면 이전 비밀번호 초안이 다시 나타나지 않는다.
  it("clears a secret draft when the history link identity changes", async () => {
    await openReset(); const original = router.state.location.state; await input("#new-password", newPassword);
    await navigate("/password/new" + query, { resetChallengeId: "unavailable" });
    expect(container.querySelector("#new-password")).toBeNull();
    await navigate("/password/new" + query, original);
    expect(element<HTMLInputElement>("#new-password").value).toBe("");
  });
  // 기능 : 직접 진입·만료·교체·새 공급자의 사용할 수 없는 링크를 새 요청 경로로 복구한다.
  it("recovers missing, expired, replaced and new-provider links without restoring secrets", async () => {
    await navigate("/password/new" + query); expect(container.querySelector("#new-password")).toBeNull();
    await click('.auth-reset a[href^="/password/reset"]'); expect(location.search).toBe(query);
    await openReset(); const original = router.state.location.state;
    await act(async () => auth.expireReset()); expect(container.querySelector("#new-password")).toBeNull();
    await click('.auth-reset a[href^="/password/reset"]'); await click("#reset-another-request"); await input("#reset-email", "alex@example.test");
    await click(".auth-captcha input"); await click('.auth-reset button[type="submit"]'); await settle();
    await click('a[href^="/password/new"]'); const replacement = router.state.location.state;
    expect(replacement.resetChallengeId).not.toBe(original.resetChallengeId);
    await navigate("/password/new" + query, original); expect(container.querySelector("#new-password")).toBeNull();
    await navigate("/password/new" + query, replacement);
    await act(async () => root.unmount()); root = createRoot(container); await act(async () => root.render(<App />));
    expect(container.querySelector("#new-password")).toBeNull();
    await navigate("/login"); await login(oldPassword); expect(location.pathname).toBe("/app");
  });
  // 기능 : 선택한 공개 인계만 복구 성공 뒤 유지하고 빈 로그인과 별도의 요약으로 전달한다.
  it("preserves only the selected public intent through reset and reauthentication", async () => {
    await navigate("/?entry=first#trial"); await input(".public-signup-form input", "first@example.test"); await click(".public-signup-form button");
    const selected = router.state.location.state.publicIntentId;
    await navigate("/?entry=second#trial"); await input(".public-signup-form input", "second@example.test"); await click(".public-signup-form button");
    await navigate("/login" + query, { publicIntentId: selected }); await click('.login-recovery a[href^="/password/reset"]');
    await input("#reset-email", "alex@example.test"); await click(".auth-captcha input"); await click('.auth-reset button[type="submit"]'); await settle();
    await click('a[href^="/password/new"]'); await input("#new-password", newPassword); await click('.auth-reset button[type="submit"]'); await settle();
    expect(element<HTMLInputElement>("#login-email").value).toBe(""); await login(newPassword);
    expect(location.pathname).toBe("/auth/continue"); expect(element(".auth-intent").textContent).toContain("first@example.test");
    expect(element(".auth-intent").textContent).not.toContain("second@example.test");
    await click(".auth-boundary .auth-secondary"); expect(location.pathname + location.search + location.hash).toBe("/?entry=first#trial");
  });
});
