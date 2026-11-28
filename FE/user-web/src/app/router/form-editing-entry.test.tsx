import { act } from "react";
import { expect, it } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "./router";
const app = setupPreviewApp("/app/forms?create=template&template=form-template%3Agraphic");
// 기능 : 같은 앱에서 폼을 생성하고 편집기 준비까지 기다린다.
async function create() { await app.click(".form-preview-toolbar .form-primary"); await app.waitFor(() => expect(document.querySelector(".form-edit-canvas")).not.toBeNull()); }
// 기능 : 입력 시나리오에서 표시 문구가 정확히 일치하는 버튼을 찾는다.
async function button(text: string) { const node = Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find(value => value.textContent?.trim() === text); if (!node) throw new Error(`Missing button: ${text}`); await act(async () => node.click()); }
// 기능 : 짧은 텍스트·날짜 추가 및 재정렬 후 목록과 재진입에서 ID·개수를 확인한다.
it("G45 edits and reorders questions without changing IDs or counting contact fields", async () => {
  await create(); const path = router.state.location.pathname; const formId = document.querySelector("[data-form-id]")!.getAttribute("data-form-id");
  await app.click('.form-element-buttons button:first-child'); await app.input('.form-question-editor:last-of-type .form-question-title', "Same title");
  const first = document.querySelector(".form-question-editor:last-of-type")!.getAttribute("data-question-id");
  await app.click('.form-element-buttons button:nth-child(6)'); await app.input('.form-question-editor:last-of-type .form-question-title', "Same title");
  const second = document.querySelector(".form-question-editor:last-of-type")!.getAttribute("data-question-id"); expect(first).not.toBe(second);
  expect(app.element<HTMLButtonElement>('.form-question-editor:first-of-type [aria-label^="Move up"]').disabled).toBe(true); expect(app.element<HTMLButtonElement>('.form-question-editor:last-of-type [aria-label^="Move down"]').disabled).toBe(true);
  await act(async () => app.element('.form-question-editor:last-of-type .form-question-title').dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", altKey: true, bubbles: true }))); expect(document.querySelectorAll(".form-question-editor")[9]!.getAttribute("data-question-id")).toBe(second); expect(document.activeElement?.id).toBe(`${second}:title`);
  await act(async () => { const save = app.element<HTMLButtonElement>('[form="form-content-editor"]'); save.click(); save.click(); }); await app.settle(); expect(document.querySelector(".form-save-status")?.textContent).toBe("Saved draft");
  await app.click(".form-editor-toolbar a"); await app.settle(); expect(document.querySelector(".forms-list article")?.textContent).toContain("11 Questions"); expect(document.querySelector(".forms-list article")?.textContent).toContain("0 Response"); expect(document.querySelector(".forms-list article")?.getAttribute("data-form-id")).toBe(formId);
  await app.navigate(path); await app.settle(); expect(document.querySelectorAll(".form-question-editor")[9]!.getAttribute("data-question-id")).toBe(second); expect(document.querySelectorAll(".form-question-editor")[10]!.getAttribute("data-question-id")).toBe(first);
});
// 기능 : 미리보기·취소·브라우저 이력 복귀가 저장되지 않은 입력을 남기지 않게 한다.
it("G45 discards cancelled and departed drafts and keeps preview Submit inert", async () => {
  await create(); await app.input('[aria-label="Form title"]', "Unsaved title"); await button("◉ Preview"); expect(document.querySelector(".form-preview-dialog h1")?.textContent).toBe("Unsaved title"); expect(app.element<HTMLButtonElement>(".form-preview-dialog .form-preview-submit").disabled).toBe(true); await app.click(".dialog__close"); await button("Cancel edits"); expect(app.element<HTMLInputElement>('[aria-label="Form title"]').value).toBe("Graphic Design Brief");
  await app.input('[aria-label="Form title"]', "History draft"); await app.click(".form-editor-toolbar a"); await act(async () => router.navigate(-1)); await app.settle(); expect(app.element<HTMLInputElement>('[aria-label="Form title"]').value).toBe("Graphic Design Brief");
  await app.click('.form-question-editor:last-of-type [aria-label^="Delete:"]'); expect(document.querySelectorAll(".form-question-editor")).toHaveLength(8); await button("Cancel edits"); expect(document.querySelectorAll(".form-question-editor")).toHaveLength(9);
});
// 기능 : 같은 ID의 선택지를 편집하고 잘못된 정의와 IME 제출을 저장하지 않는다.
it("G45 validates empty titles/options and blocks IME submission while retaining choice IDs", async () => {
  await create(); const optionId = document.querySelector("[data-option-id]")!.getAttribute("data-option-id");
  await app.input('.form-option-editor input', "Renamed option"); await app.input('[aria-label="Form title"]', " "); await button("Save form"); expect(document.querySelector('[role="alert"]')?.textContent).toContain("form title");
  await app.input('[aria-label="Form title"]', "한글 폼"); await act(async () => { app.element('[aria-label="Form title"]').dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })); }); await button("Save form"); await app.settle(); expect(document.querySelector(".form-save-status")?.textContent).toBe("Unsaved changes");
  await act(async () => app.element('[aria-label="Form title"]').dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }))); await button("Save form"); await app.settle(); expect(document.querySelector(".form-save-status")?.textContent).toBe("Saved draft");
  await app.click('.form-question-editor:nth-of-type(4) [aria-label^="Settings"]'); await app.click('.form-question-editor:nth-of-type(4) .form-check input'); await button("Save form"); await app.settle();
  await app.click(".form-editor-toolbar a"); await app.settle(); await app.click(".forms-list article a"); await app.settle(); expect(document.querySelector("[data-option-id]")!.getAttribute("data-option-id")).toBe(optionId); expect(app.element<HTMLInputElement>('.form-option-editor input').value).toBe("Renamed option");
});
// 기능 : 저장 실패·재시도·느린 저장 중 이탈과 권한 전환 결과를 실제 목록과 비교한다.
it("G45 retries one failed save and cancels delayed writes when leaving", async () => {
  await create(); await app.choose('[aria-label="Form scenario"]', "write-error"); await app.settle(); await app.input('[aria-label="Form title"]', "Retry title"); await button("Save form"); await app.settle(); expect(document.querySelector('[role="alert"]')?.textContent).toContain("draft is preserved"); await button("Save form"); await app.settle(); expect(document.querySelector(".form-save-status")?.textContent).toBe("Saved draft");
  await app.choose('[aria-label="Form scenario"]', "slow"); await app.settle(1600); await app.input('[aria-label="Form title"]', "Must not save"); await button("Save form"); await app.click(".form-editor-toolbar a"); await app.settle(1700); expect(document.querySelector(".forms-list article")?.textContent).toContain("Retry title"); expect(document.querySelector(".forms-list article")?.textContent).not.toContain("Must not save");
  await app.choose('[aria-label="Form scenario"]', "denied"); expect(document.querySelectorAll(".forms-list article")).toHaveLength(0);
}, 12000);

