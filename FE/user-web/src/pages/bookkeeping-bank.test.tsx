import { act } from "react";
import { expect, it } from "vitest";
import { router } from "@/app/router/router";
import { setupPreviewApp } from "@/test/preview-app";
const app = setupPreviewApp("/app/bookkeeping?tab=expenses&from=&to=&currency=&keep=bank#ledger");

// 기능 : 실제 버튼에 초점을 둔 뒤 사용자 의도를 전달한다.
async function press(label: string) { await act(async () => { const button = Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find(row => row.textContent === label); expect(button).toBeDefined(); button!.focus(); button!.click(); }); }
// 기능 : 실제 은행 소개 경로를 열고 초기 미연결 재조회를 기다린다.
async function enter() { await app.click("[data-bank-entry]"); await app.waitFor(() => expect(app.element<HTMLButtonElement>(".ledger-bank-card button").disabled).toBe(false)); }

// 기능 : 소개 열기·취소·Continue의 경계와 query/hash/state·직접 URL 복귀를 검증한다.
it("G70 preserves expense context and only records a local attempt after Continue", async () => {
  await app.settle(700); const ids = Array.from(document.querySelectorAll("[data-expense-id]")).map(row => row.getAttribute("data-expense-id"));
  await act(async () => router.navigate(router.state.location.pathname + router.state.location.search + router.state.location.hash, { replace: true, state: { fromTest: "preserved" } }));
  await enter(); expect(app.element(".ledger-bank-status").getAttribute("data-bank-last-attempt")).toBeNull(); await press("Connect Account"); expect(document.activeElement?.textContent).toBe("PLAID");
  await act(async () => app.element("dialog").dispatchEvent(new Event("cancel", { bubbles: true, cancelable: true }))); expect(document.querySelector("dialog")).toBeNull(); expect(document.activeElement?.getAttribute("aria-label")).toBe("Bank connection status");
  await app.waitFor(() => expect(app.element(".ledger-bank-status").textContent).toContain("Connection cancelled")); expect(app.element(".ledger-bank-status").getAttribute("data-bank-last-attempt")).toBeNull();
  await press("Connect Account"); await press("Continue"); await app.waitFor(() => expect(app.element("dialog").textContent).toContain("authentication is currently unavailable")); const id = app.element("[data-bank-attempt]").getAttribute("data-bank-attempt"); expect(id).toBeTruthy(); await press("Back to bank connections");
  await app.waitFor(() => expect(app.element(".ledger-bank-status").getAttribute("data-bank-last-attempt")).toBe(id)); expect(document.activeElement?.textContent).toBe("Connect Account");
  await app.click(".ledger-bank-nav a"); await app.waitFor(() => expect(document.querySelectorAll("[data-expense-id]")).toHaveLength(3)); expect(router.state.location.search).toContain("currency="); expect(router.state.location.hash).toBe("#ledger"); expect(router.state.location.state).toEqual({ fromTest: "preserved" });
  expect(Array.from(document.querySelectorAll("[data-expense-id]")).map(row => row.getAttribute("data-expense-id"))).toEqual(ids); expect(document.activeElement?.hasAttribute("data-bank-entry")).toBe(true);
  await act(async () => router.navigate(-1)); await app.waitFor(() => expect(app.element(".ledger-bank-status").getAttribute("data-bank-last-attempt")).toBe(id)); expect(document.querySelector("dialog")).toBeNull();
});
// 기능 : 조회 실패와 실행 실패를 분리하고 같은 시도 재시도·IME·완료 초점 유지 경계를 검증한다.
it("G70 retries reads and attempts with fixed IDs without stealing deliberate close focus", async () => {
  await enter(); await app.choose('[aria-label="Bookkeeping scenario"]', "read-error"); await app.waitFor(() => expect(document.body.textContent).toContain("Unable to load bank connection status")); await press("Retry bank status"); await app.waitFor(() => expect(document.activeElement?.textContent).toBe("Connect Account"));
  await app.choose('[aria-label="Bookkeeping scenario"]', "write-error"); await app.waitFor(() => expect(app.element<HTMLButtonElement>(".ledger-bank-card button").disabled).toBe(false)); await press("Connect Account");
  const content = app.element(".ledger-plaid-content"); await act(async () => content.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }))); await press("Continue"); expect(app.element(".ledger-bank-progress").getAttribute("data-bank-attempt")).toBeNull();
  await act(async () => content.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }))); await app.settle(20); await press("Continue"); await app.waitFor(() => expect(document.activeElement?.textContent).toBe("Retry connection")); const id = app.element("[data-bank-attempt]").getAttribute("data-bank-attempt");
  await press("Retry connection"); await act(async () => app.element('[aria-label="Close dialog"]').focus()); await app.waitFor(() => expect(app.element("dialog").textContent).toContain("authentication is currently unavailable")); expect(document.activeElement?.getAttribute("aria-label")).toBe("Close dialog"); expect(app.element("[data-bank-attempt]").getAttribute("data-bank-attempt")).toBe(id);
  await app.click('[aria-label="Close dialog"]'); await app.settle(); await press("Connect Account"); await act(async () => { const button = app.element<HTMLButtonElement>(".ledger-plaid-action"); button.click(); button.click(); }); await app.waitFor(() => expect(app.element("dialog").textContent).toContain("authentication is currently unavailable")); expect(app.element("[data-bank-attempt]").getAttribute("data-bank-attempt")).not.toBe(id);
});
// 기능 : 지연 중 닫기·이력 이탈·재진입이 늦은 결과나 오래된 모달을 재사용하지 않는지 확인한다.
it("G70 cancels pending attempts and never restores old consent drafts from history", async () => {
  await enter(); await app.choose('[aria-label="Bookkeeping scenario"]', "slow"); await app.waitFor(() => expect(app.element<HTMLButtonElement>(".ledger-bank-card button").disabled).toBe(false)); await press("Connect Account"); await press("Continue"); await app.click('[aria-label="Close dialog"]'); expect(document.activeElement?.getAttribute("aria-label")).toBe("Bank connection status");
  await app.waitFor(() => expect(app.element(".ledger-bank-status").textContent).toContain("Last attempt was cancelled")); const cancelled = app.element(".ledger-bank-status").getAttribute("data-bank-last-attempt"); await press("Connect Account"); await press("Continue"); await act(async () => router.navigate(-1)); await app.settle(1800); expect(document.querySelector("dialog")).toBeNull();
  await act(async () => router.navigate(1)); await app.waitFor(() => expect(app.element(".ledger-bank-status").textContent).toContain("Last attempt was cancelled")); expect(app.element(".ledger-bank-status").getAttribute("data-bank-last-attempt")).not.toBe(cancelled); expect(document.querySelector("dialog")).toBeNull();
});
// 기능 : 잘못된 은행 URL은 실제 복구하고 전체 빈 장부의 소개도 시도와 거래를 혼동하지 않는다.
it("G70 recovers invalid bank URLs and supports the empty expense entry", async () => {
  await app.navigate("/app/bookkeeping?tab=expenses&bank=unknown&keep=bank#ledger"); expect(document.body.textContent).toContain("Invalid bookkeeping URL"); await press("Reset bookkeeping URL"); expect(router.state.location.search).not.toContain("bank="); expect(router.state.location.search).toContain("keep=bank");
  await app.choose('[aria-label="Bookkeeping scenario"]', "empty"); await app.waitFor(() => expect(document.querySelector(".ledger-expense-empty")).not.toBeNull()); await app.click(".ledger-expense-empty [data-bank-entry]"); await app.waitFor(() => expect(app.element<HTMLButtonElement>(".ledger-bank-card button").disabled).toBe(false)); await press("Connect Account"); await press("Continue"); await app.waitFor(() => expect(app.element("dialog").textContent).toContain("authentication is currently unavailable")); await app.click('[aria-label="Close dialog"]'); await app.click(".ledger-bank-nav a"); await app.waitFor(() => expect(document.querySelector(".ledger-expense-empty")).not.toBeNull()); expect(document.querySelectorAll("[data-expense-id]")).toHaveLength(0); expect(document.activeElement?.getAttribute("data-bank-entry")).toBe("empty");
});
// 기능 : 진행 중 작업공간·가상 사용자 교체가 이전 시도·모달을 폐기하고 읽기 멤버의 실행을 차단한다.
it("G70 isolates workspace changes and member access from a pending owner attempt", async () => {
  await enter(); await app.choose('[aria-label="Bookkeeping scenario"]', "slow"); await app.waitFor(() => expect(app.element<HTMLButtonElement>(".ledger-bank-card button").disabled).toBe(false)); await press("Connect Account"); await press("Continue");
  await app.choose(".preview-tools label:nth-of-type(2) select", "studio-a-two"); await app.waitFor(() => expect(app.element(".ledger-bank-status").dataset.bankWorkspace).toBe("studio-a-two")); expect(document.querySelector("dialog")).toBeNull();
  await app.waitFor(() => expect(app.element<HTMLButtonElement>(".ledger-bank-card button").disabled).toBe(false)); expect(app.element(".ledger-bank-status").dataset.bankLastAttempt).toBeUndefined(); await app.settle(1600); expect(app.element(".ledger-bank-status").dataset.bankLastAttempt).toBeUndefined();
  await app.choose(".preview-tools label:nth-of-type(2) select", "studio-a"); await app.waitFor(() => expect(app.element(".ledger-bank-status").textContent).toContain("Last attempt was cancelled"));
  await app.choose(".preview-tools label:first-of-type select", "preview-b"); await app.waitFor(() => expect(app.element(".ledger-bank-status").dataset.bankActor).toBe("preview-b")); await app.waitFor(() => expect(app.element<HTMLButtonElement>(".ledger-bank-card button").disabled).toBe(false)); expect(document.body.textContent).toContain("Only the workspace owner"); expect(app.element(".ledger-bank-status").dataset.bankLastAttempt).toBeUndefined();
});
// 기능 : 읽기 멤버의 소개 열람·조회 재시도·취소는 허용하고 Continue와 권한 거부는 별도로 차단한다.
it("G70 lets readers inspect the introduction without creating an attempt", async () => {
  await enter(); await app.choose(".preview-tools label:first-of-type select", "preview-b");
  await app.waitFor(() => expect(app.element(".ledger-bank-status").textContent).toContain("No bank account connected"));
  expect(app.element<HTMLButtonElement>(".ledger-bank-card button").disabled).toBe(false);
  await press("Connect Account"); expect(app.element("dialog").textContent).toContain("Only the workspace owner");
  expect(app.element<HTMLButtonElement>(".ledger-plaid-action").disabled).toBe(true);
  await press("Continue"); expect(app.element(".ledger-bank-progress").dataset.bankAttempt).toBeUndefined();
  await act(async () => app.element("dialog").dispatchEvent(new Event("cancel", { bubbles: true, cancelable: true })));
  expect(document.activeElement?.getAttribute("aria-label")).toBe("Bank connection status");
  await app.waitFor(() => expect(app.element(".ledger-bank-status").textContent).toContain("No bank account connected"));
  expect(app.element(".ledger-bank-status").dataset.bankLastAttempt).toBeUndefined();
  await app.choose('[aria-label="Bookkeeping scenario"]', "read-error");
  await app.waitFor(() => expect(app.element(".ledger-bank-status").textContent).toContain("Unable to load"));
  expect(app.element<HTMLButtonElement>(".ledger-bank-card button").disabled).toBe(true);
  await press("Retry bank status"); await app.waitFor(() => expect(document.activeElement?.textContent).toBe("Connect Account"));
  await press("Connect Account"); await app.click('[aria-label="Close dialog"]');
  expect(document.activeElement?.getAttribute("aria-label")).toBe("Bank connection status");
  await app.choose('[aria-label="Bookkeeping scenario"]', "denied");
  await app.waitFor(() => expect(app.element(".ledger-bank-status").textContent).toContain("unavailable"));
  expect(app.element<HTMLButtonElement>(".ledger-bank-card button").disabled).toBe(true);
  expect(document.querySelector("dialog")).toBeNull(); expect(app.element(".ledger-bank-status").dataset.bankLastAttempt).toBeUndefined();
});
