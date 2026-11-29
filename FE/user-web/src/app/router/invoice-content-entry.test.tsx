import { act } from "react";
import { expect, it } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
const app = setupPreviewApp("/app/invoices");
// 기능 : 실제 표시 버튼을 실행하고 목 지연을 기다린다.
async function clickText(text: string) { await act(async () => { const node = [...document.querySelectorAll<HTMLButtonElement>("button")].find(item => (item.getAttribute("aria-label") ?? item.textContent?.trim()) === text); if (!node) throw new Error(`Missing button ${text}`); node.click(); }); await app.settle(); }
// 기능 : 항목 초안 취소·빈 이름 오류·서비스 복사·조합 차단·저장 ID 재진입을 검증한다.
it("G58 keeps item edits local until Save and preserves service copies on reentry", async () => {
  await clickText("New Invoice"); await app.choose('[aria-label="Invoice client"]', "studio-a:client-doe"); await app.choose('[aria-label="Invoice project"]', "studio-a:team-project-2"); await clickText("Create Invoice"); await app.waitFor(() => expect(document.querySelector(".invoice-document")).not.toBeNull());
  const id = app.element(".invoice-document").dataset.invoiceId!; await clickText("+ Add New Row"); await clickText("Save Changes"); expect(document.body.textContent).toContain("Enter an item name"); await app.input('[aria-label="Item 1 name"]', "Flyer"); expect(app.element(".invoice-service-option small").textContent).toContain("Design, layout and copy"); await clickText("Use Flyer Design — $50.00"); expect(app.element<HTMLInputElement>('[aria-label="Item 1 price"]').value).toBe("50.00");
  await act(async () => { const form = app.element(".invoice-document form"); form.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })); form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); }); await app.settle(); expect(document.body.textContent).not.toContain("Invoice changes saved locally");
  await clickText("Cancel changes"); expect(document.querySelector('[aria-label="Item 1 name"]')).toBeNull(); await clickText("+ Add New Row"); await app.input('[aria-label="Item 1 name"]', "Flyer"); await clickText("Use Flyer Design — $50.00"); await clickText("Save Changes"); expect(document.body.textContent).toContain("Invoice changes saved locally"); const itemId = app.element("[data-item-id]").dataset.itemId;
  await clickText("‹ Invoices"); await app.navigate(`/app/invoices/${encodeURIComponent(id)}`); await app.waitFor(() => expect(document.querySelector(".invoice-document")).not.toBeNull()); expect(app.element("[data-item-id]").dataset.itemId).toBe(itemId); expect(app.element<HTMLInputElement>('[aria-label="Item 1 price"]').value).toBe("50.00");
});

// 기능 : 잘못된 로컬 파일과 문서 취소가 저장된 첨부 ID·파일을 삭제하지 않는지 검증한다.
it("G58 preserves saved attachments on invalid file selection and clears errors on draft cancel", async () => {
  await clickText("New Invoice"); await app.choose('[aria-label="Invoice client"]', "studio-a:client-doe"); await app.choose('[aria-label="Invoice project"]', "studio-a:team-project-2"); await clickText("Create Invoice"); await app.waitFor(() => expect(document.querySelector(".invoice-document")).not.toBeNull());
  // 기능 : 파일 입력을 메모리 File로 구동하고 실제 파일을 생성하지 않는다.
  async function chooseFile(file: File) { await act(async () => { const input = app.element<HTMLInputElement>('[aria-label="Invoice attachment"]'); Object.defineProperty(input, "files", { configurable: true, value: [file] }); input.dispatchEvent(new Event("change", { bubbles: true })); }); }
  await chooseFile(new File(["local"], "saved.txt", { type: "text/plain" })); await clickText("Save Changes"); expect(document.body.textContent).toContain("saved.txt"); await chooseFile(new File(["bad"], "bad.exe", { type: "application/octet-stream" })); expect(document.body.textContent).toContain("supported local file type"); await clickText("Cancel changes"); expect(document.body.textContent).not.toContain("supported local file type"); expect(document.body.textContent).toContain("saved.txt");
});