// 기능 : 파일 선택은 로컬 File 값과 change 이벤트만 전달하고 업로드나 파일 저장은 하지 않는다.
async function chooseDownload(file: File) {
  await act(async () => { const node = app.element<HTMLInputElement>('.form-question-editor:last-of-type input[type="file"]'); Object.defineProperty(node, "files", { configurable: true, value: [file] }); node.dispatchEvent(new Event("change", { bubbles: true })); });
}
// 기능 : 편집 취소는 질문의 잘못된 첨부 오류를 폐기하되 저장된 질문 ID와 파일을 유지한다.
it("G45 clears rejected download errors when cancelling edits and preserves the saved attachment", async () => {
  await create(); await app.click('.form-element-buttons button:nth-child(8)');
  await app.input('.form-question-editor:last-of-type .form-question-title', "Saved download");
  await chooseDownload(new File(["local"], "saved.txt", { type: "text/plain" })); await button("Save form"); await app.settle();
  const id = app.element('.form-question-editor:last-of-type').getAttribute("data-question-id");
  await app.input('.form-question-editor:last-of-type .form-question-title', "Discard title");
  await chooseDownload(new File(["invalid"], "bad.svg", { type: "image/svg+xml" }));
  expect(document.querySelector('.form-question-editor:last-of-type [role="alert"]')?.textContent).toContain("Choose a PDF");
  await button("Cancel edits");
  expect(document.querySelector('.form-question-editor:last-of-type [role="alert"]')).toBeNull();
  expect(app.element('.form-question-editor:last-of-type').getAttribute("data-question-id")).toBe(id);
  expect(app.element<HTMLInputElement>('.form-question-editor:last-of-type .form-question-title').value).toBe("Saved download");
  expect(document.querySelector('.form-question-editor:last-of-type')?.textContent).toContain("saved.txt");
});
