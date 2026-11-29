import { act } from "react";
import { expect, it } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "./router";
const app = setupPreviewApp("/app/invoices");
// 기능 : 이전 저장 안내가 새 초안·검증 실패를 성공으로 보이게 하지 않고 닫기 후 입력으로 복귀하는지 확인한다.
it("G55 clears stale save feedback when editing and supports dismissing the current receipt", async () => {
  await clickText("Default Values"); await app.input("#invoice-taxRate", "5"); await clickText("Save Changes"); await app.settle();
  expect(app.element(".invoice-toast").dataset.settingsId).toBe("studio-a:invoice-defaults");
  await app.input("#invoice-taxRate", "-1");
  expect(document.querySelector(".invoice-toast")).toBeNull();
  await clickText("Save Changes"); await app.settle(); expect(app.element('[role="alert"]').textContent).toContain("0 to 100"); expect(document.querySelector(".invoice-toast")).toBeNull();
  await clickText("Cancel"); await clickText("Default Values"); expect(app.element<HTMLInputElement>("#invoice-taxRate").value).toBe("5");
  await clickText("Save Changes"); await app.settle(); await app.click('[aria-label="Dismiss invoice notification"]');
  expect(document.querySelector(".invoice-toast")).toBeNull(); expect(document.activeElement).toBe(app.element('.invoice-defaults [type="submit"]'));
});
// 기능 : 표시 이름으로 실제 청구서 제어를 클릭한다.
async function clickText(text: string) { const button = [...document.querySelectorAll<HTMLButtonElement>(".invoice-workspace button, .invoice-settings-dialog button")].find(item => item.textContent?.trim() === text); if (!button) throw new Error(`Missing ${text}`); await act(async () => button.click()); }
// 기능 : 저장 실패·입력 보존·중복 클릭·재진입과 기존 목록 금액을 검증한다.
it("G55 saves defaults once, retries and rereads the same settings ID", async () => {
  const id = app.element("[data-invoice-id]").dataset.invoiceId; await app.choose('[aria-label="Invoice scenario"]', "write-error"); await app.settle(); await clickText("Default Values"); await app.input("#invoice-lateFee", "10.0"); await app.input("#invoice-taxRate", "5.0"); await clickText("Save Changes"); await app.settle(); expect(app.element('[role="alert"]').textContent).toContain("preserved"); expect(app.element<HTMLInputElement>("#invoice-taxRate").value).toBe("5.0");
  await act(async () => { const button = app.element<HTMLButtonElement>('.invoice-defaults button[type="submit"]'); button.click(); button.click(); }); await app.settle(); expect(app.element(".invoice-toast").dataset.settingsId).toBe("studio-a:invoice-defaults"); await clickText("Invoices"); expect(app.element("[data-invoice-id]").dataset.invoiceId).toBe(id); expect(app.element(".invoice-table").textContent).toContain("$0.00"); await clickText("Default Values"); expect(app.element<HTMLInputElement>("#invoice-taxRate").value).toBe("5.0"); await app.input("#invoice-taxRate", "50"); await clickText("Cancel"); await clickText("Default Values"); expect(app.element<HTMLInputElement>("#invoice-taxRate").value).toBe("5.0");
});
// 기능 : 미리보기와 저장값·팁·기본값 경계를 재진입 결과로 확인한다.
it("G55 separates presentation drafts from saved Foundation and tipping", async () => {
  await clickText("Settings"); await clickText("▤Foundation"); expect(app.element(".invoice-demo-foundation")).toBeTruthy(); await app.click('input[name="tipping"]'); await clickText("Close"); await clickText("Settings"); expect(app.element(".invoice-demo-studio")).toBeTruthy(); expect(app.element<HTMLInputElement>('input[name="tipping"]').checked).toBe(false);
  await clickText("▤Foundation"); await app.click('input[name="tipping"]'); await clickText("Save Changes"); await app.settle(); expect(document.querySelector(".invoice-settings-dialog")).toBeNull(); expect(app.element(".invoice-table").textContent).toContain("$0.00"); await clickText("Settings"); expect(app.element(".invoice-demo-foundation")).toBeTruthy(); expect(app.element<HTMLInputElement>('input[name="tipping"]').checked).toBe(true);
});
// 기능 : 이력 왕복의 오래된 필터 초안과 잘못된 URL을 실제로 정리한다.
it("G55 retains URL context, search focus and discards filters on history travel", async () => {
  await app.navigate("/app/pending/invoices?bad=keep&view=invalid#part"); await app.settle(); await clickText("Reset invoice view"); expect(router.state.location.pathname).toBe("/app/invoices"); expect(router.state.location.search).toBe("?bad=keep"); expect(router.state.location.hash).toBe("#part");
  const input = app.element<HTMLInputElement>('[aria-label="Search invoices"]'); input.focus(); await app.input('[aria-label="Search invoices"]', "none"); expect(document.activeElement).toBe(input); expect(app.element('[role="status"]').textContent).toContain("No matching"); await clickText("Clear filters"); await clickText("Filters"); await app.choose('[aria-label="Invoice project filter"]', "studio-a:team-project-2"); await clickText("Default Values"); await act(async () => router.navigate(-1)); await app.settle(); expect(document.querySelector('[aria-label="Invoice project filter"]')).toBeNull();
});
// 기능 : IME·잘못된 입력·느린 저장 취소와 다른 workspace 초안 폐기를 검증한다.
it("G55 rejects invalid numbers, composing submissions and cancelled slow saves", async () => {
  await clickText("Default Values"); await app.input("#invoice-taxRate", "-1"); await clickText("Save Changes"); await app.settle(); expect(app.element('[role="alert"]').textContent).toContain("0 to 100"); await app.input("#invoice-taxRate", "7"); await act(async () => app.element("#invoice-taxRate").dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }))); await clickText("Save Changes"); await app.settle(); expect(document.querySelector(".invoice-toast")).toBeNull(); await act(async () => app.element("#invoice-taxRate").dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }))); await clickText("Cancel");
  await app.choose('[aria-label="Invoice scenario"]', "slow"); await app.settle(1700); await clickText("Default Values"); await app.input("#invoice-taxRate", "9"); await clickText("Save Changes"); await clickText("Cancel"); await app.settle(1700); await clickText("Default Values"); expect(app.element<HTMLInputElement>("#invoice-taxRate").value).toBe("0.0");
});
