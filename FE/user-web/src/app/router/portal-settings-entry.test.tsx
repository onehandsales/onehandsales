import { act } from "react";
import { describe, expect, it, vi } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "@/app/router/router";
const { element, click, choose, navigate, settle, waitFor } = setupPreviewApp("/app/clients?tab=portal&visit=73#settings");
// 기능 : 관리자 포털의 저장·재시도·파일·이력·권한을 실제 앱 DOM에서 확인한다.
describe("G73 administrator portal", () => {
  // 기능 : 저장 전 취소와 확정 후 재조회 취소의 값·revision·초점 및 후속 저장을 검증한다.
  it("review: keeps a committed change visible when cancelling its readback", async () => {
    vi.useFakeTimers();
    try {
      await click(".portal-enable");
      await act(async () => { const cancel = element('.client-portal [role="status"] button'); cancel.focus(); cancel.click(); });
      expect(element(".portal-enable").getAttribute("aria-pressed")).toBe("false");
      expect(element("[data-settings-id]").getAttribute("data-settings-revision")).toBe("0");
      expect(document.activeElement === element(".portal-enable")).toBe(true);
      await click(".portal-enable");
      // 이유 : 저장 180ms만 진행하고 재조회 90ms는 멈춰 취소 경계를 기계 부하와 독립적으로 검증한다.
      await act(async () => { await vi.advanceTimersByTimeAsync(180); });
      expect(element("[data-settings-id]").getAttribute("data-settings-revision")).toBe("1");
      expect(element<HTMLButtonElement>(".portal-enable").disabled).toBe(true);
      await act(async () => { const cancel = element('.client-portal [role="status"] button'); cancel.focus(); cancel.click(); });
      expect(element(".portal-enable").getAttribute("aria-pressed")).toBe("true");
      expect(element("[data-settings-id]").getAttribute("data-settings-revision")).toBe("1");
      expect(document.querySelector(".client-notice")).toBeNull();
      expect(document.activeElement === element(".portal-enable")).toBe(true);
    } finally { vi.useRealTimers(); }
    await click(".client-portal-switch button:last-child"); await settle();
    expect(element(".client-portal-switch button:last-child").textContent).toBe("Disabled");
    expect(document.querySelector('[role="alert"]')).toBeNull();
    await navigate("/app/clients?tab=portal&reenter=1"); await settle(); expect(element("[data-settings-id]").getAttribute("data-settings-revision")).toBe("2");
  });
  // 기능 : 사라진 재시도 버튼의 키보드 초점은 실제 변경 버튼으로 복귀하되 사용자가 옮긴 초점은 보존한다.
  it("review: restores retry focus without taking focus from another control", async () => {
    await choose('[aria-label="Portal scenario"]', "save-error"); await settle(); await click(".portal-enable"); await settle();
    const retry = element('[role="alert"] button'); await act(async () => { retry.focus(); retry.click(); }); await settle();
    await waitFor(() => expect(document.activeElement === element(".portal-enable")).toBe(true));
    await choose('[aria-label="Portal scenario"]', "save-error"); await settle(); await click(".client-portal-switch button:last-child"); await settle();
    const again = element('[role="alert"] button'); await act(async () => { again.focus(); again.click(); element(".client-portal-url").focus(); }); await settle();
    expect(document.activeElement === element(".client-portal-url")).toBe(true);
  });
  // 기능 : 조회 오류의 재시도로 오류 버튼이 사라지면 현재 설정의 읽기 가능한 진입점으로 초점을 복원한다.
  it("review: restores read retry focus after the error view is replaced", async () => {
    await choose('[aria-label="Portal scenario"]', "read-error"); await settle();
    await act(async () => { const retry = element('[role="alert"] button'); retry.focus(); retry.click(); }); await settle();
    expect(document.activeElement === element('[data-portal-focus="view"]')).toBe(true);
    await choose('[aria-label="Portal scenario"]', "save-error"); await settle(); await click(".portal-enable"); await settle();
    await act(async () => { const reload = element('[role="alert"] button:last-child'); reload.focus(); reload.click(); }); await settle();
    expect(document.activeElement === element('[data-portal-focus="view"]')).toBe(true);
    await choose('[aria-label="Portal scenario"]', "read-error"); await settle();
    const movedFocus = element(".preview-tools label:first-of-type select");
    await act(async () => { const retry = element('[role="alert"] button'); retry.focus(); retry.click(); movedFocus.focus(); }); await settle();
    expect(document.activeElement === movedFocus).toBe(true);
  });
  // 기능 : 과거 명시 복귀의 state가 뒤로가기로 재노출되어도 새로운 초점 명령으로 실행하지 않는다.
  it("review: does not replay a past preview-return focus instruction on browser Back", async () => {
    await click('[data-portal-focus="view"]'); await settle(); await click(".portal-admin-view>a"); await settle();
    expect(document.activeElement === element('[data-portal-focus="view"]')).toBe(true);
    await click('[data-portal-focus="brand"]'); await settle();
    await act(async () => router.navigate(-1)); await settle();
    expect(document.activeElement === element('[data-portal-focus="view"]')).toBe(false);
    expect(window.location.search).toBe("?tab=portal&visit=73"); expect(window.location.hash).toBe("#settings");
  });
  // 기능 : 비낙관적 토글·중복 방지·재조회·안내 닫기·독립 브랜딩을 검증한다.
  it("saves access once and preserves branding across reentry and notice dismissal", async () => {
    await click(".client-portal-brand button"); await settle();
    await waitFor(() => { expect(element<HTMLButtonElement>(".client-portal-brand button").disabled).toBe(false); expect(element(".client-portal-brand button").getAttribute("aria-pressed")).toBe("false"); });
    const enable = element<HTMLButtonElement>(".portal-enable"); await act(async () => { enable.focus(); enable.click(); enable.click(); });
    expect(enable.getAttribute("aria-pressed")).toBe("false"); expect(enable.disabled).toBe(true); await settle();
    await waitFor(() => { expect(element<HTMLButtonElement>(".portal-enable").disabled).toBe(false); expect(element(".portal-enable").textContent).toBe("Enabled"); expect(element("[data-settings-id]").getAttribute("data-settings-revision")).toBe("2"); });
    await click('[aria-label="Dismiss portal saved message"]'); expect(document.activeElement === enable).toBe(true); expect(document.querySelector(".client-notice")).toBeNull();
    await navigate("/app/clients"); await settle(); await navigate("/app/clients?tab=portal"); await settle(); expect(element(".portal-enable").getAttribute("aria-pressed")).toBe("true"); expect(element(".client-portal-brand button").getAttribute("aria-pressed")).toBe("false");
    await click(".client-portal-switch button:last-child"); await settle(); expect(element(".client-portal-switch button:last-child").textContent).toBe("Disabled");
  });
  // 기능 : 오류 뒤 재시도와 이력·작업공간 전환이 같은 요청과 현재 문맥을 유지하는지 검증한다.
  it("retries the original change and cancels slow writes on history and workspace changes", async () => {
    await choose('[aria-label="Portal scenario"]', "save-error"); await settle(); await click(".portal-enable"); await settle(); expect(element('[role="alert"]').textContent).toContain("Retry keeps");
    await click('[role="alert"] button'); await settle(); expect(element(".portal-enable").textContent).toBe("Enabled");
    vi.useFakeTimers();
    try {
      // 이유 : 실제 느린 요청의 취소 경계를 가상 시계로 확인해 시간 제한과 다음 검사 간섭을 없앤다.
      await choose('[aria-label="Portal scenario"]', "slow"); await act(async () => { await vi.advanceTimersByTimeAsync(1400); }); await click(".client-portal-switch button:last-child");
      await navigate("/app/clients?tab=portal&other=1"); await act(async () => { await vi.advanceTimersByTimeAsync(1400); }); expect(element(".portal-enable").textContent).toBe("Enabled");
      await click(".client-portal-switch button:last-child"); await choose(".preview-tools label:nth-of-type(2) select", "studio-a-two"); await act(async () => { await vi.advanceTimersByTimeAsync(500); }); expect(element(".portal-enable").textContent).toBe("Enable");
      await choose(".preview-tools label:nth-of-type(2) select", "studio-a"); await act(async () => { await vi.advanceTimersByTimeAsync(500); }); expect(element(".portal-enable").textContent).toBe("Enabled");
    } finally { vi.useRealTimers(); }
  });
  // 기능 : 관리자 미리보기 URL·거부된 클립보드·복귀 문맥·도움말·브랜드 연결을 확인한다.
  it("uses only protected admin links, reports clipboard outcomes and preserves URL and return state", async () => {
    const writeText = vi.fn().mockRejectedValueOnce(new Error("denied")).mockResolvedValue(undefined); Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    await click(".client-portal-url"); expect(element(".portal-copy-message").textContent).toContain("could not"); await click(".client-portal-url"); expect(element(".portal-copy-message").textContent).toContain("copied"); expect(writeText.mock.calls[1]![0]).toContain("/app/clients?tab=portal&visit=73&portalPreview=studio-a%3Aportal-settings#settings");
    await click('[data-portal-focus="view"]'); await settle(); expect(element(".portal-admin-view h2").textContent).toBe("Admin portal preview"); expect(element("[data-portal-id]").dataset.portalId).toBe("studio-a:portal-settings");
    await click(".portal-admin-view>a"); await settle(); expect(window.location.search).toBe("?tab=portal&visit=73"); expect(window.location.hash).toBe("#settings"); expect(document.activeElement === element('[data-portal-focus="view"]')).toBe(true);
    await click('[data-portal-focus="help"]'); await click(".help-back"); await settle(); expect(window.location.search).toBe("?tab=portal&visit=73");
    await click('[data-portal-focus="brand"]'); await settle(); await click(".portal-brand-return"); await settle(); expect(document.activeElement === element('[data-portal-focus="brand"]')).toBe(true);
    await navigate("/app/clients?tab=portal&portalPreview=studio-b%3Aportal-settings&visit=73#settings"); await settle(); expect(element(".portal-admin-view h2").textContent).toBe("Portal preview not found"); expect(document.querySelector("[data-portal-id]")).toBeNull(); await click(".portal-admin-view>a"); await settle(); expect(window.location.search).toBe("?tab=portal&visit=73");
    Reflect.deleteProperty(navigator, "clipboard");
  });
  // 기능 : 헤더의 로컬 파일 초안·취소·오류·저장 ID·재시도와 IME 제출을 검증한다.
  it("preserves the saved header through draft cancel, invalid files and IME submit", async () => {
    vi.stubGlobal("createImageBitmap", vi.fn().mockRejectedValueOnce(new Error("decode failed")).mockResolvedValue({ close: vi.fn() })); vi.stubGlobal("URL", URL); vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:local-header"); vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
    // 기능 : 파일 picker의 선택 이벤트만 메모리 파일로 전달한다.
    async function select(file: File) { await act(async () => { const input = element<HTMLInputElement>('[aria-label="Choose portal header"]'); Object.defineProperty(input, "files", { configurable: true, value: [file] }); input.dispatchEvent(new Event("change", { bubbles: true })); }); }
    await choose('[aria-label="Portal scenario"]', "save-error"); await settle();
    await click(".client-portal-upload"); await select(new File(["image"], "first.png", { type: "image/png" })); expect(element('dialog [role="alert"]').textContent).toContain("Unable to read"); await click('dialog [role="alert"] button');
    await click('.portal-header-dialog [type="submit"]'); await settle(); expect(element('dialog [role="alert"]').textContent).toContain("Retry keeps"); await click('.portal-header-dialog [type="submit"]');
    // 이유 : 저장 뒤 재조회가 이어지므로 고정 지연 대신 실제 모달 종료를 기다린다.
    await waitFor(() => expect(document.querySelector("dialog")).toBeNull());
    const savedId = element("[data-header-id]").dataset.headerId; expect(savedId).toBeTruthy(); expect(element(".client-notice").textContent).toContain("settings updated");
    await click(".client-portal-upload"); await select(new File(["image"], "other.png", { type: "image/png" })); await click("dialog .dialog__close"); expect(element("[data-header-id]").dataset.headerId).toBe(savedId);
    await click(".client-portal-upload"); await select(new File(["text"], "invalid.txt", { type: "text/plain" })); expect(element<HTMLButtonElement>('.portal-header-dialog [type="submit"]').disabled).toBe(true); await click("dialog .dialog__close"); expect(element("[data-header-id]").dataset.headerId).toBe(savedId);
    await click(".client-portal-upload"); const form = element(".portal-header-dialog form"); await act(async () => { form.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })); form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); }); await settle(); expect(document.querySelector("dialog")).not.toBeNull();
    await click("dialog .dialog__close"); await click(".portal-enable"); await settle(); expect(element(".portal-enable").textContent).toBe("Enabled"); expect(element("[data-header-id]").dataset.headerId).toBe(savedId);
    await act(async () => router.navigate(-1));
  });
  // 기능 : 읽기 실패·권한 제한과 멤버 읽기를 구분하고 오래된 원본 노출을 차단한다.
  it("separates read failure, denied, missing and member reads", async () => {
    await choose('[aria-label="Portal scenario"]', "read-error"); await settle(); expect(element('[role="alert"]').textContent).toContain("Unable to load"); await click('[role="alert"] button'); await settle(); expect(element(".portal-enable")).toBeTruthy();
    await choose('[aria-label="Portal scenario"]', "denied"); await settle(); expect(document.querySelector(".client-portal-preview")).toBeNull();
    await choose('[aria-label="Portal scenario"]', "missing"); await settle(); expect(element('[role="alert"]').textContent).toContain("not found");
    await choose(".preview-tools label:first-of-type select", "preview-b"); await settle(); await waitFor(() => expect(element<HTMLButtonElement>(".portal-enable").disabled).toBe(true)); expect(element("[data-settings-id]").getAttribute("data-settings-id")).toBe("studio-b:portal-settings");
    await click('[data-portal-focus="view"]'); await settle(); expect(element(".portal-admin-view h2").textContent).toBe("Admin portal preview");
  });
});
