import { act } from "react";
import { expect, it } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "./router";
const app = setupPreviewApp("/app/forms?create=template&template=form-template%3Agraphic");
// 기능 : 실제 앱 폼 생성 후 해당 편집기에 진입한다.
async function create() { await app.click(".form-preview-toolbar .form-primary"); await app.waitFor(() => expect(document.querySelector(".form-edit-canvas")).not.toBeNull()); }
// 기능 : 표시 문구에 맞는 버튼 클릭을 재현한다.
async function button(text: string) { const node = Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find(value => value.textContent?.trim() === text && !value.closest("[hidden]")); if (!node) throw new Error(`Missing button: ${text}`); await act(async () => node.click()); }
// 기능 : 색 취소가 다른 설정을 보존하고 잘못된 설정 저장을 실제로 거부하는지 확인한다.
it("G46 validates settings, cancels only the selected color and persists saved style", async () => {
  await create(); await button("Settings"); await app.click('.form-settings-fields input[role="switch"]');
  await app.click('[aria-label="Choose Text Color"]'); await app.input('[aria-label="Text Color HEX"]', "#ff0000"); await button("Cancel color"); expect(app.element<HTMLInputElement>('.form-settings-fields input[role="switch"]').checked).toBe(false);
  await app.click('[aria-label="Choose Text Color"]'); await app.input('[aria-label="Text Color HEX"]', "invalid"); await button("Apply color"); await button("Save settings"); expect(document.querySelector(".form-error")?.textContent).toContain("valid HEX");
  await app.click('[aria-label="Choose Text Color"]'); await app.input('[aria-label="Text Color HEX"]', "#12345600"); await button("Apply color"); await button("Save settings"); await app.settle(); expect(document.querySelector(".form-save-status")?.textContent).toBe("Settings saved"); expect(document.querySelector(".form-publication-status")?.textContent).toBe("Not published");
  await app.waitFor(() => expect(app.element(".form-editor-toolbar a").getAttribute("aria-disabled")).not.toBe("true"));
  await app.click(".form-editor-toolbar a");
  await app.waitFor(() => expect(app.element(".forms-list article a").getAttribute("aria-disabled")).not.toBe("true"));
  await app.click(".forms-list article a"); await app.settle(); await button("Settings"); expect(app.element<HTMLInputElement>('.form-settings-fields input[role="switch"]').checked).toBe(false); expect(app.element<HTMLElement>(".form-styled-document").style.getPropertyValue("--form-text")).toBe("#12345600");
});
// 기능 : 게시 확인 취소·중복 확정과 후속 저장은 응답 생성이나 자동 재게시로 이어지지 않는다.
it("G46 separates publication from saving and keeps response counts at zero", async () => {
  await create(); const id = document.querySelector("[data-form-id]")!.getAttribute("data-form-id"); await button("Publish form"); await button("Cancel publication"); expect(document.querySelector(".form-publication-status")?.textContent).toBe("Not published");
  await button("Publish form"); await act(async () => { const node = app.element<HTMLButtonElement>(".form-publish-dialog .form-primary"); node.click(); node.click(); }); await app.settle(); expect(document.querySelector(".form-publication-status")?.textContent).toBe("Published version 1");
  await app.input('[aria-label="Form title"]', "Saved after publication"); await button("Save form"); await app.settle(); expect(document.querySelector(".form-publication-status")?.textContent).toContain("Saved changes are not published");
  await app.click('.form-editor-toolbar a:nth-of-type(2)'); await app.settle(); expect(document.body.textContent).toContain("You have no responses yet"); expect(document.querySelector("[data-form-id]")!.getAttribute("data-form-id")).toBe(id); await app.click(".form-editor-toolbar a"); await app.settle(); expect(document.querySelector(".forms-list article")?.textContent).toContain("0 Response");
});
// 기능 : 원본 0/2 표본·조회 실패·무결과·잘못된 URL·이력 전환을 구분한다.
it("G46 lists actual sample IDs and restores response query from history", async () => {
  await app.click(".dialog__close"); await app.waitFor(() => expect(Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find(node => node.textContent === "Load recorded 0 / 2 response samples")?.disabled).toBe(false)); await button("Load recorded 0 / 2 response samples"); await app.settle(); expect(document.querySelectorAll(".forms-list article")).toHaveLength(2);
  await app.click('.forms-list article:last-child .form-response-count'); await app.settle(); const ids = Array.from(document.querySelectorAll("[data-response-id]")).map(node => node.getAttribute("data-response-id")); expect(ids).toHaveLength(2);
  await app.input('.form-response-search input', "no match"); await app.waitFor(() => expect(document.body.textContent).toContain("No responses match")); await app.navigate("/app/forms"); await act(async () => router.navigate(-1)); await app.settle(); expect(app.element<HTMLInputElement>(".form-response-search input").value).toBe("no match"); await button("Clear response search"); await app.waitFor(() => expect(Array.from(document.querySelectorAll("[data-response-id]")).map(node => node.getAttribute("data-response-id"))).toEqual(ids));
  await app.navigate(router.state.location.pathname + "?formView=responses&responseOrder=wrong&external=keep#point"); await app.settle(); await button("Reset response sort"); expect(window.location.search).not.toContain("wrong"); expect(window.location.search).toContain("external=keep"); expect(window.location.hash).toBe("#point");
  await app.choose('[aria-label="Form scenario"]', "read-error"); await app.settle(); expect(document.querySelectorAll("[data-response-id]")).toHaveLength(0); await button("Retry loading forms"); await app.settle(); expect(document.querySelectorAll("[data-response-id]")).toHaveLength(2);
});
// 기능 : 게시 실패 재시도와 설정 이탈이 이미 저장된 상태를 오염시키지 않게 한다.
it("G46 retries publication and discards settings drafts across navigation", async () => {
  await create(); await app.choose('[aria-label="Form scenario"]', "write-error"); await app.settle(); await button("Publish form"); await button("Confirm publication"); await app.settle(); expect(document.querySelector(".form-publish-dialog [role=alert]")?.textContent).toContain("preserved"); await button("Confirm publication"); await app.settle(); expect(document.querySelector(".form-publication-status")?.textContent).toBe("Published version 1");
  await button("Settings"); await app.click('.form-settings-fields input[role="switch"]'); await app.click(".form-editor-toolbar a"); await act(async () => router.navigate(-1)); await app.settle(); await button("Settings"); expect(app.element<HTMLInputElement>('.form-settings-fields input[role="switch"]').checked).toBe(true);
});
// 기능 : 설정 IME 제출과 확인창을 닫은 느린 게시는 저장·게시 성공으로 처리하지 않는다.
it("G46 blocks composing settings submissions and cancels a pending publication", async () => {
  await create(); await button("Settings"); await app.click('.form-settings-fields input[role="switch"]');
  await act(async () => app.element("#form-settings-editor").dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }))); await button("Save settings"); await app.settle(); expect(document.querySelector(".form-save-status")?.textContent).toBe("Unsaved changes");
  await act(async () => app.element("#form-settings-editor").dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }))); await button("Cancel settings"); expect(app.element<HTMLInputElement>('.form-settings-fields input[role="switch"]').checked).toBe(true);
  await app.choose('[aria-label="Form scenario"]', "slow"); await app.settle(1600); await button("Publish form"); await button("Confirm publication"); await button("Cancel publication"); await app.settle(1600); expect(document.querySelector(".form-publication-status")?.textContent).toBe("Not published");
}, 10000);
