import { act } from "react";
import { describe, expect, it, vi } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "./router";

const { element, navigate, click, choose, input, settle } = setupPreviewApp("/app/settings/company", true);
// 기능 : 실제 회사 폼에서 하위 초안·전체 저장·공개 접근·파일 수명을 검증한다.
describe("G15 company settings journeys", () => {
  // 기능 : 초안을 버린 뒤 제거된 호출 버튼의 초점만 복구하고 다른 제어로 옮긴 초점은 유지한다.
  it.each([false, true])("G15 followup restores discard focus with external focus %s", async externalFocus => {
    await input('[aria-label="Company Name"]', "Discarded company");
    await act(async () => element(".company-edit-actions button").focus());
    await click(".company-edit-actions button");
    const external = element<HTMLSelectElement>(".company-tools select");
    if (externalFocus) await act(async () => external.focus());
    await settle();
    expect(element<HTMLInputElement>('[aria-label="Company Name"]').value).toBe("Studio A");
    expect(document.activeElement).toBe(externalFocus ? external : element(".company-edit-actions button"));
  });
  // 기능 : 재조회 오류의 재시도 버튼이 사라져도 읽기 완료 후 현재 회사 제어로 초점을 잇는다.
  it("G15 followup restores retry focus after a read failure", async () => {
    await choose(".company-tools select", "read-error"); await settle();
    await act(async () => element(".company-read-state button").focus());
    await click(".company-read-state button"); await settle();
    expect(document.activeElement).toBe(element(".company-edit-actions button"));
  });
  // 기능 : 재조회 도중 새 이력으로 이동하면 이전 취소 버튼의 초점 예약을 폐기한다.
  it("G15 followup drops reload focus after another history entry", async () => {
    await choose(".company-tools select", "slow");
    await act(async () => element(".company-edit-actions button").focus());
    await click(".company-edit-actions button");
    await navigate("/app/settings/company?review=next#draft");
    await act(async () => element("#main-content").focus());
    await settle(1600);
    expect(document.activeElement).toBe(element("#main-content"));
  });
  // 기능 : 진행 취소 후 제거된 취소 버튼의 초점을 복귀시키고 입력 보존과 재실행을 확인한다.
  it("G15 batch restores cancel focus without losing the draft", async () => {
    await choose(".company-tools select", "slow"); await input('[aria-label="Company Name"]', "Cancel draft"); await click(".company-save");
    await act(async () => element('[data-company-cancel="true"]').focus()); await click('[data-company-cancel="true"]');
    expect(document.activeElement).toBe(element(".company-save")); expect(element<HTMLInputElement>('[aria-label="Company Name"]').value).toBe("Cancel draft");
    await choose(".company-tools select", "normal"); await click(".company-save"); await settle(); expect(document.body.querySelector(".company-save-notice")).not.toBeNull();
  });
  // 기능 : 실제 범위 변경 직후 이전 입력·저장·파일 이벤트가 다음 회사에 적용되지 않음을 확인한다.
  it("G15 batch rejects old events before scope cleanup", async () => {
    const form = element("#company-settings-form"); const fileInput = element<HTMLInputElement>('input[type="file"]');
    const decode = vi.fn(async () => ({ close: vi.fn() })); vi.stubGlobal("createImageBitmap", decode);
    await act(async () => {
      const actor = element<HTMLSelectElement>('.preview-tools label:first-of-type select'); actor.value = "preview-b"; actor.dispatchEvent(new Event("change", { bubbles: true }));
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      Object.defineProperty(fileInput, "files", { configurable: true, value: [new File(["x"], "old.png", { type: "image/png" })] }); fileInput.dispatchEvent(new Event("change", { bubbles: true }));
      await new Promise(resolve => setTimeout(resolve, 450));
    }); await settle();
    expect(decode).not.toHaveBeenCalled(); expect(element<HTMLInputElement>('[aria-label="Company Name"]').value).toBe("Studio B");
    expect(element<HTMLButtonElement>(".company-save").disabled).toBe(true);
  });
  // 기능 : 취소된 이전 방문의 저장은 일회 실패를 소비하지 않고 새 방문에서 정상 재시도한다.
  it("G15 batch keeps failure after interrupted save and restores URL state", async () => {
    await choose(".company-tools select", "save-error"); await input('[aria-label="Company Name"]', "Retry company");
    await click(".company-save"); await act(async () => { await router.navigate("/app/settings/company?keep=audit#draft", { state: { audit: "G15" } }); }); await settle();
    await click(".company-save"); await settle(); expect(element(".company-error").textContent).toContain("changes are still here");
    expect(document.activeElement).toBe(element(".company-error"));
    await click(".company-save"); await settle(); expect(document.body.querySelector(".company-save-notice")).not.toBeNull();
    expect(router.state.location).toMatchObject({ search: "?keep=audit", hash: "#draft", state: { audit: "G15" } });
  });
  // 기능 : 조합 종료의 229 키는 제출하지 않고 정상 다음 제출을 허용한다.
  it("G15 batch blocks trailing IME enter and permits another submit", async () => {
    const name = element<HTMLInputElement>('[aria-label="Company Name"]');
    await act(async () => { name.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })); name.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })); const key = new KeyboardEvent("keydown", { key: "Enter", keyCode: 229, bubbles: true, cancelable: true }); name.dispatchEvent(key); expect(key.defaultPrevented).toBe(true); });
    await click(".company-save"); await settle(); expect(document.body.querySelector(".company-save-notice")).not.toBeNull();
  });
  // 기능 : 실제 이력 이동 직후 남아 있는 이전 제출이 회사 저장을 실행하지 못하게 한다.
  it("G15 batch rejects submission immediately after navigation", async () => {
    await input('[aria-label="Company Name"]', "Stale company");
    const form = element("#company-settings-form");
    await act(async () => { void router.navigate("/app/settings/company?visit=new"); form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); await new Promise(resolve => setTimeout(resolve, 450)); });
    await click(".company-edit-actions button"); await settle();
    expect(element<HTMLInputElement>('[aria-label="Company Name"]').value).toBe("Studio A");
  });
  // 기능 : 같은 주소의 새 방문은 이전 조합을 폐기해 보존한 초안을 다시 저장할 수 있게 한다.
  it("G15 batch clears composition on a new entry", async () => {
    await input('[aria-label="Company Name"]', "New entry company");
    await act(async () => element('[aria-label="Company Name"]').dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })));
    await navigate("/app/settings/company?visit=new"); await click(".company-save"); await settle();
    expect(document.body.querySelector(".company-save-notice")).not.toBeNull();
  });
  // 기능 : 주소 취소는 사용자가 외부로 옮긴 초점을 빼앗지 않는다.
  it("G15 batch preserves external focus when closing an address", async () => {
    await click(".company-address-summary");
    const external = element<HTMLAnchorElement>('.company-edit-actions a');
    await act(async () => external.focus()); await click(".company-address-actions button:first-child");
    expect(document.activeElement).toBe(external);
  });
  // 기능 : 주소 저장은 부모 초안만 바꾸며 전체 취소와 저장이 통화 및 중복 주소를 보존하는지 확인한다.
  it("separates address draft, discard and company save without currency conversion", async () => {
    await click(".company-address-summary"); expect(element<HTMLButtonElement>(".company-save").disabled).toBe(true);
    await input('.company-address-fields input[id$="line1"]', "Singapore, Singapore, 139953");
    await choose(".company-address-fields label:nth-last-of-type(2) select", "Singapore");
    await click(".company-address-actions button:last-child");
    expect(element(".company-address-summary").textContent).toContain("Singapore, Singapore, 139953");
    expect(document.activeElement).toBe(element(".company-address-summary"));
    expect(element(".company-settings-logo strong").textContent).toBe("MYR");
    await click(".company-edit-actions button"); await settle(); expect(element(".company-address-summary").textContent).toBe("Add Address");
    await click(".company-address-summary"); await input('.company-address-fields input[id$="line1"]', "Saved address");
    await click(".company-address-actions button:last-child"); await click(".company-save"); await settle();
    await navigate("/app"); await navigate("/app/settings/company"); await settle();
    expect(element(".company-address-summary").textContent).toContain("Saved address");
  });
  // 기능 : 같은 경로의 이력 변경에서 늦은 저장을 취소하고 명시적 재시도만 저장되게 한다.
  it("cancels a save on same-route navigation and preserves the editable draft", async () => {
    await input('[aria-label="Company Name"]', "History draft"); await choose(".company-tools select", "slow");
    await click(".company-save"); await navigate("/app/settings/company?visit=next#form"); await settle(1600);
    expect(element<HTMLInputElement>('[aria-label="Company Name"]').value).toBe("History draft");
    await click(".auth-account > button"); expect(element(".auth-account-title").textContent).toBe("Studio A"); await click(".auth-account > button");
    await choose(".company-tools select", "save-error"); await click(".company-save"); await settle();
    expect(element(".company-error").textContent).toContain("changes are still here");
    await click(".company-save"); await settle(); await click(".auth-account > button");
    expect(element(".auth-account-title").textContent).toBe("History draft");
    await navigate("/app/settings/company?visit=again");
    expect(document.body.querySelector(".company-save-notice")).toBeNull();
  });
  // 기능 : 저장된 공개 프로필을 미리 본 뒤에도 회사 이름·공개 상태의 편집값과 호출 위치를 보존한다.
  it("keeps company edits while previewing the stored public profile", async () => {
    const name = '[aria-label="Company Name"]';
    await input(name, "Uncommitted company name");
    await click(".company-profile-toggle button:last-child");
    const trigger = element<HTMLAnchorElement>(".profile-saved-link");
    await act(async () => trigger.focus());
    await click(".profile-saved-link");
    expect(window.location.pathname).toBe("/app/settings/company");
    expect(element("dialog h3").textContent).toBe("Studio A");
    await click("dialog .dialog__footer button");
    expect(document.activeElement).toBe(trigger);
    expect(element<HTMLInputElement>(name).value).toBe("Uncommitted company name");
    expect(element(".company-profile-toggle button:last-child").getAttribute("aria-pressed")).toBe("true");
  });
  // 기능 : 비활성 초안을 취소하면 공개 상태가 유지되고 저장한 비활성은 공유 접근과 독립적으로 적용된다.
  it("keeps profile URL and shared access independent of saved visibility", async () => {
    const slug = element<HTMLInputElement>('[aria-label="Profile URL slug"]').value;
    await click(".company-profile-toggle button:last-child"); await navigate("/u/" + slug);
    expect(element("h1").textContent).toBe("Studio A"); expect(document.activeElement).toBe(element("#main-content"));
    await navigate("/app/settings/company"); await settle(); await click(".company-profile-toggle button:last-child"); await click(".company-save"); await settle();
    expect(element<HTMLInputElement>('[aria-label="Profile URL slug"]').value).toBe(slug);
    await navigate("/u/" + slug); expect(element("h1").textContent).toContain("unavailable");
    await navigate("/share/sample"); expect(location.pathname).toBe("/share/sample");
    expect(document.body.textContent).not.toContain("This public profile is unavailable");
  });
  // 기능 : 이전 이력의 파일 읽기는 새 화면에 늦게 적용하지 않고 읽은 파일 URL은 제거 시 해제한다.
  it("cancels old logo reads and releases preview URLs", async () => {
    const decode = vi.fn(async () => ({ close: vi.fn() })); vi.stubGlobal("createImageBitmap", decode);
    const create = vi.fn(() => "blob:g15-preview"); const revoke = vi.fn();
    vi.stubGlobal("URL", class extends URL { static createObjectURL = create; static revokeObjectURL = revoke; });
    const file = new File(["local image"], "logo.png", { type: "image/png" });
    // 기능 : OS 파일 선택창을 대체한 File 입력을 전달하며 실제 이미지 디코딩 검증과 구분한다.
    async function pick() { await act(async () => { const node = element<HTMLInputElement>('input[type="file"]'); Object.defineProperty(node, "files", { configurable: true, value: [file] }); node.dispatchEvent(new Event("change", { bubbles: true })); }); }
    await choose(".company-tools select", "slow"); await pick(); await navigate("/app/settings/company?file=next"); await settle(1600);
    expect(decode).not.toHaveBeenCalled(); expect(create).not.toHaveBeenCalled();
    await choose(".company-tools select", "normal"); await pick(); expect(element('[role="status"].sr-only').textContent).toBe("Reading image…"); await settle();
    expect(element<HTMLImageElement>('[alt="Company logo preview"]').src).toBe("blob:g15-preview");
    await act(async () => element('[aria-label="Remove company logo"]').focus()); await click('[aria-label="Remove company logo"]'); expect(revoke).toHaveBeenCalledWith("blob:g15-preview");
    expect(document.activeElement).toBe(element('.company-logo-tile > button'));
  });
});
