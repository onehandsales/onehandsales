import { act } from "react";
import { expect, it, vi } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "./router";
const app = setupPreviewApp("/app/forms");
// 기능 : 원본 게시 표본의 빈 응답 화면에서 공유 모달에 진입한다.
async function open() { await button("Load recorded 0 / 2 response samples"); await app.settle(); await app.click(".forms-list article:first-of-type .form-response-count"); await app.settle(); await button("Share Your Form"); }
// 기능 : 실제 버튼 텍스트로 사용자 확정을 실행한다.
async function button(text: string) { const node = Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find(value => value.textContent?.trim() === text); if (!node) throw new Error(text); await act(async () => node.click()); }
// 기능 : 메시지의 네이티브 입력 이벤트를 재현한다.
async function message(value: string) { await act(async () => { const node = app.element<HTMLTextAreaElement>(".form-share-dialog form textarea"); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!.call(node, value); node.dispatchEvent(new Event("input", { bubbles: true })); }); }
// 기능 : 복사 거부·늦은 성공·탭 변경과 임베드의 같은 게시 폼 연결을 확인한다.
it("G47 isolates copy results and opens a headerless local published projection", async () => {
  await open(); const url = app.element<HTMLInputElement>('[aria-label="Public form link"]').value; const clipboard = { writeText: vi.fn().mockRejectedValue(new Error("denied")) }; Object.defineProperty(navigator, "clipboard", { configurable: true, value: clipboard }); await button("COPY THIS LINK"); expect(document.querySelector(".form-share-dialog [role=alert]")?.textContent).toContain("denied");
  let finish!: () => void; clipboard.writeText.mockImplementation(() => new Promise<void>(resolve => { finish = resolve; })); await button("COPY THIS LINK"); await button("Embed Code"); await act(async () => finish()); expect(document.querySelector(".form-share-dialog [role=status]")).toBeNull(); await app.click('.form-share-hide input'); expect(app.element<HTMLTextAreaElement>('[aria-label="Form embed code"]').value).toContain(`${url}?embed=true&amp;hideHeader=true`);
  await app.click(".form-share-dialog a"); await app.settle(); expect(window.location.pathname).toBe(new URL(url).pathname); expect(document.querySelector(".form-document h1")).toBeNull(); expect(document.querySelector(".forms-workspace")).toBeNull(); expect(document.body.textContent).not.toContain("janesmith1.mobbin"); await act(async () => router.navigate(-1)); await app.settle(); expect(document.querySelector(".form-share-dialog")).toBeNull();
});
// 기능 : 같은 고객 재선택·변경·IME·실패 재시도·중복 발송을 실제 폼 UI에서 검증한다.
it("G47 preserves same targets, blocks composing confirmation and retries one mock send", async () => {
  await open(); await button("Send Email"); await app.settle(); const selects = '.form-share-dialog form select'; const clientId = app.element<HTMLSelectElement>(selects).options[1]!.value; await app.choose(selects, clientId); const recipient = document.querySelectorAll<HTMLSelectElement>(selects)[2]!.options[1]!.value; await app.choose('.form-share-dialog form label:nth-child(3) select', recipient); await message("Hi Jane"); await app.choose(selects, clientId); expect(app.element<HTMLTextAreaElement>(".form-share-dialog form textarea").value).toBe("Hi Jane");
  await act(async () => app.element(".form-share-dialog form").dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }))); await button("Send form"); expect(document.querySelector(".form-share-confirm")).toBeNull(); await act(async () => app.element(".form-share-dialog form").dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }))); await button("Send form"); await button("Cancel mock send"); expect(app.element<HTMLTextAreaElement>(".form-share-dialog form textarea").value).toBe("Hi Jane");
  await app.click(".dialog__close"); await app.choose('[aria-label="Form scenario"]', "write-error"); await app.settle(); await button("Share Your Form"); await button("Send Email"); await app.settle(); await app.choose(selects, clientId); await app.choose('.form-share-dialog form label:nth-child(3) select', recipient); await message("Hi Jane"); await button("Send form"); await button("Confirm mock send"); await app.settle(700); expect(document.querySelector(".form-share-dialog [role=alert]")?.textContent).toContain("preserved");
  await act(async () => { const submit = app.element<HTMLButtonElement>(".form-share-dialog form .form-primary"); submit.click(); submit.click(); }); await app.settle(850); expect(document.querySelector(".form-share-dialog")).toBeNull(); expect(document.querySelector("[data-share-id]")?.textContent).toContain("No email was delivered"); expect(document.body.textContent).toContain("You have no responses yet");
}, 12000);
