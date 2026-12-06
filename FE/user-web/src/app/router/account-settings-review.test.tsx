import { act } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import * as account from "@/features/account-settings";
import { router } from "./router";
import { setupPreviewApp } from "@/test/preview-app";

const createProfile = account.createProfileStore, createNotifications = account.createNotificationStore;
let profile: ReturnType<typeof createProfile>, notifications: ReturnType<typeof createNotifications>;
// 기능 : 실제 화면이 읽은 개인 저장소를 관찰하고 외부 실행은 대체하지 않는다.
beforeEach(() => {
  vi.spyOn(account, "createProfileStore").mockImplementation((...args) => { const value = createProfile(...args), read = value.read; vi.spyOn(value, "read").mockImplementation((...input) => { profile = value; return read(...input); }); return value; });
  vi.spyOn(account, "createNotificationStore").mockImplementation((...args) => { const value = createNotifications(...args), read = value.read; vi.spyOn(value, "read").mockImplementation((...input) => { notifications = value; return read(...input); }); return value; });
});
const app = setupPreviewApp("/app/settings/profile?review=74#profile");

// 기능 : 허용한 이모지 이름의 사진 대체 문자가 UTF-16 반쪽으로 잘리지 않는다.
it("renders intact code points in personal initials", async () => {
  await app.input('[name=firstName]', "😀이름"); await app.input('[name=lastName]', "김");
  expect(app.element(".personal-initials").textContent).toBe("😀김");
});

// 기능 : 같은 시나리오의 새 조회 수명은 이전 사진 읽기 잠금을 폐기한다.
it("discards pending photo locks when the current read context is renewed", async () => {
  let resolve!: (bitmap: { close(): void }) => void;
  vi.stubGlobal("createImageBitmap", vi.fn(() => new Promise(done => { resolve = done; })));
  const input = app.element<HTMLInputElement>('input[type=file]');
  await act(async () => { Object.defineProperty(input, "files", { configurable: true, value: [new File(["memory"], "old.png", { type: "image/png" })] }); input.dispatchEvent(new Event("change", { bubbles: true })); });
  expect(app.element<HTMLButtonElement>(".company-save").disabled).toBe(true);
  await act(async () => profile.setScenario("normal")); await app.settle();
  expect(app.element<HTMLButtonElement>(".company-save").disabled).toBe(false);
  const close = vi.fn(); await act(async () => resolve({ close })); expect(close).toHaveBeenCalledOnce(); expect(document.querySelector(".personal-photo img")).toBeNull();
  await app.input('[name=title]', "Fresh intent"); await app.click(".company-save"); await app.settle();
  expect(app.element("[data-profile-revision]").dataset.profileRevision).toBe("1");
});

// 기능 : 사라진 권한 창의 상위 잠금은 새 조회와 실제 이력 왕복에 남지 않는다.
it.each(["context", "history"] as const)("releases the simulated modal lock after a %s lifetime restart", async kind => {
  await app.navigate("/app/settings/notifications?review=75#alerts"); await app.settle();
  await app.click(".notification-enable"); const originalKey = router.state.location.key;
  await act(async () => {
    if (kind === "context") notifications.setScenario("normal");
    else { void router.navigate("/app/settings/profile"); await router.navigate(-1); }
  });
  await app.settle(); expect(document.querySelector("dialog") === null).toBe(true);
  if (kind === "history") expect(router.state.location.key).toBe(originalKey);
  await app.click('[name=articles]'); expect(app.element<HTMLInputElement>('[name=articles]').checked).toBe(false);
  const writes = vi.spyOn(notifications, "save"); await app.click(".company-save");
  await app.waitFor(() => expect(router.state.location.pathname).toBe("/app/settings/profile")); expect(writes).toHaveBeenCalledOnce();
});
