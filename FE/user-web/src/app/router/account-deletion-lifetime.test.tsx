import { loginThroughForm } from "@/test/auth-flow";
import { act } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import * as auth from "@/features/mock-auth";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "./router";
const factory = auth.createAuthStore;
let store: ReturnType<typeof factory>;
// 기능 : 실제 공급자가 쓰는 확인 adapter의 요청만 관찰한다.
beforeEach(() => { vi.spyOn(auth, "createAuthStore").mockImplementation((...args) => { const value = factory(...args), snapshot = value.getSnapshot; vi.spyOn(value, "getSnapshot").mockImplementation(() => { store = value; return snapshot(); }); return value; }); });
const app = setupPreviewApp("/app/settings/profile?keep=76#profile", true);
// 기능 : 렌더 전 연속 조작과 보관된 이전 이벤트를 회귀 검사한다.
function handler(node: HTMLElement, name = "onClick") { const key = Object.keys(node).find(key => key.startsWith("__reactProps"))!; return (node as unknown as Record<string, Record<string, (event: unknown) => unknown>>)[key]![name]!; }
// 기능 : 연속 입력의 최신 값과 최초 요청의 동기 잠금을 확인한다.
it("submits the latest confirmation before rendering and locks duplicate input", async () => {
  await app.click(".account-delete-trigger"); const writes = vi.spyOn(store.deletion, "confirm");
  const change = handler(app.element("#account-deletion-input"), "onChange"), submit = handler(app.element(".account-deletion-dialog form"), "onSubmit");
  await act(async () => { change({ target: { value: "PreviewOnly123!" } }); submit({ preventDefault() {} }); change({ target: { value: "stale" } }); submit({ preventDefault() {} }); });
  expect(app.element<HTMLInputElement>("#account-deletion-input").value).toBe("PreviewOnly123!");
  // 이유 : 비밀번호 digest 확인은 비동기이며 중복 제출 잠금은 그 전부터 유지되어야 한다.
  await app.waitFor(() => expect(writes).toHaveBeenCalledTimes(1));
  await app.click('[aria-label="Close dialog"]'); await app.settle(); expect(router.state.location.pathname).toContain("profile");
});
// 기능 : 조합 종료 확정 키는 목 세션 종료를 실행하지 않는다.
it("blocks composition-end submit and keyCode229 before a deliberate confirmation", async () => {
  await app.click(".account-delete-trigger"); await app.input("#account-deletion-input", "PreviewOnly123!"); const writes = vi.spyOn(store.deletion, "confirm"), form = app.element(".account-deletion-dialog form");
  await act(async () => { form.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })); form.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })); const key = new KeyboardEvent("keydown", { key: "Enter", keyCode: 229, bubbles: true, cancelable: true }); form.dispatchEvent(key); expect(key.defaultPrevented).toBe(true); form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); });
  expect(writes).not.toHaveBeenCalled(); await app.click(".account-delete-confirm"); await app.waitFor(() => expect(writes).toHaveBeenCalledTimes(1));
});
// 기능 : 실제 새 이력 직후의 이전 확인은 React 정리 전에도 거부된다.
it("rejects old confirm immediately after same-path navigation", async () => {
  await app.click(".account-delete-trigger"); await app.input("#account-deletion-input", "PreviewOnly123!"); const writes = vi.spyOn(store.deletion, "confirm"), submit = handler(app.element(".account-deletion-dialog form"), "onSubmit");
  await act(async () => { const moving = router.navigate("/app/settings/profile?keep=new#new"); submit({ preventDefault() {} }); await moving; });
  expect(writes).not.toHaveBeenCalled(); await app.settle(); expect(document.querySelector(".account-deletion-dialog")).toBeNull();
});
// 기능 : 닫힌 모달의 제출·닫기는 재열린 확인창을 변경하지 않는다.
it("rejects previous close and submit after reopening", async () => {
  await app.click(".account-delete-trigger"); await app.input("#account-deletion-input", "PreviewOnly123!"); const submit = handler(app.element(".account-deletion-dialog form"), "onSubmit"), close = handler(app.element('[aria-label="Close dialog"]'));
  await app.click('[aria-label="Close dialog"]'); await app.click(".account-delete-trigger"); const writes = vi.spyOn(store.deletion, "confirm");
  await act(async () => { submit({ preventDefault() {} }); close({}); });
  expect(writes).not.toHaveBeenCalled(); expect(app.element<HTMLInputElement>("#account-deletion-input").value).toBe("");
});
// 기능 : 사진 처리 잠금은 다음 렌더 전에도 계정 확인 진입에 적용된다.
it("rejects deletion entry started in the same turn as photo decoding", async () => {
  let resolve!: (bitmap: { close(): void }) => void; vi.stubGlobal("createImageBitmap", vi.fn(() => new Promise(done => { resolve = done; })));
  const file = app.element<HTMLInputElement>('input[type=file]'), change = handler(file, "onChange"), open = handler(app.element(".account-delete-trigger"));
  await act(async () => { Object.defineProperty(file, "files", { configurable: true, value: [new File(["local"], "local.png", { type: "image/png" })] }); change({ currentTarget: file }); open({}); });
  expect(document.querySelector(".account-deletion-dialog")).toBeNull(); await act(async () => resolve({ close() {} }));
});

// 기능 : 실패 확인부터 빈 로그인/목 재진입/Client Mode까지 연결하고 이전 Confirm을 차단한다.
it("connects local confirmation to empty login, re-entry and the readonly Business gate", async () => {
  await app.input('[name="title"]', "Unsaved boundary draft"); await app.choose('.auth-tools select', "fail-once");
  await app.click(".account-delete-trigger"); await app.input("#account-deletion-input", "PreviewOnly123!");
  await app.click(".account-delete-confirm"); await app.waitFor(() => expect(app.element("#account-deletion-error").textContent).toContain("failed"));
  const oldConfirm = handler(app.element(".account-deletion-dialog form"), "onSubmit");
  await app.click(".account-delete-confirm"); await app.waitFor(() => expect(router.state.location.pathname).toBe("/login"));
  expect(router.state.location.search + router.state.location.hash).toBe(""); expect(router.state.location.state).toBeNull(); expect(app.element<HTMLInputElement>("#login-email").value).toBe(""); expect(app.element<HTMLInputElement>("#login-password").value).toBe(""); expect(app.element<HTMLInputElement>('.auth-login input[type="checkbox"]').checked).toBe(false);
  await loginThroughForm(document.body); await app.waitFor(() => expect(router.state.location.pathname).toBe("/app"));
  await app.navigate("/app/settings/client-mode?keep=connected#mode"); await app.settle(); await app.click(".client-mode-enable"); await app.click(".client-mode-choose");
  await act(async () => oldConfirm({ preventDefault() {} })); await app.settle(); expect(router.state.location.pathname).toContain("client-mode"); expect(app.element("#client-mode-boundary").textContent).toContain("currently unavailable");
  await app.click('[aria-label="Close dialog"]'); await app.navigate("/app/settings/profile"); await app.settle(); expect(app.element<HTMLInputElement>('[name="title"]').value).toBe("");
});
