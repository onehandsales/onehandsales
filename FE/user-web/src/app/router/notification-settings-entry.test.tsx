import { act } from "react";
import { expect, it, vi } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
import { readFileSync } from "node:fs";
import { router } from "./router";
const { element, click, choose, input, navigate, settle, waitFor } = setupPreviewApp("/app/settings/notifications?keep=1#alerts");
// 기능 : 체크 상태를 원본 안정 키로 읽는다.
function checked(key: string) { return element<HTMLInputElement>(`[name="${key}"]`).checked; }
// 기능 : 실제 앱에서 두 항목 해제·저장·프로필 이동·같은 ID 재조회를 검증한다.
it("saves only the two changed preferences, returns to profile and consumes the success notice once", async () => {
 const id = element("[data-notification-id]").getAttribute("data-notification-id"); await click('[name="articles"]'); await click('[name="features"]');
 await act(async () => router.navigate("/app/settings/notifications?keep=1#alerts", { replace: true, state: { returnContext: "original" } })); await settle();
 expect(checked("articles")).toBe(true); await click('[name="articles"]'); await click('[name="features"]'); await click(".company-save"); await waitFor(() => expect(router.state.location.pathname).toBe("/app/settings/profile")); await settle();
 expect(router.state.location.search).toBe("?keep=1"); expect(router.state.location.hash).toBe("#alerts"); expect(router.state.location.state.returnContext).toBe("original"); expect(element(".company-save-notice").textContent).toContain("updated successfully");
 await click('[aria-label="Dismiss account update"]'); expect(document.activeElement).toBe(element(".company-save")); await click('.company-account-nav a[href^="/app/settings/notifications"]'); await settle();
 expect(element("[data-notification-id]").getAttribute("data-notification-id")).toBe(id); expect(element("[data-notification-revision]").getAttribute("data-notification-revision")).toBe("1");
 expect(["app","subscription","tasks"].map(checked)).toEqual([true,true,true]); expect(["articles","features"].map(checked)).toEqual([false,false]); expect(element<HTMLInputElement>('[name="timerMinutes"]').value).toBe("360");
 await act(async () => router.navigate(-1)); await settle(); expect(document.querySelector(".company-save-notice")).toBeNull();
});
// 기능 : 실패 재시도와 이력 이동은 고정 의도·저장값을 보존하며 프로필 초안을 함께 저장하지 않는다.
it("retries the original preference values and keeps profile drafts independent", async () => {
 await navigate("/app/settings/profile"); await settle(); await input('[name="title"]', "Unsaved profile"); await click('.company-account-nav a[href^="/app/settings/notifications"]'); await settle();
 await choose(".company-tools select", "save-error"); await settle(); await click('[name="articles"]'); await input('[name="timerMinutes"]', "480"); await click(".company-save"); await settle(); expect(element(".notification-error").textContent).toContain("original input"); expect(checked("articles")).toBe(false);
 await click(".company-save"); await waitFor(() => expect(router.state.location.pathname).toBe("/app/settings/profile")); await settle(); expect(element<HTMLInputElement>('[name="title"]').value).toBe(""); expect(element("[data-profile-revision]").getAttribute("data-profile-revision")).toBe("0");
 await input('[name="title"]', "Only profile"); expect(document.querySelector(".company-save-notice")).toBeNull(); await click(".company-save"); await settle(); await navigate("/app/settings/notifications"); await settle(); expect(checked("articles")).toBe(false); expect(element<HTMLInputElement>('[name="timerMinutes"]').value).toBe("480");
 await click('[name="tasks"]'); await act(async () => router.navigate(-1)); await settle(); await act(async () => router.navigate(1)); await settle(); expect(checked("tasks")).toBe(true);
});
// 기능 : Save 확정 전 취소와 확정 후 재조회 취소의 revision을 구분한다.
it("cancels before commit but preserves a committed save cancelled during readback", async () => {
 vi.useFakeTimers(); try {
 await choose(".company-tools select", "slow"); await act(async () => { await vi.advanceTimersByTimeAsync(1100); }); await click('[name="articles"]'); await click(".company-save"); await click(".company-edit-actions button"); await act(async () => { await vi.advanceTimersByTimeAsync(1100); }); expect(checked("articles")).toBe(true); expect(element("[data-notification-revision]").getAttribute("data-notification-revision")).toBe("0");
 await click('[name="articles"]'); await click(".company-save"); await act(async () => { await vi.advanceTimersByTimeAsync(1100); }); expect(element("[data-notification-revision]").getAttribute("data-notification-revision")).toBe("1"); await click(".company-edit-actions button"); await act(async () => { await vi.advanceTimersByTimeAsync(1100); }); expect(checked("articles")).toBe(false); expect(router.state.location.pathname).toBe("/app/settings/notifications");
 await navigate("/app/settings/notifications?again=1"); await act(async () => { await vi.advanceTimersByTimeAsync(1100); }); expect(checked("articles")).toBe(false);
 } finally { vi.useRealTimers(); }
});
// 기능 : 미지원 타이머 값·합성 IME·조회 실패 초점 복구를 검증한다.
it("validates blank, zero and decimal timers, guards synthetic IME and restores only lost retry focus", async () => {
 for (const value of ["", "0", "1.5", "-1", "10081"]) { await input('[name="timerMinutes"]', value); await click(".company-save"); expect(element('[name="timerMinutes"]').getAttribute("aria-invalid")).toBe("true"); expect(router.state.location.pathname).toBe("/app/settings/notifications"); }
 await input('[name="timerMinutes"]', "600"); await act(async () => element('[name="timerMinutes"]').dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }))); await click(".company-save"); await settle(); expect(element("[data-notification-revision]").getAttribute("data-notification-revision")).toBe("0");
 await act(async () => element('[name="timerMinutes"]').dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }))); await click(".company-edit-actions button");
 await choose(".company-tools select", "read-error"); await settle(); await act(async () => element(".company-read-state button").focus()); await click(".company-read-state button"); await waitFor(() => expect(document.activeElement).toBe(element(".company-save")));
 await choose(".company-tools select", "normal"); await settle(); await choose(".company-tools select", "read-error"); await settle(); await click(".company-read-state button"); const moved = element<HTMLElement>(".company-account-nav a"); await act(async () => moved.focus()); await settle(); expect(document.activeElement).toBe(moved);
});
// 기능 : 브라우저 권한은 명시적 모의 선택만 사용하며 실제 권한 API를 호출하지 않는다.
it("simulates cancel, denial, unsupported and allow separately from user preferences", async () => {
 const permission = vi.fn(); vi.stubGlobal("Notification", { requestPermission: permission }); await click('[name="articles"]');
 await click(".notification-enable"); await act(async () => element("dialog").dispatchEvent(new Event("cancel", { bubbles: true, cancelable: true }))); expect(document.activeElement).toBe(element(".notification-enable")); expect(checked("articles")).toBe(false);
 await click(".notification-enable"); await click(".notification-permission-actions button:nth-child(2)"); expect(element(".notification-browser").textContent).toContain("denied"); expect(element("[data-notification-revision]").getAttribute("data-notification-revision")).toBe("0");
 await click(".notification-enable"); await click(".notification-permission-actions button:nth-child(3)"); expect(element(".notification-browser").textContent).toContain("unsupported");
 await click(".notification-enable"); await act(async () => element(".notification-permission-actions button").dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }))); await click(".notification-permission-actions button"); expect(document.querySelector("dialog")).not.toBeNull(); await click('[aria-label="Close dialog"]');
 await click(".notification-enable"); await click(".notification-permission-actions button"); expect(element(".notification-browser").textContent).toContain("granted"); expect(permission).not.toHaveBeenCalled();
 await click(".company-save"); await waitFor(() => expect(router.state.location.pathname).toBe("/app/settings/profile")); await navigate("/app/settings/notifications"); await settle(); expect(checked("articles")).toBe(false);
 await choose(".preview-tools label:first-of-type select", "preview-b"); await settle(); expect(checked("articles")).toBe(true); expect(element("[data-notification-id]").getAttribute("data-notification-id")).toBe("preview-b:notification-settings"); expect(element(".notification-browser").textContent).toContain("granted");
});
// 기능 : 늦은 완료·권한 제한·기존 탐색 URL 복구에서 이전 사용자 초안이 새 화면에 남지 않는다.
it("drops stale saves on user change and repairs the old URL with its context", async () => {
 vi.useFakeTimers(); try {
 await choose(".company-tools select", "slow"); await act(async () => { await vi.advanceTimersByTimeAsync(1100); }); await click('[name="features"]'); await click(".company-save"); await choose(".preview-tools label:first-of-type select", "preview-b"); await act(async () => { await vi.advanceTimersByTimeAsync(1200); }); expect(checked("features")).toBe(true); expect(router.state.location.pathname).toBe("/app/settings/notifications");
 await choose(".company-tools select", "denied"); await act(async () => { await vi.advanceTimersByTimeAsync(300); }); expect(document.querySelector('[name="features"]')).toBeNull(); expect(element(".company-read-state").textContent).toContain("unavailable");
 await choose(".company-tools select", "normal"); await act(async () => { await vi.advanceTimersByTimeAsync(300); }); await navigate("/app/pending/notifications?retained=2#same"); await act(async () => { await vi.advanceTimersByTimeAsync(300); }); expect(router.state.location.pathname).toBe("/app/settings/notifications"); expect(router.state.location.search).toBe("?retained=2"); expect(router.state.location.hash).toBe("#same");
 } finally { vi.useRealTimers(); }
});

