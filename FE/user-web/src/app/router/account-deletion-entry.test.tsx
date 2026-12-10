import { loginThroughForm } from "@/test/auth-flow";
import { act } from "react";
import { expect, it, vi } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "./router";
const { element, click, input, choose, navigate, settle, waitFor } = setupPreviewApp("/app/settings/profile?keep=1#profile");
// 기능 : 삭제 모달 취소는 상위 프로필·사진 초안을 보존하고 확인 입력과 오류만 버린다.
it("preserves unsaved profile and photo on close and Escape with trigger focus", async () => {
  vi.stubGlobal("createImageBitmap", vi.fn(async () => ({ close() {} }))); vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:unsaved"); vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  await input('[name="title"]', "Unsaved title");
  await act(async () => { const node = element<HTMLInputElement>('input[type="file"]'); Object.defineProperty(node, "files", { configurable: true, value: [new File(["photo"], "local.png", { type: "image/png" })] }); node.dispatchEvent(new Event("change", { bubbles: true })); });
  await click(".account-delete-trigger"); expect(document.activeElement === element(".account-deletion-dialog h2")).toBe(true);
  await click(".account-delete-confirm"); expect(element("#account-deletion-error").textContent).toContain("Enter your current password");
  await act(async () => element(".account-delete-confirm").focus()); await click(".account-delete-confirm");
  expect(document.activeElement === element("#account-deletion-input")).toBe(true);
  await input("#account-deletion-input", "wrong fictional"); await click('[aria-label="Close dialog"]');
  expect(document.activeElement === element(".account-delete-trigger")).toBe(true); expect(element<HTMLInputElement>('[name="title"]').value).toBe("Unsaved title"); expect(element<HTMLImageElement>(".personal-photo img").src).toBe("blob:unsaved");
  await click(".account-delete-trigger"); expect(element<HTMLInputElement>("#account-deletion-input").value).toBe(""); expect(document.querySelector("#account-deletion-error")).toBeNull();
  await act(async () => element("dialog").dispatchEvent(new Event("cancel", { cancelable: true })));
  expect(document.activeElement === element(".account-delete-trigger")).toBe(true); expect(element("[data-profile-revision]").getAttribute("data-profile-revision")).toBe("0");
});
// 기능 : 합성 IME·실패·재시도·중복 제출 후 비밀/복귀 정보 없는 로그인과 저장값 보존을 확인한다.
it("retries local failure and reaches a clean login without saving the profile draft", async () => {
  await input('[name="title"]', "Saved title"); await click(".company-save"); await waitFor(() => expect(element("[data-profile-revision]").getAttribute("data-profile-revision")).toBe("1"));
  await waitFor(() => expect(element<HTMLButtonElement>(".account-delete-trigger").disabled).toBe(false));
  await navigate("/app/settings/notifications?keep=1#alerts"); await navigate("/app/settings/profile?keep=1#profile"); await waitFor(() => expect(element<HTMLButtonElement>(".account-delete-trigger").disabled).toBe(false));
  await input('[name="title"]', "Must not save"); await choose('.auth-tools select', "fail-once");
  await click(".account-delete-trigger"); await input("#account-deletion-input", "PreviewOnly123!");
  await act(async () => element("#account-deletion-input").dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })));
  await click(".account-delete-confirm"); await settle(); expect(document.querySelector("#account-deletion-error")).toBeNull(); expect(router.state.location.pathname).toContain("profile");
  await act(async () => element("#account-deletion-input").dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })));
  await act(async () => element(".account-delete-confirm").focus()); await click(".account-delete-confirm"); await waitFor(() => expect(element("#account-deletion-error").textContent).toContain("failed")); expect(document.activeElement === element(".account-delete-confirm")).toBe(true); expect(element<HTMLInputElement>("#account-deletion-input").value).toBe("PreviewOnly123!");
  await act(async () => { element<HTMLButtonElement>(".account-delete-confirm").click(); element<HTMLButtonElement>(".account-delete-confirm").click(); });
  await waitFor(() => expect(router.state.location.pathname).toBe("/login")); expect(router.state.location.search + router.state.location.hash).toBe(""); expect(router.state.location.state).toBeNull();
  expect(element<HTMLInputElement>("#login-email").value).toBe(""); expect(element<HTMLInputElement>("#login-password").value).toBe(""); expect(document.querySelector(".company-save-notice")).toBeNull();
  await act(async () => router.navigate(-1)); await waitFor(() => expect(router.state.location.pathname).toBe("/login")); expect(router.state.location.search + router.state.location.hash).toBe("");
  await navigate("/app/settings/profile?returnTo=https://outside.test#old"); await waitFor(() => expect(router.state.location.pathname).toBe("/login")); expect(router.state.location.search).toBe("");
  await loginThroughForm(document.body); await waitFor(() => expect(router.state.location.pathname).toBe("/app")); await navigate("/app/settings/profile"); await waitFor(() => expect(element<HTMLInputElement>('[name="title"]').value).toBe("Saved title"));
  expect(element("[data-profile-revision]").getAttribute("data-profile-revision")).toBe("1");
});
// 기능 : 진행 중 취소·이력 이동·사용자 전환이 뒤늦은 로그인 이동을 만들지 않는다.
it("cancels slow work on close, history and actor changes without leaking input", async () => {
  await choose('.auth-tools select', "slow"); await click(".account-delete-trigger"); await input("#account-deletion-input", "PreviewOnly123!"); await click(".account-delete-confirm"); await click('[aria-label="Close dialog"]'); await settle(1600); expect(router.state.location.pathname).toContain("profile");
  await click(".account-delete-trigger"); expect(element<HTMLInputElement>("#account-deletion-input").value).toBe(""); await input("#account-deletion-input", "PreviewOnly123!"); await click(".account-delete-confirm");
  await navigate("/app/settings/notifications"); await act(async () => router.navigate(-1)); await settle(1600); expect(document.querySelector(".account-deletion-dialog")).toBeNull();
  await click(".account-delete-trigger"); await input("#account-deletion-input", "PreviewOnly123!"); await click(".account-delete-confirm"); await choose(".preview-tools label:first-of-type select", "preview-b");
  await waitFor(() => expect(element<HTMLInputElement>('[name="firstName"]').value).toBe("Blair")); await settle(1600); expect(router.state.location.pathname).toContain("profile"); expect(document.querySelector(".account-deletion-dialog")).toBeNull();
}, 10000);

