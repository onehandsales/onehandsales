import { act } from "react";
import { expect, it, vi } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "./router";
const { element, click, choose, input, navigate, settle, waitFor } = setupPreviewApp("/app/settings/profile?keep=1#profile");
// 기능 : 개인 폼의 명시적 저장과 재조회 완료를 기다린 뒤 안내·회사 설정 왕복·사용자 표시를 확인한다.
it("saves personal display fields, preserves context and leaves company settings independent", async () => {
  expect(element<HTMLInputElement>('[name="title"]').value).toBe(""); expect(element<HTMLInputElement>('[name="title"]').placeholder).toBe("Operations Director");
  await input('[name="firstName"]', "지은"); await input('[name="title"]', "Draft"); await click(".company-edit-actions button"); expect(element<HTMLInputElement>('[name="title"]').value).toBe("");
  await input('[name="firstName"]', "지은"); await input('[name="email"]', "jieun@example.test"); await click(".company-save");
  await waitFor(() => {
    expect(element("[data-profile-revision]").getAttribute("data-profile-revision")).toBe("1");
    expect(element(".company-save-notice").textContent).toContain("updated successfully");
    expect(element<HTMLButtonElement>(".company-save").disabled).toBe(false);
  });
  await click('[aria-label="Dismiss account update"]'); expect(document.activeElement).toBe(element(".company-save"));
  await click('.company-account-nav a[href^="/app/settings/company"]'); await settle(); expect(element<HTMLInputElement>('[aria-label="Company Name"]').value).toBe("Studio A"); expect(router.state.location.search).toBe("?keep=1"); expect(router.state.location.hash).toBe("#profile");
  await click('.company-account-nav a[href^="/app/settings/profile"]'); await settle(); expect(element<HTMLInputElement>('[name="firstName"]').value).toBe("지은"); expect(element(".auth-account>button").getAttribute("aria-label")).toContain("지은");
});
// 기능 : 실패 후 최초 입력 재시도와 이력 이동의 미저장 초안 폐기를 확인한다.
it("retries unchanged intent and discards stale history drafts", async () => {
  await choose(".company-tools select", "save-error"); await settle(); await input('[name="title"]', "Saved title"); await click(".company-save"); await settle(); expect(element(".company-error").textContent).toContain("original input");
  await click(".company-save"); await settle(); expect(element("[data-profile-revision]").getAttribute("data-profile-revision")).toBe("1");
  await input('[name="title"]', "Unsaved"); expect(document.querySelector(".company-save-notice")).toBeNull();
  await navigate("/app/settings/profile?keep=2#next"); await settle(); expect(element<HTMLInputElement>('[name="title"]').value).toBe("Saved title");
  await act(async () => router.navigate(-1)); await settle(); expect(element<HTMLInputElement>('[name="title"]').value).toBe("Saved title");
});
// 기능 : Save 이전 취소와 확정 뒤 재조회 취소의 다른 결과를 검증한다.
it("preserves committed revision when cancelling readback and does not steal moved focus", async () => {
  vi.useFakeTimers(); try {
  await choose(".company-tools select", "slow"); await act(async () => { await vi.advanceTimersByTimeAsync(1100); }); await input('[name="title"]', "Before commit"); await click(".company-save"); await click(".company-edit-actions button"); await act(async () => { await vi.advanceTimersByTimeAsync(1100); }); expect(element<HTMLInputElement>('[name="title"]').value).toBe("");
  await input('[name="title"]', "Committed"); await click(".company-save"); await act(async () => { await vi.advanceTimersByTimeAsync(1100); }); expect(element("[data-profile-revision]").getAttribute("data-profile-revision")).toBe("1");
  await click(".company-edit-actions button"); expect(element<HTMLInputElement>('[name="title"]').value).toBe("Committed");
  await click(".company-save"); const target = element<HTMLElement>(".company-account-nav a"); await act(async () => target.focus()); await act(async () => { await vi.advanceTimersByTimeAsync(2200); }); expect(document.activeElement).toBe(target);
  expect(element("[data-profile-revision]").getAttribute("data-profile-revision")).toBe("1");
  } finally { vi.useRealTimers(); }
});
// 기능 : 사진 선택·제거·오류·취소를 실제 Save와 분리하고 디코딩 대체 검증임을 명시한다.
it("keeps a saved photo through invalid selection, draft removal and cancellation", async () => {
  vi.stubGlobal("createImageBitmap", vi.fn(async () => ({ close() {} }))); vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:profile"); const revoke = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  // 기능 : OS 파일 선택창 대신 메모리 File을 전달한다.
  async function pick(file?: File) { await act(async () => { const node = element<HTMLInputElement>('input[type="file"]'); Object.defineProperty(node, "files", { configurable: true, value: file ? [file] : [] }); node.dispatchEvent(new Event("change", { bubbles: true })); }); }
  await input('[name="title"]', "Kept"); await pick(new File(["image"], "profile.png", { type: "image/png" })); expect(element("[data-photo-id]").getAttribute("data-photo-id")).toBe("");
  await click(".company-save"); await settle(); const id = element("[data-photo-id]").getAttribute("data-photo-id"); expect(id).toContain("preview-a:profile:photo:");
  await pick(); expect(element<HTMLImageElement>(".personal-photo img").src).toBe("blob:profile"); await pick(new File([], "bad.png", { type: "image/png" })); expect(element<HTMLButtonElement>(".company-save").disabled).toBe(true);
  await click(".company-edit-actions button"); expect(element<HTMLInputElement>('[name="title"]').value).toBe("Kept"); expect(element("[data-photo-id]").getAttribute("data-photo-id")).toBe(id);
  await click('[aria-label="Remove profile picture"]'); expect(revoke).toHaveBeenCalled(); await navigate("/app/settings/profile?again=1"); await settle(); expect(element("[data-photo-id]").getAttribute("data-photo-id")).toBe(id);
  await click('[aria-label="Remove profile picture"]'); await click(".company-save"); await settle(); expect(element("[data-photo-id]").getAttribute("data-photo-id")).toBe("");
});
// 기능 : 합성 IME 중 제출·조회 실패 재시도·사용자 변경의 데이터 격리를 확인한다.
it("guards synthetic composition and restores retry focus without showing a previous user", async () => {
  await input('[name="firstName"]', "한글"); await act(async () => element('[name="firstName"]').dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }))); await click(".company-save"); await settle(); expect(element("[data-profile-revision]").getAttribute("data-profile-revision")).toBe("0");
  await act(async () => element('[name="firstName"]').dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }))); await click(".company-save"); await settle();
  await choose(".company-tools select", "read-error"); await settle(); await act(async () => element(".company-read-state button").focus()); await click(".company-read-state button"); await waitFor(() => expect(document.activeElement).toBe(element(".company-save")));
  await choose(".preview-tools label:first-of-type select", "preview-b"); await settle(); expect(element<HTMLInputElement>('[name="firstName"]').value).toBe("Blair"); expect(element("[data-profile-id]").getAttribute("data-profile-id")).toBe("preview-b:profile");
});
// 기능 : 늦은 디코딩 결과는 더 최근 사진 선택이나 다른 사용자에게 적용되지 않는다.
it("drops stale image decoding and preserves the newest selected file", async () => {
  let resolveOld: ((value: { close(): void }) => void) | undefined;
  vi.stubGlobal("createImageBitmap", vi.fn().mockImplementationOnce(() => new Promise(resolve => { resolveOld = resolve; })).mockResolvedValue({ close() {} }));
  vi.spyOn(URL, "createObjectURL").mockImplementation(file => `blob:${(file as File).name}`); vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  // 기능 : 순서가 뒤바뀐 파일 완료를 메모리 대체로 전달한다.
  async function pick(name: string) { await act(async () => { const node = element<HTMLInputElement>('input[type="file"]'); Object.defineProperty(node, "files", { configurable: true, value: [new File(["image"], name, { type: "image/png" })] }); node.dispatchEvent(new Event("change", { bubbles: true })); }); }
  await pick("old.png"); await pick("new.png"); await act(async () => resolveOld?.({ close() {} }));
  expect(element<HTMLImageElement>(".personal-photo img").src).toBe("blob:new.png");
  await choose(".preview-tools label:first-of-type select", "preview-b"); await settle(); expect(document.querySelector(".personal-photo img")).toBeNull();
});