// 기능 : 공통 fieldset 초기화가 알림 간격·primary/disabled 표시를 덮어쓰지 않는지 계산 CSS로만 검증한다.
it("preserves notification spacing, checkbox sizing and primary disabled colors under shared CSS", async () => {
 const style = document.createElement("style"); style.textContent = readFileSync("src/styles/company-settings.css", "utf8") + readFileSync("src/styles/account-settings.css", "utf8"); document.head.append(style);
 try { expect(getComputedStyle(element(".notification-checks")).padding).toBe("40px 30px"); expect(getComputedStyle(element('[name="app"]')).width).toBe("18px"); expect(getComputedStyle(element(".company-save")).backgroundColor).toBe("rgb(84, 167, 43)"); expect(getComputedStyle(element(".company-save")).color).toBe("rgb(255, 255, 255)"); await click('[name="articles"]'); await click(".company-save"); expect(element<HTMLButtonElement>(".company-save").disabled).toBe(true); expect(getComputedStyle(element(".company-save")).opacity).toBe("0.55"); await click(".company-edit-actions button"); } finally { style.remove(); }
});

// 기능 : 프로필 조회 중 성공 안내를 닫아도 비활성 Save 대신 제목으로 초점을 돌리고 완료 후에도 유지한다.
it("restores focus when dismissing the notification notice while profile is loading", async () => {
 await navigate("/app/settings/profile"); await settle(); await choose(".company-tools select", "slow"); await settle(1100);
 await navigate("/app/settings/notifications"); await settle(); await click('[name="articles"]');
 vi.useFakeTimers();
 try {
  await click(".company-save"); await act(async () => vi.advanceTimersByTimeAsync(280));
  expect(router.state.location.pathname).toBe("/app/settings/profile"); expect(element<HTMLButtonElement>(".company-save").disabled).toBe(true);
  await act(async () => element('[aria-label="Dismiss account update"]').focus()); await click('[aria-label="Dismiss account update"]');
  expect(document.activeElement).toBe(element(".personal-settings-panel h2"));
  const moved = element<HTMLElement>(".company-account-nav a"); await act(async () => moved.focus()); await act(async () => vi.advanceTimersByTimeAsync(1100));
  expect(document.activeElement).toBe(moved); expect(document.querySelector(".company-save-notice")).toBeNull();
 } finally { vi.useRealTimers(); }
 await navigate("/app/settings/notifications"); await settle(); expect(checked("articles")).toBe(false); expect(element("[data-notification-revision]").getAttribute("data-notification-revision")).toBe("1");
});
