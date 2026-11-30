import { act } from "react";
import { describe, expect, it } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "@/app/router/router";
const start = "/app?timelineFrom=2024-02-01&timelineTo=2024-02-29&timeFrom=2024-02-06&timeTo=2024-02-07&external=keep#dashboard";
describe("G72 dashboard connections", () => {
  const app = setupPreviewApp(start);
  it("reads saved time, opens matching timeline invoice and restores dashboard/search origin", async () => {
    await app.waitFor(() => expect(app.element(".dashboard-time-totals").textContent).toContain("01:00:07")); expect(app.element(".dashboard-time-totals").textContent).toContain("$20.04");
    await app.click('.dashboard-timeline-point>button'); const link = app.element<HTMLAnchorElement>('.dashboard-document-popover a'); const expected = new URL(link.href).pathname;
    await app.click('.dashboard-document-popover a'); await app.waitFor(() => expect(router.state.location.pathname).toBe(expected)); await app.click('.search-return'); expect(router.state.location.search).toContain('external=keep'); expect(router.state.location.hash).toBe('#dashboard');
    await app.click('.global-search-trigger'); await app.input('[aria-label="Search Bonsai"]','Design'); await app.waitFor(() => expect(app.element<HTMLButtonElement>('[data-search-kind="Project"]').disabled).toBe(false)); await app.click('[data-search-kind="Project"]'); await app.waitFor(() => expect(app.element('.search-return').textContent).toBe('Back to search origin')); await app.click('.search-return'); expect(router.state.location.pathname).toBe('/app'); expect(router.state.location.hash).toBe('#dashboard');
  });
  it("recovers invalid periods, discards history drafts and prevents composition submit", async () => {
    await app.navigate('/app?timeFrom=2024-02-30&timeTo=2024-03-01&external=keep#dashboard'); await app.waitFor(() => expect(app.element('[aria-label="Dashboard time"]').textContent).toContain('Invalid time period'));
    await app.click('[aria-label="Dashboard time"] [role="alert"] button'); expect(router.state.location.search).not.toContain('2024-02-30'); expect(router.state.location.hash).toBe('#dashboard');
    await app.navigate(start); await app.input('[aria-label="time from"]','2024-02-05'); const field = app.element('[aria-label="time from"]');
    await act(async () => field.dispatchEvent(new CompositionEvent('compositionstart', {bubbles:true}))); await app.click('[aria-label="time period"] button'); expect(router.state.location.search).toContain('timeFrom=2024-02-06');
    await app.navigate(start+'&changed=1'); await app.waitFor(() => expect(app.element<HTMLInputElement>('[aria-label="time from"]').value).toBe('2024-02-06'));
  });
  it("opens the existing invoice draft path and bank introduction without creating records", async () => {
    await app.click('.setup-shortcuts a[href="/app/invoices?view=create"]'); await app.waitFor(() => expect(document.querySelector('dialog')).not.toBeNull()); await app.click('dialog [aria-label="Close dialog"]'); await app.click('.search-return');
    await app.click('[aria-label="Expense promotion"]'); await app.click('.dashboard-promo a'); await app.waitFor(() => expect(router.state.location.search).toContain('bank=connect')); await app.waitFor(() => expect(app.element<HTMLButtonElement>('.ledger-bank-card button').disabled).toBe(false)); await app.click('.ledger-bank-card button'); await app.waitFor(() => expect(document.querySelector('dialog')).not.toBeNull()); await app.click('dialog [aria-label="Close dialog"]'); await app.click('.search-return'); expect(router.state.location.pathname).toBe('/app'); expect(router.state.location.hash).toBe('#dashboard');
  });
  it("projects one saved task event, keeps finance on time denial and restores keyboard period focus", async () => {
    await app.waitFor(() => expect(app.element(".dashboard-time-totals").textContent).toContain("01:00:07"));
    const task = app.element("[data-dashboard-task-id]").dataset.dashboardTaskId!;
    await app.click(`[data-dashboard-task-id="${task}"] input`);
    await app.waitFor(() => expect(document.querySelector(`[data-activity-id^="task:${task}:"]`)).not.toBeNull());
    const ids = Array.from(document.querySelectorAll("[data-activity-id]")).map(row => row.getAttribute("data-activity-id"));
    await app.navigate(start); await app.waitFor(() => expect(Array.from(document.querySelectorAll("[data-activity-id]")).map(row => row.getAttribute("data-activity-id"))).toEqual(ids));
    await app.input('[aria-label="time from"]', '2024-02-07'); await app.click('[data-dashboard-period="time"]');
    await app.waitFor(() => expect(document.activeElement).toBe(app.element('[data-dashboard-period="time"]')));
    await app.waitFor(() => expect(app.element(".dashboard-time-totals").textContent).toContain("00:00:00"));
    await app.choose('.app-local-tools>.preview-tools:last-child select','denied');
    await app.waitFor(() => expect(app.element('[aria-label="Dashboard time"]').textContent).toContain('unavailable'));
    expect(app.element('[data-dashboard-finance="Other Income"]').textContent).toContain('$100.00');
    expect(document.querySelector('.dashboard-time-totals')).toBeNull();
  });
});
