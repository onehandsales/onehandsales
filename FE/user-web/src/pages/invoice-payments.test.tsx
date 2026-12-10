import { readFileSync } from "node:fs";
import { act } from "react";
import { expect, it } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "@/app/router/router";
const app = setupPreviewApp("/app/invoices");
// 기능 : 결제 안내만 닫고 같은 연결·카드 상태·모달과 논리적인 초점 위치를 유지한다.
it("G56 dismisses connection and toggle notices without closing the payment dialog", async () => {
  await clickText("Edit Payment Methods"); await app.settle(); await connect();
  expect(document.activeElement).toBe(app.element('[role="switch"]'));
  const connectionId = app.element(".payment-methods-body").dataset.connectionId;
  await app.click('[aria-label="Dismiss payment notification"]');
  expect(document.querySelector(".payment-notice")).toBeNull(); expect(document.querySelectorAll("dialog[open]")).toHaveLength(1); expect(document.activeElement).toBe(app.element('[role="switch"]'));
  await app.click('[role="switch"]'); await app.settle(); await app.click('[aria-label="Dismiss payment notification"]');
  expect(document.querySelector(".payment-notice")).toBeNull(); expect(app.element('[role="switch"]').getAttribute("aria-checked")).toBe("false"); expect(app.element(".payment-methods-body").dataset.connectionId).toBe(connectionId);
});
// 기능 : 이름으로 표시된 실제 버튼을 클릭한다.
async function clickText(text: string) { const button = [...document.querySelectorAll<HTMLButtonElement>(".invoice-workspace button, .payment-methods-dialog button")].find(value => value.textContent?.trim() === text); if (!button) throw new Error(`Missing ${text}`); await act(async () => button.click()); }
// 기능 : 가상 두 인증 단계를 거쳐 저장 결과를 기다린다.
async function connect() { await clickText("Connect to Stripe"); await app.settle(); await app.choose('[aria-label="Bonsai demo code"]', "123456"); await clickText("Verify code"); await app.settle(650); await app.choose('[aria-label="Stripe demo code"]', "654321"); await clickText("Verify code"); await app.settle(650); }
// 기능 : 연결·Off·On·재진입이 동일 ID와 원래 청구서 금액을 유지하는지 확인한다.
it("G56 connects locally, retains ID and Dashboard on Off, then returns to unchanged invoices", async () => {
  const before = app.element(".invoice-table tbody").textContent; const id = app.element("[data-invoice-id]").dataset.invoiceId; await clickText("Edit Payment Methods"); await app.settle(); await connect(); expect(document.querySelectorAll("dialog[open]")).toHaveLength(1); const connectionId = app.element(".payment-methods-body").dataset.connectionId; expect(connectionId).toBe("studio-a:stripe-connection"); expect(app.element('[role="switch"]').getAttribute("aria-checked")).toBe("true");
  await app.click('[role="switch"]'); await app.settle(); expect(app.element('[role="switch"]').getAttribute("aria-checked")).toBe("false"); expect(app.element(".payment-dashboard").textContent).toContain("Stripe Dashboard"); await clickText("Stripe Dashboard"); expect(router.state.location.pathname).toBe("/app/invoices"); expect(app.element(".payment-notice").textContent).toContain("currently unavailable"); await app.click('[aria-label="Close dialog"]'); expect(app.element(".invoice-table tbody").textContent).toBe(before); expect(app.element("[data-invoice-id]").dataset.invoiceId).toBe(id); expect(document.querySelector(".invoice-payment-banner")).toBeNull();
  await clickText("Edit Payment Methods"); await app.settle(); expect(app.element(".payment-methods-body").dataset.connectionId).toBe(connectionId); expect(app.element('[role="switch"]').getAttribute("aria-checked")).toBe("false"); await app.click('[role="switch"]'); await app.settle(); expect(app.element('[role="switch"]').getAttribute("aria-checked")).toBe("true");
});
// 기능 : 실패한 시작은 최초 계정을 유지하고 콜백 재시도는 연결을 한 번만 저장한다.
it("G56 retries initial account and callback failures without duplicate connections", async () => {
  await clickText("Edit Payment Methods"); await app.settle(); await app.choose('[aria-label="Payment scenario"]', "connect-error"); await app.settle(); await clickText("Connect to Stripe"); await app.settle(); expect(app.element('[role="alert"]').textContent).toContain("Unable to start the connection"); expect(document.querySelector('[aria-label="Fictional Stripe account"]')).toBeNull(); await clickText("Connect to Stripe"); await app.settle(); await app.choose('[aria-label="Bonsai demo code"]', "000000"); await clickText("Verify code"); await app.settle(); expect(app.element('[role="alert"]').textContent).toContain("Incorrect verification code"); await app.click('[aria-label="Close dialog"]');
  await clickText("Edit Payment Methods"); await app.settle(); await app.choose('[aria-label="Payment scenario"]', "callback-error"); await app.settle(); await connect(); expect(app.element('[role="alert"]').textContent).toContain("Unable to finish the connection"); await act(async () => { const button = [...document.querySelectorAll<HTMLButtonElement>("button")].find(value => value.textContent === "Retry")!; button.click(); button.click(); }); await app.settle(650); expect(app.element(".payment-methods-body").dataset.connectionId).toBe("studio-a:stripe-connection"); expect(document.querySelectorAll('[role="switch"]')).toHaveLength(1);
});
// 기능 : 카드 변경 실패·재시도와 이력 왕복의 인증 초안 폐기를 확인한다.
it("G56 preserves saved toggle on failure and discards verification on history travel", async () => {
  await app.navigate("/app/invoices?q=1001&external=keep#list"); await app.settle(); await clickText("Edit Payment Methods"); await app.settle(); await connect(); await app.choose('[aria-label="Payment scenario"]', "toggle-error"); await app.settle(); await app.click('[role="switch"]'); await app.settle(); expect(app.element('[role="alert"]').textContent).toContain("unchanged"); expect(app.element('[role="switch"]').getAttribute("aria-checked")).toBe("true"); await app.click('[role="switch"]'); await app.settle(); expect(app.element('[role="switch"]').getAttribute("aria-checked")).toBe("false"); expect(document.querySelector('[aria-label="Digit 1"]')).toBeNull(); await act(async () => router.navigate(-1)); await app.settle(); expect(document.querySelector("dialog[open]")).toBeNull(); expect(router.state.location.search).toContain("external=keep"); await act(async () => router.navigate(1)); await app.settle(); expect(document.querySelector('.payment-bonsai-page [aria-label="Digit 1"]')).toBeNull(); expect(app.element('[role="switch"]').getAttribute("aria-checked")).toBe("false");
});
// 기능 : 실제 입력 없는 가상 코드 선택에서도 IME 제출·느린 시작 취소를 검증한다.
it("G56 blocks composing submissions and cancels an unfinished local connection", async () => {
  await clickText("Edit Payment Methods"); await app.settle(); await clickText("Connect to Stripe"); await app.settle(); await app.choose('[aria-label="Bonsai demo code"]', "123456"); await act(async () => app.element('.payment-bonsai-page [aria-label="Digit 1"]').dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }))); await clickText("Verify code"); await app.settle(650); expect(document.querySelector('.payment-stripe-page [aria-label="Digit 1"]')).toBeNull(); await app.click('[aria-label="Close dialog"]'); await clickText("Edit Payment Methods"); await app.settle(); await app.choose('[aria-label="Payment scenario"]', "slow"); await app.settle(1700); await clickText("Connect to Stripe"); await app.click('[aria-label="Close dialog"]'); await app.settle(1700); await clickText("Edit Payment Methods"); await app.settle(1700); expect(app.element(".payment-methods-body").dataset.connectionId).toBeUndefined(); expect(document.querySelector('[role="switch"]')).toBeNull();
});
// 기능 : 오류·권한·만료 복구와 다른 계정으로 재진입할 때의 대상 보존을 검증한다.
it("G56 distinguishes denied, read failure and expired codes and retains the connected account", async () => {
  await clickText("Edit Payment Methods"); await app.settle(); await app.choose('[aria-label="Payment scenario"]', "read-error"); await app.settle(); expect(app.element('.payment-methods-body [role="alert"]').textContent).toContain("Unable to load"); await clickText("Retry loading payment methods"); await app.settle(); await app.choose('[aria-label="Payment scenario"]', "denied"); await app.settle(); expect(app.element('.payment-methods-body [role="alert"]').textContent).toContain("unavailable"); expect(document.querySelector("[data-payment-connect]")).toBeNull();
  await app.choose('[aria-label="Payment scenario"]', "expired"); await app.settle(); await clickText("Connect to Stripe"); await app.settle(1100); await clickText("Resend code"); await app.settle(); await app.choose('[aria-label="Bonsai demo code"]', "123456"); await clickText("Verify code"); await app.settle(650); await app.choose('[aria-label="Stripe demo code"]', "654321"); await clickText("Verify code"); await app.settle(650); expect(app.element(".payment-methods-body").dataset.accountId).toBe("stripe-demo-a"); await app.click('[aria-label="Close dialog"]'); await clickText("Edit Payment Methods"); await app.settle(); expect(app.element(".payment-methods-body").dataset.accountId).toBe("stripe-demo-a");
});
// 기능 : 기본값·표현·연결·카드 변경과 취소 후 원래 조회 문맥/저장값을 함께 재조회한다.
it("G55–G56 completes the connected UI journey while preserving query and raw amounts", async () => {
  await app.navigate("/app/invoices?q=1001&external=keep#saved"); await app.settle(); const rowId = app.element("[data-invoice-id]").dataset.invoiceId;
  await clickText("Default Values"); await app.input("#invoice-taxRate", "5.0"); await app.input("#invoice-lateFee", "10.0"); await clickText("Save Changes"); await app.settle(); await clickText("Invoices"); await clickText("Settings"); await clickText("Foundation"); await app.click('input[name="tipping"]'); await clickText("Save Changes"); await app.settle(); await clickText("Edit Payment Methods"); await app.settle(); await connect(); await app.click('[role="switch"]'); await app.settle(); await app.click('[aria-label="Close dialog"]');
  expect(router.state.location.search).toBe("?q=1001&external=keep"); expect(router.state.location.hash).toBe("#saved"); expect(app.element("[data-invoice-id]").dataset.invoiceId).toBe(rowId); expect(app.element(".invoice-table tbody").textContent).toContain("$0.00");
  await clickText("Default Values"); expect(app.element<HTMLInputElement>("#invoice-taxRate").value).toBe("5.0"); expect(app.element<HTMLInputElement>("#invoice-lateFee").value).toBe("10.0"); await clickText("Settings"); expect(app.element(".invoice-demo-foundation")).toBeTruthy(); expect(app.element<HTMLInputElement>('input[name="tipping"]').checked).toBe(true); await app.click('input[name="tipping"]'); await clickText("Close"); await clickText("Settings"); expect(app.element<HTMLInputElement>('input[name="tipping"]').checked).toBe(true); await clickText("Close");
});
// 기능 : 토글 저장과 재조회 사이에 이전 값으로 다시 제출하지 못하도록 잠금 수명을 검증한다.
it("G56 locks the switch until the saved connection has been reread", async () => {
  await clickText("Edit Payment Methods"); await app.settle(); await connect(); await app.choose('[aria-label="Payment scenario"]', "slow"); await app.settle(1700); await app.click('[role="switch"]'); await app.settle(1700); const toggle = app.element<HTMLButtonElement>('[role="switch"]'); expect(toggle.disabled).toBe(true); await app.click('[role="switch"]'); await app.settle(1700); expect(app.element('[role="switch"]').getAttribute("aria-checked")).toBe("false"); expect(app.element<HTMLButtonElement>('[role="switch"]').disabled).toBe(false); expect(document.querySelector('.payment-methods-body [role="alert"]')).toBeNull();
});
// 기능 : 공통 모달의 가운데 이동 스타일이 전체화면 설정·인증을 화면 밖으로 밀지 않는지 계산 CSS로 확인한다.
it("G55–G56 removes inherited translation from full viewport dialogs and preserves primary colors", async () => {
  const global = readFileSync("src/styles/global.css", "utf8"); const style = document.createElement("style"); style.textContent = [global.match(/\.dialog \{[^}]+\}/)?.[0], global.match(/\.dialog__surface \{[^}]+\}/)?.[0], readFileSync("src/styles/invoices.css", "utf8")].join("\n"); document.head.append(style);
  try { await clickText("Settings"); expect(getComputedStyle(app.element("dialog")).transform).toBe("none"); expect(getComputedStyle(app.element("dialog")).overflow).toBe("auto"); const primary = getComputedStyle(app.element('.invoice-settings-dialog [type="submit"]')); expect(primary.backgroundColor).toBe("rgb(84, 169, 38)"); expect(primary.color).toBe("rgb(255, 255, 255)"); await clickText("Close"); await clickText("Edit Payment Methods"); await app.settle(); await clickText("Connect to Stripe"); await app.settle(); expect(getComputedStyle(app.element("dialog")).transform).toBe("none"); expect(getComputedStyle(app.element("dialog")).overflow).toBe("auto"); await app.choose('[aria-label="Bonsai demo code"]', "123456"); await clickText("Verify code"); await app.settle(650); await app.choose('[aria-label="Stripe demo code"]', "654321"); await clickText("Verify code"); await app.settle(650); expect(getComputedStyle(app.element(".payment-notice")).position).toBe("fixed"); }
  finally { style.remove(); }
});

// 기능 : 비동기 인증 단계가 끝난 뒤 활성화된 첫 코드 입력으로 초점을 연결한다.
it("focuses the first enabled verification digit after each payment step", async () => {
  await clickText("Edit Payment Methods"); await app.settle();
  await clickText("Connect to Stripe");
  await app.waitFor(() => expect(document.activeElement).toBe(app.element('.payment-bonsai-page input[autocomplete="one-time-code"]')));
  await app.choose('[aria-label="Bonsai demo code"]', "123456");
  await act(async () => app.element('.payment-bonsai-page button[type="submit"]').focus());
  await clickText("Verify code");
  await app.waitFor(() => {
    const input = app.element<HTMLInputElement>('.payment-stripe-page input[autocomplete="one-time-code"]');
    expect(input.disabled).toBe(false); expect(document.activeElement).toBe(input);
  });
  await app.choose('[aria-label="Stripe demo code"]', "654321"); await clickText("Verify code");
  await app.waitFor(() => expect(app.element('[role="switch"]').getAttribute("aria-checked")).toBe("true"));
});
