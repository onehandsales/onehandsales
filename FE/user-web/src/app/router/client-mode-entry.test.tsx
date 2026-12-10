import { act } from "react";
import { expect, it } from "vitest";
import { onlineManager } from "@tanstack/react-query";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "./router";
const { element, click, choose, input, navigate, settle, waitFor } = setupPreviewApp("/app/settings/client-mode?keep=1#mode");
const trigger = ".client-mode-enable", close = '.client-mode-gate [aria-label="Close dialog"]';
// 기능 : 게이트 취소·범위 안내·재진입이 실제 모드나 구매를 확정하지 않음을 검증한다.
it("opens one Business gate, closes to the trigger and keeps Contractor on re-entry", async () => {
 const id = element("[data-client-mode-id]").getAttribute("data-client-mode-id");
 await click(trigger); await click(trigger); expect(document.querySelectorAll("dialog[open]")).toHaveLength(1);
 expect(element(".client-mode-business").textContent).toContain("Unlimited Subcontractors"); expect(element(".client-mode-business").textContent).not.toContain("$");
 expect(document.activeElement === element("[data-dialog-heading]")).toBe(true);
 await click(".client-mode-choose"); expect(element("#client-mode-boundary").textContent).toContain("currently unavailable");
 await click(close); expect(document.activeElement === element(trigger)).toBe(true); expect(element(".client-mode-current").textContent).toBe("Account mode: Contractor");
 expect(element("[data-client-mode-id]").getAttribute("data-client-mode-id")).toBe(id); expect(window.location.search).toBe("?keep=1"); expect(window.location.hash).toBe("#mode");
 await click(trigger); expect(element("#client-mode-boundary").textContent).toBe("Your account mode has not changed.");
 await act(async () => element("dialog").dispatchEvent(new Event("cancel", { cancelable: true }))); expect(document.querySelector("dialog")).toBeNull(); expect(document.activeElement === element(trigger)).toBe(true);
});
// 기능 : 합성 조합 중 버튼 실행을 막고 취소 이후 새 조작은 정상 허용한다.
it("guards synthetic IME at entry and plan selection, clearing composition on cancel", async () => {
 await act(async () => element(trigger).dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })));
 await click(trigger); expect(document.querySelector("dialog")).toBeNull();
 await act(async () => element(trigger).dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }))); await click(trigger);
 await act(async () => element(".client-mode-choose").dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })));
 await click(".client-mode-choose"); expect(element("#client-mode-boundary").textContent).not.toContain("currently unavailable");
 await click(close); await click(trigger); await click(".client-mode-choose"); expect(element("#client-mode-boundary").textContent).toContain("currently unavailable");
});
// 기능 : 기존 주소·잘못된 대상 URL·이력 복귀에서 저장 대상과 query/hash/state를 보존한다.
it("redirects legacy URLs, repairs unsupported selectors and drops gates on history", async () => {
 await act(async () => router.navigate("/app/pending/client-mode?keep=2&accountId=preview-b&mode=client#anchor", { state: { returnTo: "/app?from=mode#dash", extra: 7 } }));
 expect(window.location.pathname).toBe("/app/settings/client-mode"); expect(element('[role="alert"]').textContent).toContain("Invalid Client Mode URL");
 await act(async () => element('[role="alert"] button').focus()); await click('[role="alert"] button'); await settle(); expect(document.activeElement === element('.client-mode-panel h2')).toBe(true); expect(window.location.search).toBe("?keep=2"); expect(window.location.hash).toBe("#anchor"); expect(router.state.location.state).toEqual({ returnTo: "/app?from=mode#dash", extra: 7 });
 expect(element("[data-account-id]").getAttribute("data-account-id")).toBe("preview-a");
 await click(trigger); await navigate("/app/settings/client-mode?next=1"); await settle(); expect(document.querySelector("dialog")).toBeNull();
 await act(async () => router.navigate(-1)); await settle(); expect(document.querySelector("dialog")).toBeNull(); expect(window.location.search).toBe("?keep=2");
 await act(async () => router.navigate(1)); await settle(); expect(document.querySelector("dialog")).toBeNull();
});
// 기능 : 실패 재조회 초점과 사용자 이동 초점을 구분하고 누락·권한 오류를 빈 화면과 구분한다.
it("recovers retry focus without stealing moved focus and distinguishes missing and denied", async () => {
 await choose(".company-tools select", "read-error"); await settle(); expect(element('[role="alert"]').textContent).toContain("Unable to load");
 await act(async () => element(".company-read-state button").focus()); await click(".company-read-state button"); await waitFor(() => expect(document.activeElement === element(trigger)).toBe(true));
 await choose(".company-tools select", "normal"); await settle(); await choose(".company-tools select", "read-error"); await settle(); await act(async () => element(".company-read-state button").focus()); await click(".company-read-state button");
 await act(async () => element(".company-tools summary").focus()); await settle(); expect(document.activeElement === element(".company-tools summary")).toBe(true);
 await choose(".company-tools select", "missing"); await settle(); expect(element('[role="alert"]').textContent).toContain("unavailable");
 await choose(".company-tools select", "denied"); await settle(); expect(element('[role="alert"]').textContent).toContain("unavailable for this account"); expect(document.querySelector(trigger)).toBeNull();
});
// 기능 : 접근 변경은 열린 안내·늦은 조회를 폐기하고 새 본인 정보만 표시한다.
it("discards old gates and slow results across users, workspaces and access changes", async () => {
 await click(trigger); await choose(".preview-tools label:nth-of-type(2) select", "studio-a-two"); await settle(); expect(document.querySelector("dialog")).toBeNull(); expect(element("[data-client-mode-id]").getAttribute("data-client-mode-id")).toBe("preview-a:client-mode");
 await choose(".company-tools select", "slow"); await choose(".preview-tools label:first-of-type select", "preview-b"); await settle(1200); expect(element("[data-account-id]").getAttribute("data-account-id")).toBe("preview-b");
 await click(trigger); await choose(".preview-tools label:nth-of-type(3) select", "denied"); await settle(); expect(document.querySelector("dialog")).toBeNull(); expect(document.querySelector(trigger)).toBeNull();
 await choose(".preview-tools label:first-of-type select", "guest"); await settle(); expect(document.querySelector("[data-account-id]")).toBeNull();
});
// 기능 : 설정 탭 이동은 미저장 프로필을 함께 저장하지 않고 기존 개인 저장값을 보존한다.
it("leaves unsaved profile drafts uncommitted when navigating to the mode gate", async () => {
 await navigate("/app/settings/profile?keep=3#profile"); await settle(); const first = element<HTMLInputElement>('[name="firstName"]').value;
 await input('[name="firstName"]', "Not saved"); await input('[name="title"]', "Draft title");
 await click('a[href*="/app/settings/client-mode"]'); await settle(); await click(trigger); await click(close);
 await navigate("/app/settings/profile"); await settle(); expect(element<HTMLInputElement>('[name="firstName"]').value).toBe(first); expect(element<HTMLInputElement>('[name="title"]').value).toBe(""); expect(element("[data-profile-revision]").getAttribute("data-profile-revision")).toBe("0");
});