// 기능 : 디코딩 재시도 버튼이 사라져도 초점을 보존하고 늦은 완료는 이동한 초점을 빼앗지 않는다.
it("keeps keyboard focus when retrying image decoding without committing the photo", async () => {
  let finish: ((value: { close(): void }) => void) | undefined;
  vi.stubGlobal("createImageBitmap", vi.fn().mockRejectedValueOnce(new Error("Decode failed")).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; })));
  vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:retried-photo"); vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  await input('[name="title"]', "Preserved draft");
  await act(async () => {
    const file = element<HTMLInputElement>('input[type="file"]');
    Object.defineProperty(file, "files", { configurable: true, value: [new File(["image"], "retry.png", { type: "image/png" })] });
    file.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await act(async () => element(".personal-photo [role=alert] button").focus());
  await click(".personal-photo [role=alert] button");
  expect(document.activeElement).toBe(element('[aria-label="Update Image"]'));
  const title = element<HTMLInputElement>('[name="title"]'); await act(async () => title.focus());
  await act(async () => finish?.({ close() {} }));
  expect(document.activeElement).toBe(title); expect(title.value).toBe("Preserved draft");
  expect(element<HTMLImageElement>(".personal-photo img").src).toBe("blob:retried-photo");
  expect(element("[data-photo-id]").getAttribute("data-photo-id")).toBe("");
  await click(".company-edit-actions button"); expect(document.querySelector(".personal-photo img")).toBeNull();
});
