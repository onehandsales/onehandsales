import { act } from "react";
import { describe, expect, it, vi } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "./router";

const { element, navigate, click, choose, input, settle } = setupPreviewApp("/app/settings/branding", true);
// 기능 : 관찰된 목록 항목을 실제 제어로 선택한다.
async function header(index: number) { await click('[role="combobox"]'); await click(`[role="option"]:nth-child(${index})`); }
// 기능 : 문서 기본값의 초안·저장·이력과 회사 설정 소비 경계를 실제 앱에서 검증한다.
describe("G16 branding journeys", () => {
  // 기능 : Desk 안내의 명시적 복귀는 저장된 Plant를 바꾸지 않고 실제 헤더 진입점에 초점을 돌린다.
  it("UWR-001 returns from Desk without changing saved Plant branding", async () => {
    await header(3); await click(".company-save"); await settle();
    await header(4); expect(element("dialog h2").textContent).toBe("Desk");
    const back = element<HTMLButtonElement>("dialog .button");
    expect(back.textContent).toBe("Return to branding"); expect(back.type).toBe("button");
    await act(async () => back.focus()); await click("dialog .button");
    expect(document.querySelector("dialog")).toBeNull();
    expect(document.activeElement).toBe(element('[role="combobox"]'));
    await click(".brand-edit-actions button"); await settle();
    expect(element(".sample-invoice").dataset.header).toBe("plant");
  });
  // 기능 : 브랜드 초안을 버린 뒤 호출 버튼을 복구하되 사용자가 옮긴 외부 초점은 유지한다.
  it.each([false, true])("G16 followup restores discard focus with external focus %s", async externalFocus => {
    await header(3); await act(async () => element(".brand-edit-actions button").focus());
    await click(".brand-edit-actions button");
    const external = element<HTMLSelectElement>(".company-tools select");
    if (externalFocus) await act(async () => external.focus());
    await settle(); expect(element(".sample-invoice").dataset.header).toBe("none");
    expect(document.activeElement === (externalFocus ? external : element(".brand-edit-actions button"))).toBe(true);
  });
  // 기능 : 새 파일 선택 직후 이전 읽기 취소 이벤트가 새 파일의 디코딩을 취소하지 못하게 한다.
  it.each([false, true])("G16 followup isolates replaced logo cancellation with current cancel %s", async cancelCurrent => {
    const decode = vi.fn(async () => ({ close: vi.fn() })); vi.stubGlobal("createImageBitmap", decode);
    vi.stubGlobal("URL", class extends URL { static createObjectURL = () => "blob:g16-next"; static revokeObjectURL = vi.fn(); });
    const first = new File(["a"], "first.png", { type: "image/png" });
    const next = new File(["b"], "next.png", { type: "image/png" });
    // 기능 : 렌더 사이의 실제 파일 교체 이벤트를 메모리 File로 전달한다.
    function pick(file: File) { const node = element<HTMLInputElement>('input[type="file"]'); Object.defineProperty(node, "files", { configurable: true, value: [file] }); node.dispatchEvent(new Event("change", { bubbles: true })); }
    await act(async () => pick(first));
    const oldCancel = element('.brand-logo-picker [role="status"] button');
    const propsKey = Object.keys(oldCancel).find(key => key.startsWith("__reactProps"))!;
    const oldHandler = (Reflect.get(oldCancel, propsKey) as { onClick: (event: { currentTarget: HTMLElement }) => void }).onClick;
    // 이유 : 같은 DOM 버튼의 click은 최신 핸들러를 읽으므로 이전 요청의 이미 포착된 이벤트를 따로 재현한다.
    await act(async () => { pick(next); oldHandler({ currentTarget: oldCancel }); });
    if (cancelCurrent) {
      await act(async () => element('.brand-logo-picker [role="status"] button').focus());
      await click('.brand-logo-picker [role="status"] button');
      expect(document.activeElement === element(".brand-file-name button")).toBe(true);
      await settle(); expect(decode).not.toHaveBeenCalled();
      return;
    }
    await settle();
    expect(decode).toHaveBeenCalledTimes(1); expect(decode).toHaveBeenCalledWith(next);
    expect(element(".brand-file-name button").textContent).toBe("next.png");
  });
  // 기능 : 조회 재시도의 초점은 복구하되 새 이력으로 이동하면 이전 복원 의도는 버린다.
  it("G16 followup scopes retry focus to the current visit", async () => {
    await choose(".company-tools select", "read-error"); await settle();
    await act(async () => element(".company-read-state button").focus());
    await click(".company-read-state button"); await settle();
    expect(document.activeElement === element(".brand-edit-actions button")).toBe(true);
    await choose(".company-tools select", "slow");
    await act(async () => element(".brand-edit-actions button").focus());
    await click(".brand-edit-actions button");
    await navigate("/app/settings/branding?visit=new#preview");
    await act(async () => element("#main-content").focus()); await settle(1600);
    expect(document.activeElement === element("#main-content")).toBe(true);
    expect(element(".sample-invoice").dataset.header).toBe("none");
  });
  // 기능 : 사용자 변경 직후 이전 저장과 헤더 선택이 새 회사나 이전 회사에 반영되지 않게 한다.
  it("G16 batch rejects stale controls immediately after scope change", async () => {
    await header(3); await click('[role="combobox"]'); const option = element('[role="option"]:nth-child(2)'); const form = element("#branding-form");
    await act(async () => { const actor = element<HTMLSelectElement>('.preview-tools label:first-of-type select'); actor.value = "preview-b"; actor.dispatchEvent(new Event("change", { bubbles: true })); option.click(); form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); await new Promise(resolve => setTimeout(resolve, 450)); });
    await settle(); expect(element(".company-readonly").textContent).toContain("member"); expect(element(".sample-invoice").dataset.header).toBe("none");
    await choose('.preview-tools label:first-of-type select', "preview-a"); await settle(); expect(element(".sample-invoice").dataset.header).toBe("none");
  });
  // 기능 : 중단된 저장은 일회 실패를 소비하지 않고 취소·오류 후 초점과 재실행을 보존한다.
  it("G16 batch retains failure and return state after an interrupted save", async () => {
    await header(3); await choose(".company-tools select", "save-error"); await click(".company-save");
    await act(async () => { await router.navigate("/app/settings/branding?keep=audit#preview", { state: { audit: "G16" } }); }); await settle();
    await act(async () => element(".company-save").focus()); await click(".company-save"); await settle(); expect(element("#branding-error").textContent).toContain("still here"); expect(document.activeElement).toBe(element("#branding-error"));
    await click(".company-save"); await settle(); expect(document.querySelector(".company-save-notice")).not.toBeNull(); expect(router.state.location).toMatchObject({ search: "?keep=audit", hash: "#preview", state: { audit: "G16" } });
    await choose(".company-tools select", "slow"); await header(2); await click(".company-save"); await act(async () => element('[data-brand-cancel]').focus()); await click('[data-brand-cancel]'); expect(document.activeElement).toBe(element(".company-save"));
    await choose(".company-tools select", "normal"); await click(".company-save"); await settle(); expect(document.querySelector(".company-save-notice")).not.toBeNull();
  });
  // 기능 : 안내는 외부 초점을 보존하고 범위 변경으로 호출 요소가 사라질 때 현재 본문에 안전하게 복귀한다.
  it("G16 batch scopes unavailable notices and preserves focus ownership", async () => {
    await act(async () => element(".brand-logo-size").focus()); await click(".brand-logo-size");
    await act(async () => element(".company-save").focus()); await click(".dialog__close"); expect(document.activeElement).toBe(element(".company-save"));
    await act(async () => element(".brand-logo-size").focus()); await click(".brand-logo-size"); await choose(".company-tools select", "slow");
    expect(document.querySelector("dialog")).toBeNull(); expect(document.activeElement).not.toBe(document.body);
    await click(".brand-logo-size"); expect(element("dialog h2").textContent).toBe("Logo size");
  });
  // 기능 : 로고 제거·취소는 저장하지 않고 파일 URL을 해제하며 사라진 제어의 초점을 회복한다.
  it("G16 batch releases logo preview and restores removed controls", async () => {
    vi.stubGlobal("createImageBitmap", vi.fn(async () => ({ close: vi.fn() }))); const revoke = vi.fn(); vi.stubGlobal("URL", class extends URL { static createObjectURL = () => "blob:g16"; static revokeObjectURL = revoke; });
    const file = new File(["local image"], "brand.png", { type: "image/png" });
    // 기능 : 메모리 File을 입력에 전달하고 실제 OS 선택·디코딩 검증과 구분한다.
    async function pick() { await act(async () => { const node = element<HTMLInputElement>('input[type="file"]'); Object.defineProperty(node, "files", { configurable: true, value: [file] }); node.dispatchEvent(new Event("change", { bubbles: true })); }); }
    await pick(); await settle(); expect(element('.brand-file-name button').textContent).toBe("brand.png"); await act(async () => element('[aria-label="Remove company logo"]').focus()); await click('[aria-label="Remove company logo"]'); expect(document.activeElement).toBe(element('.brand-file-name button')); expect(revoke).toHaveBeenCalledWith("blob:g16");
    await choose(".company-tools select", "slow"); await pick(); await act(async () => element('.brand-logo-picker [role="status"] button').focus()); await click('.brand-logo-picker [role="status"] button'); expect(document.activeElement).toBe(element('.brand-file-name button'));
    expect(document.querySelector('[alt="Company logo preview"]')).toBeNull();
  });
  // 기능 : 실제 이동 직후 이전 화면의 저장 이벤트가 저장값을 변경하지 못하게 한다.
  it("G16 batch rejects a stale submit before React cleanup", async () => {
    await header(3); const form = element("#branding-form");
    await act(async () => { void router.navigate("/app/settings/branding?visit=new"); form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); await new Promise(resolve => setTimeout(resolve, 450)); });
    await click(".brand-edit-actions button"); await settle(); expect(element(".sample-invoice").dataset.header).toBe("none");
  });
  // 기능 : 새 방문은 조합 상태를 버리되 헤더 초안을 유지하고 정상 저장을 허용한다.
  it("G16 batch resets composition for a new entry", async () => {
    await header(3); await act(async () => element("#branding-form").dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })));
    await navigate("/app/settings/branding?visit=new"); await click(".company-save"); await settle(); expect(document.querySelector(".company-save-notice")).not.toBeNull();
  });
  // 기능 : 조합 확정의 229 키가 헤더 선택이나 전체 저장을 실행하지 않게 한다.
  it("G16 batch rejects trailing IME enter in the header list", async () => {
    await click('[role="combobox"]'); const trigger = element('[role="combobox"]');
    await act(async () => { trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })); });
    await act(async () => { const event = new KeyboardEvent("keydown", { key: "Enter", keyCode: 229, bubbles: true, cancelable: true }); trigger.dispatchEvent(event); expect(event.defaultPrevented).toBe(true); });
    expect(element(".sample-invoice").dataset.header).toBe("none"); expect(trigger.getAttribute("aria-expanded")).toBe("true");
    await act(async () => { trigger.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })); trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })); });
    expect(element(".sample-invoice").dataset.header).toBe("none");
    await act(async () => { trigger.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })); trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })); });
    expect(element(".sample-invoice").dataset.header).toBe("abstract");
  });
  // 기능 : 미리보기 선택을 취소하면 저장값으로 돌아가고 브랜드 저장 뒤 회사 저장이 헤더를 덮지 않는지 확인한다.
  it("separates preview and saved defaults across company settings", async () => {
    await click('[role="combobox"]');
    expect(Array.from(document.querySelectorAll('[role="option"]'), node => node.textContent)).toEqual(["No image", "Abstract", "Plant", "Desk", "Custom Header"]);
    await click('[role="option"]:nth-child(2)'); expect(element(".sample-invoice").dataset.header).toBe("abstract");
    expect(document.querySelector(".company-save-notice")).toBeNull();
    await click(".brand-edit-actions button"); await settle(); expect(element(".sample-invoice").dataset.header).toBe("none");
    await header(3); await click(".company-save"); await settle(); expect(element(".company-save-notice").textContent).toContain("branding settings have been saved");
    await navigate("/app/settings/company"); await settle(); await input('[aria-label="Company Name"]', "Company after brand"); await click(".company-save"); await settle();
    await navigate("/app/settings/branding"); await settle(); expect(element(".sample-invoice").dataset.header).toBe("plant");
  });
  // 기능 : 같은 경로의 새 이력은 저장을 취소하고 초안을 보존하며 명시적 재시도만 저장한다.
  it("cancels same-route pending saves without losing the draft", async () => {
    await header(3); await choose(".company-tools select", "slow"); await click(".company-save");
    await navigate("/app/settings/branding?visit=2#preview"); await settle(1600);
    expect(element(".sample-invoice").dataset.header).toBe("plant"); expect(document.querySelector(".company-save-notice")).toBeNull();
    await choose(".company-tools select", "normal"); await click(".brand-edit-actions button"); await settle();
    expect(element(".sample-invoice").dataset.header).toBe("none");
    await header(3); await choose(".company-tools select", "save-error"); await click(".company-save"); await settle();
    expect(element(".company-error").textContent).toContain("still here"); expect(element(".sample-invoice").dataset.header).toBe("plant");
    await click(".company-save"); await settle(); await navigate("/app/settings/branding?visit=3");
    expect(document.querySelector(".company-save-notice")).toBeNull();
  });
  // 기능 : 키보드 취소와 미수록 옵션 안내는 선택을 바꾸지 않고 새 이력에 팝업을 남기지 않는다.
  it("closes dropdowns and unavailable notices on navigation without changing defaults", async () => {
    await click('[role="combobox"]');
    await act(async () => element('[role="combobox"]').dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
    expect(element('[role="combobox"]').getAttribute("aria-expanded")).toBe("false");
    await click('[role="combobox"]'); await navigate("/app/settings/branding?popup=next");
    expect(document.querySelector('[role="listbox"]')).toBeNull();
    await header(5); expect(element("dialog h2").textContent).toBe("Custom Header");
    expect(element(".sample-invoice").dataset.header).toBe("none");
    await navigate("/app/settings/branding?popup=closed"); expect(document.querySelector("dialog")).toBeNull();
    expect(element<HTMLInputElement>('.brand-white-label input:checked').parentElement?.textContent).toBe("Show service branding");
  });
  // 기능 : 처리 중 새 선택이 이전 저장보다 우선하며 이전 응답이 선택이나 저장값을 되돌리지 않게 한다.
  it("lets newer header intent cancel an older save", async () => {
    await header(2); await choose(".company-tools select", "slow"); await click(".company-save");
    await header(3); await settle(1600); expect(element(".sample-invoice").dataset.header).toBe("plant");
    expect(document.querySelector(".company-save-notice")).toBeNull(); await choose(".company-tools select", "normal");
    await click(".company-save"); await settle(); await navigate("/app"); await navigate("/app/settings/branding"); await settle();
    expect(element(".sample-invoice").dataset.header).toBe("plant");
  });
});