// 기능 : 로컬 게이트의 선택 안내와 초점이 연결 상태 복귀로 폐기되거나 다시 열리지 않는지 확인한다.
it("keeps the current gate and focus through a connectivity change", async () => {
 try {
  await click(trigger); await click(".client-mode-choose");
  const dialog = element("dialog"); const button = element(close);
  await act(async () => button.focus());
  await act(async () => onlineManager.setOnline(false));
  await act(async () => onlineManager.setOnline(true));
  await settle();
  expect(element("dialog") === dialog).toBe(true);
  expect(element("#client-mode-boundary").textContent).toContain("currently unavailable");
  expect(document.activeElement === button).toBe(true);
 } finally { await act(async () => onlineManager.setOnline(true)); }
});
// 기능 : 네트워크를 쓰지 않는 목 조회와 명시적 재시도는 오프라인 상태에서도 끝나야 한다.
it("loads and retries local account mode while offline", async () => {
 try {
  await act(async () => onlineManager.setOnline(false));
  await choose(".company-tools select", "read-error");
  await waitFor(() => expect(element('[role="alert"]').textContent).toContain("Unable to load"));
  await click(".company-read-state button");
  await waitFor(() => expect(element(".client-mode-current").textContent).toBe("Account mode: Contractor"));
 } finally { await act(async () => onlineManager.setOnline(true)); }
});
