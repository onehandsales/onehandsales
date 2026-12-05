import { readFileSync } from "node:fs";
import { act } from "react";
import { expect, it } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "@/app/router/router";
const app = setupPreviewApp("/app/scheduling");
// 기능 : 현재 제안서 조회가 준비되어 활성화된 버튼으로 실제 초점 복귀 대상을 준비한다.
async function clickText(text: string) { await app.waitFor(()=>{const row=Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find(row=>row.textContent?.trim()===text);expect(row).toBeDefined();expect(row!.disabled).toBe(false);}); const button = Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find(row => row.textContent?.trim() === text); if (!button) throw new Error(`Missing ${text}`); await act(async () => { button.focus(); button.click(); }); }
// 기능 : 실제 예약 유형 Finish와 제안서 생성 경로로 저장된 두 객체를 준비한다.
async function prepare() {
  await app.click(".scheduling-intro button"); await app.click(".calendar-providers button"); await app.click(".calendar-consent input[type=checkbox]"); await app.click(".calendar-consent .scheduling-primary"); await app.waitFor(() => expect(app.element(".scheduling-columns")).toBeTruthy());
  await app.click(".scheduling-columns .scheduling-primary"); await app.input('[aria-label="Event Name"]', "Consultation"); await app.input('[aria-label="Event Link"]', "consultation");
  for (let step = 0; step < 4; step++) { await app.click(".event-editor-actions [type=submit]"); await app.settle(100); }
  await app.waitFor(() => expect(app.element(".event-created")).toBeTruthy()); const eventId = app.element(".event-created").dataset.eventTypeId!;
  await app.navigate("/app/proposals?origin=automation#review"); await app.waitFor(() => expect(app.element(".proposal-introduction")).toBeTruthy()); await clickText("Create a Proposal"); await app.waitFor(()=>expect(document.querySelector(".proposal-catalog")).not.toBeNull()); await app.click('[aria-label="Preview Creative Design Brief"]'); await clickText("Use Template"); await app.choose('[aria-label="Proposal Client"]', "studio-a:client-doe"); await app.choose('[aria-label="Proposal Project"]', "studio-a:team-project-2"); await clickText("Create Proposal");
  await app.waitFor(() => expect(app.element(".proposal-editor-screen")).toBeTruthy()); return { eventId, path: router.state.location.pathname, proposalId: app.element(".proposal-editor-screen").dataset.proposalId! };
}
// 기능 : 저장된 설정이 준비된 뒤 하위 규칙 창을 연다.
async function openRule() { await clickText("↟ Automation"); await app.waitFor(() => expect(app.element(".automation-empty")).toBeTruthy()); await clickText("Create New Automation"); }
// 기능 : textarea에도 React의 네이티브 입력 변경을 전달한다.
async function message(value: string) { await act(async () => { const node = app.element<HTMLTextAreaElement>('[aria-label="Automation Message"]'); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!.call(node, value); node.dispatchEvent(new Event("input", { bubbles: true })); }); }
// 기능 : 상하위 저장·취소·재진입과 링크 조회가 동일 규칙·유형 ID 및 다른 문서 상태를 보존하는지 검증한다.
it("G54 separates child persistence from parent drafts and keeps IDs through public navigation", async () => {
  const { eventId, path, proposalId } = await prepare(); await clickText("↟ Automation"); await app.waitFor(() => expect(app.element(".automation-empty")).toBeTruthy()); await app.click(".automation-standard input"); await clickText("Create New Automation");
  await app.choose('[aria-label="Automation Event Type"]', eventId); await message("첫 줄\nSecond line"); await app.choose('[aria-label="Automation Event Type"]', eventId); expect(app.element<HTMLTextAreaElement>('[aria-label="Automation Message"]').value).toBe("첫 줄\nSecond line");
  const style = document.createElement("style"); style.textContent = readFileSync("src/styles/proposals.css", "utf8"); document.head.append(style);
  try { const primary = getComputedStyle(app.element(".automation-rule-dialog [type=submit]")); expect(primary.backgroundColor).toBe("rgb(81, 169, 38)"); expect(primary.color).toBe("rgb(255, 255, 255)"); } finally { style.remove(); }
  await act(async () => { const button = app.element<HTMLButtonElement>(".automation-rule-dialog [type=submit]"); button.click(); button.click(); }); await app.waitFor(() => expect(document.querySelector(".automation-dialog")).toBeNull());
  expect(document.activeElement?.textContent).toContain("Automation"); expect(app.element(".proposal-toast").textContent).toContain("nothing sent or booked");
  await clickText("↟ Automation"); expect(document.querySelector(".proposal-toast")).toBeNull(); await app.waitFor(() => expect(app.element(".automation-rules li")).toBeTruthy()); const id = app.element(".automation-rules li").dataset.ruleId!;
  expect(app.element(".automation-rules").children).toHaveLength(1); expect(app.element(".automation-rules li").dataset.eventTypeId).toBe(eventId); expect(app.element(".automation-message").textContent).toBe("첫 줄\nSecond line"); expect(app.element<HTMLInputElement>(".automation-standard input").checked).toBe(true);
  await app.click(".automation-standard input"); await clickText("Save Changes"); await app.waitFor(() => expect(document.querySelector(".automation-dialog")).toBeNull());
  await clickText("↟ Automation"); await app.waitFor(() => expect(app.element(".automation-rules li")).toBeTruthy()); expect(app.element<HTMLInputElement>(".automation-standard input").checked).toBe(false);
  await app.click(".automation-rules a"); await app.waitFor(() => expect(router.state.location.pathname).toContain(encodeURIComponent(eventId))); await act(async () => router.navigate(-1));
  await app.waitFor(() => expect(app.element(".proposal-editor-screen").dataset.proposalId).toBe(proposalId)); expect(router.state.location.pathname).toBe(path); expect(document.querySelector(".automation-dialog")).toBeNull();
  await clickText("↟ Automation"); await app.waitFor(() => expect(app.element(".automation-rules li").dataset.ruleId).toBe(id)); await app.click(".automation-settings-dialog .dialog__close");
  expect(app.element(".proposal-status").textContent).toContain("Drafted"); await app.click(".proposal-editor-toolbar > a:nth-of-type(2)"); expect(router.state.location.search).toBe("?origin=automation"); expect(router.state.location.hash).toBe("#review");
});
// 기능 : IME·검증 실패·하위 닫기·상위 저장과 실패 재시도의 최초 입력 고정을 검증한다.
it("G54 handles IME cancellation, validation and retries without stale success or duplicates", async () => {
  const { eventId } = await prepare(); await app.choose('[aria-label="Automation scenario"]', "write-error"); await openRule();
  await clickText("Save Automation"); expect(app.element(".automation-rule-dialog [role=alert]").textContent).toContain("Select an event type");
  await app.choose('[aria-label="Automation Event Type"]', eventId); await message("😀".repeat(176)); await clickText("Save Automation"); expect(app.element(".automation-rule-dialog [role=alert]").textContent).toContain("175"); await message("IME draft");
  await act(async () => app.element('[aria-label="Automation Message"]').dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }))); await clickText("Save Automation"); expect(app.element<HTMLFieldSetElement>(".automation-rule-dialog fieldset").disabled).toBe(false);
  await app.click(".automation-rule-dialog .dialog__close"); expect(document.activeElement?.textContent).toBe("Create New Automation"); await clickText("Save Changes"); await app.waitFor(() => expect(app.element(".automation-settings-dialog [role=alert]").textContent).toContain("preserved")); await clickText("Save Changes"); await app.waitFor(() => expect(document.querySelector(".automation-dialog")).toBeNull());
  await app.choose('[aria-label="Automation scenario"]', "write-error"); expect(document.querySelector(".proposal-toast")).toBeNull(); await openRule(); await app.choose('[aria-label="Automation Event Type"]', eventId); await message("Original retry\n한글"); await clickText("Save Automation");
  await app.waitFor(() => expect(app.element(".automation-rule-dialog [role=alert]").textContent).toContain("preserved")); expect(app.element<HTMLFieldSetElement>(".automation-rule-dialog fieldset").disabled).toBe(true); await clickText("Retry Save Automation"); await app.waitFor(() => expect(document.querySelector(".automation-dialog")).toBeNull());
  await clickText("↟ Automation"); await app.waitFor(() => expect(app.element(".automation-message").textContent).toBe("Original retry\n한글")); expect(app.element(".automation-rules").children).toHaveLength(1);
});
// 기능 : 이력 이동·시나리오 교체는 미저장 입력을 폐기하고 없는 문서에서 설정에 접근하지 않게 한다.
it("G54 discards modal drafts on navigation, forward history and denied or failed queries", async () => {
  const { eventId, path } = await prepare(); await openRule(); await app.choose('[aria-label="Automation Event Type"]', eventId); await message("Unsaved"); await app.navigate("/app/proposals?new=1#list"); await act(async () => router.navigate(-1)); await app.waitFor(() => expect(app.element(".proposal-editor-screen")).toBeTruthy()); expect(document.querySelector(".automation-dialog")).toBeNull();
  await act(async () => router.navigate(1)); await app.navigate(path); await app.waitFor(() => expect(app.element(".proposal-editor-screen")).toBeTruthy()); await app.choose('[aria-label="Automation scenario"]', "read-error"); await clickText("↟ Automation"); await app.waitFor(() => expect(app.element(".automation-settings-dialog [role=alert]")).toBeTruthy()); await clickText("Retry automations"); await app.waitFor(() => expect(app.element(".automation-empty")).toBeTruthy());
  await app.choose('[aria-label="Automation scenario"]', "denied"); await app.waitFor(() => expect(app.element(".automation-settings-dialog [role=alert]").textContent).toContain("denied")); expect(document.querySelector(".automation-rules")).toBeNull();
  await app.navigate("/app/proposals/missing?old=1#hash"); await app.waitFor(() => expect(app.element('[role=alert]').textContent).toContain("unavailable")); expect(document.querySelector(".automation-dialog")).toBeNull();
});
// 기능 : 저장 중 닫기와 의도적인 두 번째 추가를 구분하여 취소가 객체를 만들지 않는지 검증한다.
it("G54 cancels an in-flight save and gives intentional additions independent rule IDs", async () => {
  const { eventId } = await prepare(); await app.choose('[aria-label="Automation scenario"]', "slow"); await openRule(); await app.choose('[aria-label="Automation Event Type"]', eventId); await clickText("Save Automation"); await app.click(".automation-rule-dialog .dialog__close"); await app.click(".automation-settings-dialog .dialog__close");
  await app.settle(1600); await app.choose('[aria-label="Automation scenario"]', "normal"); await openRule(); await app.choose('[aria-label="Automation Event Type"]', eventId); await clickText("Save Automation"); await app.waitFor(() => expect(document.querySelector(".automation-dialog")).toBeNull());
  await clickText("↟ Automation"); await app.waitFor(() => expect(app.element(".automation-rules").children).toHaveLength(1)); const firstId = app.element(".automation-rules li").dataset.ruleId;
  await clickText("Add New Automation"); expect(app.element<HTMLSelectElement>('[aria-label="Automation Event Type"]').value).toBe(""); await app.choose('[aria-label="Automation Event Type"]', eventId); await clickText("Save Automation"); await app.waitFor(() => expect(document.querySelector(".automation-dialog")).toBeNull());
  await clickText("↟ Automation"); await app.waitFor(() => expect(app.element(".automation-rules").children).toHaveLength(2)); const rows = Array.from(document.querySelectorAll<HTMLElement>(".automation-rules li")); expect(rows[0]!.dataset.ruleId).toBe(firstId); expect(rows[1]!.dataset.ruleId).not.toBe(firstId);
});
// 기능 : 화면 전환마다 모달을 겹치지 않고 같은 표면에서 초안·취소·초점 복귀를 유지하는지 검사한다.
it("G54 uses a single modal when switching between settings and the rule form", async () => {
  await prepare(); await clickText("↟ Automation"); await app.waitFor(() => expect(app.element(".automation-empty")).toBeTruthy());
  const dialog = app.element<HTMLDialogElement>(".automation-dialog"); await app.click(".automation-standard input"); await clickText("Create New Automation");
  expect(document.querySelectorAll("dialog[open]")).toHaveLength(1); expect(app.element(".automation-rule-dialog")).toBe(dialog);
  expect(document.activeElement).toBe(app.element(".automation-rule-dialog [data-dialog-heading]"));
  await app.input('[aria-label="Automation Header Text"]', "Discard this header");
  await act(async () => dialog.dispatchEvent(new Event("cancel", { bubbles: false, cancelable: true })));
  expect(app.element(".automation-settings-dialog")).toBe(dialog); expect(app.element<HTMLInputElement>(".automation-standard input").checked).toBe(false);
  expect(document.activeElement?.textContent).toBe("Create New Automation"); await clickText("Add New Automation");
  expect(document.querySelectorAll("dialog[open]")).toHaveLength(1); expect(app.element<HTMLInputElement>('[aria-label="Automation Header Text"]').value).toBe("Schedule an event");
  await app.click(".automation-rule-dialog .dialog__close"); expect(document.activeElement?.textContent).toBe("Add New Automation");
  await app.click(".automation-settings-dialog .dialog__close"); expect(document.querySelector("dialog[open]")).toBeNull(); expect(document.activeElement?.textContent).toContain("Automation");
});
