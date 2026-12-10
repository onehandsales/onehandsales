import { act } from "react";
import { describe, expect, it } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "@/app/router/router";
describe("G71 global search navigation", () => {
  const app = setupPreviewApp("/app/projects?external=keep#origin");
  it("synchronizes keyboard focus and selection when returning to a Go To option", async () => {
    await app.click('.global-search-trigger'); await app.input('[aria-label="Search OneHand CRM"]', 'c');
    await app.waitFor(() => expect(app.element<HTMLButtonElement>('[data-search-kind]').disabled).toBe(false));
    const entity = app.element<HTMLButtonElement>('[data-search-kind]');
    const navigation = app.element<HTMLButtonElement>('[role="option"]:not([data-search-kind])');
    await act(async () => entity.focus()); expect(entity.getAttribute('aria-selected')).toBe('true');
    await act(async () => navigation.focus());
    expect(navigation.getAttribute('aria-selected')).toBe('true'); expect(entity.getAttribute('aria-selected')).toBe('false');
    expect(app.element('[aria-label="Search OneHand CRM"]').getAttribute('aria-activedescendant')).toBe(navigation.id);
  });
  it("loads matching entities, opens the selected ID and restores origin with recent views", async () => {
    await app.click(".global-search-trigger"); await app.waitFor(() => expect(app.element(".global-search-dialog").textContent).toContain("No recently viewed"));
    await app.input('[aria-label="Search OneHand CRM"]', "design"); await app.waitFor(() => expect(app.element<HTMLButtonElement>('[data-search-kind="Project"]').disabled).toBe(false));
    const id = app.element('[data-search-kind="Project"]').dataset.searchId!; await app.click('[data-search-kind="Project"]'); await app.waitFor(() => expect(router.state.location.pathname).toBe(`/app/projects/${encodeURIComponent(id)}`)); await app.waitFor(() => expect(app.element(".project-detail-header, .project-header, .project-detail-heading")).toBeTruthy());
    await app.click(".search-return"); expect(router.state.location.search).toBe("?external=keep"); expect(router.state.location.hash).toBe("#origin");
    await app.click(".global-search-trigger"); await app.waitFor(() => expect(app.element('[data-search-kind="Project"]').dataset.searchId).toBe(id));
  });
  it("blocks stale and IME submission, cancels on history, and keeps shortcuts out of other inputs", async () => {
    await app.click(".global-search-trigger"); await app.input('[aria-label="Search OneHand CRM"]', "Doe"); await app.waitFor(() => expect(app.element('[data-search-kind="Invoice"]')).toBeTruthy());
    await app.input('[aria-label="Search OneHand CRM"]', "no-result-정말없음"); expect(app.element<HTMLButtonElement>('[data-search-kind="Invoice"]').disabled).toBe(true);
    await act(async () => app.element('[aria-label="Search OneHand CRM"]').dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", isComposing: true, bubbles: true }))); expect(router.state.location.pathname).toBe("/app/projects");
    await app.waitFor(() => expect(app.element(".global-search-dialog").textContent).toContain("No results found")); await app.navigate("/app/clients"); await app.waitFor(() => expect(document.querySelector(".global-search-dialog")).toBeNull());
    await act(async () => window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: true, bubbles: true }))); await app.waitFor(() => expect(app.element(".global-search-dialog")).toBeTruthy());
    await app.click('.global-search-dialog [aria-label="Close dialog"]'); expect(document.querySelector(".global-search-dialog")).toBeNull();
  });
  // 기능 : 실제 Mac에서 관찰한 조합 종료·keyup 뒤의 즉시 Escape 재전달이 검색을 닫지 않게 한다.
  it("B03 keeps search open for the immediate post-composition Escape echo", async () => {
    await app.click(".global-search-trigger");
    const input = app.element('[aria-label="Search OneHand CRM"]');
    // 기능 : 원래 시각이 같은 조합 키 재전달과 별도 키 입력을 구분해 실제 OS 순서를 재현한다.
    function key(type: string, composing: boolean, time: number) {
      const event = new KeyboardEvent(type, { key: "Escape", keyCode: composing ? 229 : 27, isComposing: composing, bubbles: true, cancelable: true });
      Object.defineProperty(event, "timeStamp", { value: time }); input.dispatchEvent(event); return event;
    }
    await act(async () => {
      input.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
      expect(key("keydown", true, 1000).defaultPrevented).toBe(true);
      input.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true, data: "가" }));
    });
    await act(async () => { key("keyup", false, 1000); expect(key("keydown", false, 1000).defaultPrevented).toBe(true); });
    expect(document.querySelector(".global-search-dialog")).not.toBeNull();
    await act(async () => key("keydown", false, 1001));
    expect(document.querySelector(".global-search-dialog")).toBeNull();
    await app.click(".global-search-trigger");
    await act(async () => app.element('[aria-label="Search OneHand CRM"]').dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })));
    expect(document.querySelector(".global-search-dialog")).toBeNull();
  });
  // 기능 : 조합 확인 키 뒤의 독립된 일반 Enter는 현재 조회 결과의 이동을 계속 허용한다.
  it("B03 preserves deliberate Enter after a composition confirmation", async () => {
    await app.click(".global-search-trigger");
    const input = app.element('[aria-label="Search OneHand CRM"]');
    await act(async () => {
      input.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
      const confirmation = new KeyboardEvent("keydown", { key: "Enter", keyCode: 229, isComposing: true, bubbles: true, cancelable: true });
      Object.defineProperty(confirmation, "timeStamp", { value: 1000 }); input.dispatchEvent(confirmation);
      input.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
    });
    await app.input('[aria-label="Search OneHand CRM"]', "contracts");
    await app.waitFor(() => expect(app.element<HTMLButtonElement>('[role="option"]:not([data-search-kind])').disabled).toBe(false));
    await act(async () => {
      const enter = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
      Object.defineProperty(enter, "timeStamp", { value: 1100 }); input.dispatchEvent(enter);
    });
    await app.waitFor(() => expect(router.state.location.pathname).toBe("/app/contracts"));
  });
  it("opens captured invoices as read-only records with the same source ID", async () => {
    await app.click(".global-search-trigger"); await app.input('[aria-label="Search OneHand CRM"]', "1001"); await app.waitFor(() => expect(app.element<HTMLButtonElement>('[data-search-kind="Invoice"]').disabled).toBe(false)); const id = app.element('[data-search-kind="Invoice"]').dataset.searchId;
    await app.click('[data-search-kind="Invoice"]'); await app.waitFor(() => expect(app.element('[data-invoice-id]').dataset.invoiceId).toBe(id)); expect(app.element("#main-content").textContent).toContain("read-only");
  });
});
