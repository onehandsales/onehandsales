import { act } from "react";
import { describe, expect, it } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "@/app/router/router";

// 기능 : 제거되기 전 렌더의 이벤트를 보관하여 정리 직전과 재열기 경계를 검증한다.
function handlers<T>(node: HTMLElement): T { return Reflect.get(node, Object.keys(node).find(key => key.startsWith("__reactProps"))!) as T; }

describe("G71 current search visit", () => {
  const app = setupPreviewApp("/app/projects?external=keep#origin", true);
  // 기능 : 현재 원본에서 확정된 프로젝트 결과를 준비한다.
  async function ready() {
    await app.click(".global-search-trigger"); await app.input('[aria-label="Search OneHand CRM"]', "design");
    await app.waitFor(() => expect(app.element<HTMLButtonElement>('[data-search-kind="Project"]').disabled).toBe(false));
  }
  it("rejects an old result immediately after closing and after reopening", async () => {
    await ready(); const choose = handlers<{ onClick(): void }>(app.element('[data-search-kind="Project"]')).onClick;
    await act(async () => { app.element('.global-search-dialog [aria-label="Close dialog"]').click(); choose(); });
    expect(router.state.location.pathname).toBe("/app/projects");
    await app.click(".global-search-trigger"); await act(async () => choose());
    expect(router.state.location.pathname).toBe("/app/projects"); expect(app.element<HTMLInputElement>('[aria-label="Search OneHand CRM"]').value).toBe("");
  });
  it("rejects previous rows immediately after route navigation", async () => {
    await ready(); const choose = handlers<{ onClick(): void }>(app.element('[data-search-kind="Project"]')).onClick;
    await act(async () => { void router.navigate("/app/clients?stay=1"); choose(); });
    expect(router.state.location.pathname).toBe("/app/clients"); expect(router.state.location.search).toBe("?stay=1");
  });
  it("starts an empty opening when close and reopen are batched together", async () => {
    await ready();
    const close = handlers<{ onClick(): void }>(app.element('.global-search-dialog [aria-label="Close dialog"]')).onClick;
    const choose = handlers<{ onClick(): void }>(app.element('[data-search-kind="Project"]')).onClick;
    await act(async () => { close(); app.element('.global-search-trigger').click(); });
    expect(app.element<HTMLInputElement>('[aria-label="Search OneHand CRM"]').value).toBe('');
    await act(async () => { close(); choose(); });
    expect(router.state.location.pathname).toBe('/app/projects');
    expect(app.element('.global-search-dialog')).toBeTruthy();
    await app.waitFor(() => expect(app.element('.global-search-dialog').textContent).toContain('No recently viewed items yet'));
    await app.input('[aria-label="Search OneHand CRM"]', 'another');
    await act(async () => { app.element('.global-search-dialog [aria-label="Close dialog"]').click(); window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true })); });
    expect(app.element<HTMLInputElement>('[aria-label="Search OneHand CRM"]').value).toBe('');
    const other = document.createElement('dialog'); other.open = true; document.body.append(other);
    try {
      await act(async () => { app.element('.global-search-dialog [aria-label="Close dialog"]').click(); app.element('.global-search-trigger').click(); });
      expect(document.querySelector('.global-search-dialog')).toBeNull();
    } finally { other.remove(); }
  });
  it("blocks composition-end Enter and keeps a newer composition active", async () => {
    await ready(); const field = app.element<HTMLInputElement>('[aria-label="Search OneHand CRM"]');
    await act(async () => {
      field.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
      field.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
      field.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    });
    expect(router.state.location.pathname).toBe("/app/projects");
    await act(async () => {
      field.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
      field.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
      field.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
    });
    await app.settle(250); await act(async () => field.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })));
    expect(router.state.location.pathname).toBe("/app/projects");
  });
  it("blocks previous results in the same turn as a new input", async () => {
    await ready(); const choose = handlers<{ onClick(): void }>(app.element('[data-search-kind="Project"]')).onClick;
    const field = app.element<HTMLInputElement>('[aria-label="Search OneHand CRM"]');
    await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(field, "no-result"); field.dispatchEvent(new Event("input", { bubbles: true })); choose(); });
    expect(router.state.location.pathname).toBe("/app/projects");
    await app.waitFor(() => expect(app.element(".global-search-dialog").textContent).toContain("No results found"));
  });
  it("allows only one navigation from repeated result selection", async () => {
    await ready(); const choose = handlers<{ onClick(): void }>(app.element('[data-search-kind="Project"]')).onClick;
    const origin = router.state.location.key;
    await act(async () => { choose(); choose(); });
    await act(async () => router.navigate(-1)); expect(router.state.location.key).toBe(origin);
  });
  it("does not revive a saved row handler after the same search text is typed again", async () => {
    await ready(); const choose = handlers<{ onClick(): void }>(app.element('[data-search-kind="Project"]')).onClick;
    await app.input('[aria-label="Search OneHand CRM"]', 'another'); await app.input('[aria-label="Search OneHand CRM"]', 'design');
    await act(async () => choose()); expect(router.state.location.pathname).toBe('/app/projects');
    await app.waitFor(() => expect(app.element<HTMLButtonElement>('[data-search-kind="Project"]').disabled).toBe(false));
    await app.click('[data-search-kind="Project"]'); expect(router.state.location.pathname).toContain('/app/projects/');
  });
  it("rejects path traversal in search return data", async () => {
    await ready(); await app.click('[data-search-kind="Project"]'); const location = router.state.location;
    await act(async () => router.navigate(location.pathname, { state: { ...location.state, searchReturn: { ...location.state.searchReturn, pathname: "/app/../support" } } }));
    expect(document.querySelector(".search-return")).toBeNull();
  });
  it("preserves origin through project and client links and allows a later history return", async () => {
    await act(async () => router.navigate("/app/projects?external=keep#origin", { state: { nested: { keep: "source" } } }));
    await ready(); await app.click('[data-search-kind="Project"]');
    await app.waitFor(() => expect(app.element('.project-context-row a')).toBeTruthy());
    await app.click('.project-context-row a');
    await app.waitFor(() => expect(app.element('.client-project-list a')).toBeTruthy());
    expect(app.element('.search-return')).toBeTruthy(); await app.click('.client-project-list a');
    await app.click('.search-return'); expect(router.state.location.state).toEqual({ nested: { keep: "source" } });
    expect(router.state.location.search).toBe("?external=keep"); expect(router.state.location.hash).toBe("#origin");
    await act(async () => router.navigate(-1)); await app.click('.search-return');
    expect(router.state.location.pathname).toBe('/app/projects');
  });
  it("clears the search on domain scenario change and rejects stale input and close", async () => {
    await ready(); const field = app.element<HTMLInputElement>('[aria-label="Search OneHand CRM"]');
    const oldClose = handlers<{ onClick(): void }>(app.element('.global-search-dialog [aria-label="Close dialog"]')).onClick;
    await app.choose('[aria-label="Project scenario"]', 'slow');
    expect(document.querySelector('.global-search-dialog')).toBeNull();
    await app.click('.global-search-trigger'); await app.input('[aria-label="Search OneHand CRM"]', 'new draft');
    await act(async () => { oldClose(); field.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true })); });
    expect(app.element<HTMLInputElement>('[aria-label="Search OneHand CRM"]').value).toBe('new draft');
  });
  it("rejects old events immediately after workspace change", async () => {
    await ready(); const choose = handlers<{ onClick(): void }>(app.element('[data-search-kind="Project"]')).onClick;
    const workspace = app.element<HTMLSelectElement>('.preview-tools label:nth-of-type(2) select');
    await act(async () => { workspace.value = 'studio-a-two'; workspace.dispatchEvent(new Event('change', { bubbles: true })); choose(); });
    expect(router.state.location.pathname).toBe('/app/projects'); expect(document.querySelector('.global-search-dialog')).toBeNull();
    await app.click('.global-search-trigger'); expect(app.element<HTMLInputElement>('[aria-label="Search OneHand CRM"]').value).toBe('');
  });
  it("retries a real reader error without recording a visit and ignores a closed Retry", async () => {
    await app.navigate('/app/clients');
    const scenario = app.element<HTMLSelectElement>('.client-tools select');
    await act(async () => { scenario.value = 'read-error'; scenario.dispatchEvent(new Event('change', { bubbles: true })); void router.navigate('/app/projects'); });
    await app.click('.global-search-trigger');
    await app.waitFor(() => expect(app.element('.global-search-dialog [role="alert"]').textContent).toContain('Unable to load search results'));
    const button = app.element('.global-search-dialog [role="alert"] button');
    const retry = handlers<{ onClick(): void }>(button).onClick;
    const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    await act(async () => { button.focus(); button.dispatchEvent(enter); }); expect(enter.defaultPrevented).toBe(false);
    await act(async () => button.click());
    await app.waitFor(() => expect(app.element('.global-search-dialog').textContent).toContain('No recently viewed items yet'));
    await act(async () => retry()); await app.settle(30);
    expect(app.element('.global-search-dialog').textContent).not.toContain('Searching…');
    await app.click('.global-search-dialog [aria-label="Close dialog"]'); await app.click('.global-search-trigger');
    await app.input('[aria-label="Search OneHand CRM"]', 'design');
    await app.waitFor(() => expect(app.element<HTMLButtonElement>('[data-search-kind="Project"]').disabled).toBe(false));
    await act(async () => retry()); expect(app.element<HTMLButtonElement>('[data-search-kind="Project"]').disabled).toBe(false);
  });
  it("does not record a missing detail and excludes denied recent references", async () => {
    await app.navigate('/app/projects/not-a-real-id'); await app.settle();
    await app.click('.global-search-trigger');
    await app.waitFor(() => expect(app.element('.global-search-dialog').textContent).toContain('No recently viewed items yet'));
    await app.click('.global-search-dialog [aria-label="Close dialog"]');
    await ready(); await app.click('[data-search-kind="Project"]'); await app.settle();
    await app.choose('[aria-label="Project scenario"]', 'denied'); await app.settle();
    await app.click('.global-search-trigger');
    await app.waitFor(() => expect(app.element('.global-search-dialog').textContent).toContain('No recently viewed items yet'));
    expect(document.querySelector('[data-search-kind="Project"]')).toBeNull();
  });
  it("keeps focus outside the dialog and returns focus after explicit Escape", async () => {
    const trigger = app.element('.global-search-trigger'); await act(async () => trigger.focus()); await ready();
    await act(async () => app.element('[aria-label="Search OneHand CRM"]').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
    expect(document.querySelector('.global-search-dialog')).toBeNull(); expect(document.activeElement).toBe(trigger);
    await app.click('.global-search-trigger'); const outside = app.element('.preview-tools label:first-of-type select');
    await act(async () => outside.focus()); await app.settle(40); expect(document.activeElement).toBe(outside);
    await app.click('.global-search-dialog [aria-label="Close dialog"]'); expect(document.activeElement).toBe(outside);
  });
  it("suppresses shortcut conflicts, handles arrows and closes on a new same-path visit", async () => {
    const outside = app.element('.preview-tools label:first-of-type select');
    await act(async () => outside.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true })));
    expect(document.querySelector('.global-search-dialog')).toBeNull();
    await act(async () => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, repeat: true })));
    expect(document.querySelector('.global-search-dialog')).toBeNull();
    await ready(); const input = app.element('[aria-label="Search OneHand CRM"]');
    await act(async () => { input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })); input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })); });
    expect(input.getAttribute('aria-activedescendant')).toBe(app.element('[role="option"][aria-selected="true"]').id);
    await app.navigate('/app/projects?external=keep#origin'); expect(document.querySelector('.global-search-dialog')).toBeNull();
    await app.click('.global-search-trigger'); expect(app.element<HTMLInputElement>('[aria-label="Search OneHand CRM"]').value).toBe('');
  });
});
