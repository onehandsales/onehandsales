import { act } from "react";
import { expect, it } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "./router";
const app = setupPreviewApp("/app/invoices?outside=keep#section");
// 기능 : 실제 버튼과 선택지 조회 완료를 기다려 고정 지연을 저장·입력 준비 완료로 오인하지 않는다.
async function clickText(text: string) {
  await app.waitFor(() => {
    const node = [...document.querySelectorAll<HTMLButtonElement>("button")].find(item => item.textContent?.trim() === text);
    expect(node).toBeTruthy(); expect(node!.disabled).toBe(false);
  });
  await act(async () => [...document.querySelectorAll<HTMLButtonElement>("button")].find(item => item.textContent?.trim() === text)!.click());
  if (text === "New Invoice") await app.waitFor(() => expect(document.querySelector('[aria-label="Invoice client"]')).not.toBeNull());
}
// 기능 : 입력 취소·같은 선택·실패 재시도·중복 클릭·목록과 프로젝트 연결을 실제 라우터로 검증한다.
it("G57 preserves selected IDs, creates only on confirmation and returns the same document", async () => {
  await clickText("New Invoice"); await app.choose('[aria-label="Invoice client"]', "studio-a:client-doe"); await app.choose('[aria-label="Invoice project"]', "studio-a:team-project-2"); await app.choose('[aria-label="Invoice Type"]', "subscription"); await app.choose('[aria-label="Invoice Until"]', "date"); await app.input('[aria-label="Repeat until"]', "2027-03-21");
  await app.choose('[aria-label="Invoice client"]', "studio-a:client-doe"); expect(app.element<HTMLInputElement>('[aria-label="Repeat until"]').value).toBe("2027-03-21"); expect(app.element<HTMLSelectElement>('[aria-label="Invoice project"]').value).toBe("studio-a:team-project-2");
  await app.click('[aria-label="Close dialog"]'); expect(document.querySelectorAll('[data-invoice-id]')).toHaveLength(1);
  await app.choose('[aria-label="Invoice scenario"]', "write-error"); await app.settle(); await clickText("New Invoice"); await app.choose('[aria-label="Invoice client"]', "studio-a:client-doe"); await app.choose('[aria-label="Invoice project"]', "studio-a:team-project-2");
  await clickText("Create Invoice"); await app.waitFor(() => expect(document.body.textContent).toContain("Your inputs are preserved")); await clickText("Create Invoice"); await app.waitFor(() => expect(document.querySelector(".invoice-document")).not.toBeNull());
  const id = app.element(".invoice-document").dataset.invoiceId; expect(id).toContain(":invoice-created-"); expect(router.state.location.search).toContain("outside=keep"); expect(router.state.location.hash).toBe("#section"); expect(document.body.textContent).toContain("Drafted");
  await clickText("‹ Invoices"); await app.waitFor(() => expect(document.querySelector(`[data-invoice-id="${id}"]`)).not.toBeNull());
  await app.navigate("/app/projects/studio-a%3Ateam-project-2?tab=Invoices"); await app.waitFor(() => expect(document.querySelector(`.project-invoices [data-invoice-id="${id}"]`)).not.toBeNull());
});
// 기능 : 이력 이동으로 오래된 모달 초안을 폐기하고 IME 조합 중 제출을 차단한다.
it("G57 discards modal drafts on history navigation and blocks composing submit", async () => {
  await clickText("New Invoice"); await app.choose('[aria-label="Invoice Type"]', "subscription"); await app.choose('[aria-label="Repeat schedule"]', "1:months"); expect(app.element<HTMLSelectElement>('[aria-label="Repeat schedule"]').value).toBe("1:months");
  await act(async () => { const form = app.element(".invoice-create-dialog form"); form.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })); form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); }); await app.settle(); expect(document.querySelector(".invoice-document")).toBeNull();
  await act(async () => router.navigate(-1)); expect(document.querySelector(".invoice-create-dialog")).toBeNull(); await act(async () => router.navigate(1)); await app.waitFor(() => expect(app.element<HTMLSelectElement>('[aria-label="Invoice Type"]').value).toBe("single"));
});
// 기능 : 기존 slow 시나리오에서도 선택지의 실제 조회 완료 후 같은 고객 ID를 선택한다.
it("G84 waits for invoice choices in the supported slow scenario", async () => {
  await app.choose('[aria-label="Invoice scenario"]', "slow");
  await clickText("New Invoice");
  await app.choose('[aria-label="Invoice client"]', "studio-a:client-doe");
  expect(app.element<HTMLSelectElement>('[aria-label="Invoice client"]').value).toBe("studio-a:client-doe");
  await app.click('[aria-label="Close dialog"]');
  expect(document.querySelector(".invoice-create-dialog")).toBeNull();
});