// 기능 : 공백·잘못된 가상 입력을 거부하고 키보드 제출 실패가 이동한 닫기 초점을 빼앗지 않는다.
it("validates keyboard submissions and preserves moved focus after a failure", async () => {
  await choose('.auth-tools select', "fail-once"); await click(".account-delete-trigger");
  for (const value of ["", "   ", "wrong sample", "가상".repeat(40)]) {
    await input("#account-deletion-input", value);
    await act(async () => { element("#account-deletion-input").focus(); element<HTMLFormElement>(".account-deletion-dialog form").requestSubmit(); });
    expect(element("#account-deletion-error").textContent).toContain(value ? "password is incorrect" : "Enter your current password"); expect(document.activeElement === element("#account-deletion-input")).toBe(true);
  }
  await input("#account-deletion-input", "PreviewOnly123!");
  await act(async () => element<HTMLFormElement>(".account-deletion-dialog form").requestSubmit());
  await act(async () => element('[aria-label="Close dialog"]').focus());
  await waitFor(() => expect(element("#account-deletion-error").textContent).toContain("failed"));
  expect(document.activeElement === element('[aria-label="Close dialog"]')).toBe(true);
  await click('[aria-label="Close dialog"]'); expect(document.activeElement === element(".account-delete-trigger")).toBe(true);
});
