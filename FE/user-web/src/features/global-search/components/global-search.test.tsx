import { act } from "react";
import { describe, expect, it } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "@/app/router/router";
describe("G71 global search navigation", () => {
  const app = setupPreviewApp("/app/projects?external=keep#origin");
  it("synchronizes keyboard focus and selection when returning to a Go To option", async () => {
    await app.click('.global-search-trigger'); await app.input('[aria-label="Search Bonsai"]', 'c');
    await app.waitFor(() => expect(app.element<HTMLButtonElement>('[data-search-kind]').disabled).toBe(false));
    const entity = app.element<HTMLButtonElement>('[data-search-kind]');
    const navigation = app.element<HTMLButtonElement>('[role="option"]:not([data-search-kind])');
    await act(async () => entity.focus()); expect(entity.getAttribute('aria-selected')).toBe('true');
    await act(async () => navigation.focus());
    expect(navigation.getAttribute('aria-selected')).toBe('true'); expect(entity.getAttribute('aria-selected')).toBe('false');
    expect(app.element('[aria-label="Search Bonsai"]').getAttribute('aria-activedescendant')).toBe(navigation.id);
  });
  it("loads matching entities, opens the selected ID and restores origin with recent views", async () => {
    await app.click(".global-search-trigger"); await app.waitFor(() => expect(app.element(".global-search-dialog").textContent).toContain("No recently viewed"));
    await app.input('[aria-label="Search Bonsai"]', "design"); await app.waitFor(() => expect(app.element<HTMLButtonElement>('[data-search-kind="Project"]').disabled).toBe(false));
    const id = app.element('[data-search-kind="Project"]').dataset.searchId!; await app.click('[data-search-kind="Project"]'); await app.waitFor(() => expect(router.state.location.pathname).toBe(`/app/projects/${encodeURIComponent(id)}`)); await app.waitFor(() => expect(app.element(".project-detail-header, .project-header, .project-detail-heading")).toBeTruthy());
    await app.click(".search-return"); expect(router.state.location.search).toBe("?external=keep"); expect(router.state.location.hash).toBe("#origin");
    await app.click(".global-search-trigger"); await app.waitFor(() => expect(app.element('[data-search-kind="Project"]').dataset.searchId).toBe(id));
  });
  it("blocks stale and IME submission, cancels on history, and keeps shortcuts out of other inputs", async () => {
    await app.click(".global-search-trigger"); await app.input('[aria-label="Search Bonsai"]', "Doe"); await app.waitFor(() => expect(app.element('[data-search-kind="Invoice"]')).toBeTruthy());
    await app.input('[aria-label="Search Bonsai"]', "no-result-정말없음"); expect(app.element<HTMLButtonElement>('[data-search-kind="Invoice"]').disabled).toBe(true);
    await act(async () => app.element('[aria-label="Search Bonsai"]').dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", isComposing: true, bubbles: true }))); expect(router.state.location.pathname).toBe("/app/projects");
    await app.waitFor(() => expect(app.element(".global-search-dialog").textContent).toContain("No results found")); await app.navigate("/app/clients"); await app.waitFor(() => expect(document.querySelector(".global-search-dialog")).toBeNull());
    await act(async () => window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: true, bubbles: true }))); await app.waitFor(() => expect(app.element(".global-search-dialog")).toBeTruthy());
    await app.click('.global-search-dialog [aria-label="Close dialog"]'); expect(document.querySelector(".global-search-dialog")).toBeNull();
  });
  it("opens captured invoices as read-only records with the same source ID", async () => {
    await app.click(".global-search-trigger"); await app.input('[aria-label="Search Bonsai"]', "1001"); await app.waitFor(() => expect(app.element<HTMLButtonElement>('[data-search-kind="Invoice"]').disabled).toBe(false)); const id = app.element('[data-search-kind="Invoice"]').dataset.searchId;
    await app.click('[data-search-kind="Invoice"]'); await app.waitFor(() => expect(app.element('[data-invoice-id]').dataset.invoiceId).toBe(id)); expect(app.element("#main-content").textContent).toContain("read-only");
  });
});
