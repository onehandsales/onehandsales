import { act } from "react";
import { describe, expect, it } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "@/app/router/router";
import { searchItemText } from "../model/search-presentation";
import type { SearchItem } from "../model/search-types";

describe("TG05 localized navigation", () => {
  const app = setupPreviewApp("/app/clients?keep=tg05#origin", true, "ko");
  // 기능 : 언어 전환은 같은 검색 입력/객체/원래 주소를 유지하고 표시만 바꾼다.
  it("keeps search input, result identity and return context across languages", async () => {
    expect(app.element('.app-sidebar-desktop a[href="/app/clients"]').textContent).toBe("고객");
    await app.click(".global-search-trigger");
    await app.input(".global-search-input input", "1001");
    await app.waitFor(() => expect(app.element<HTMLButtonElement>('[data-search-kind="Invoice"]').disabled).toBe(false));
    const input = app.element<HTMLInputElement>(".global-search-input input");
    const row = app.element<HTMLElement>('[data-search-kind="Invoice"]'), id = row.dataset.searchId;
    expect(row.textContent).toContain("청구서");
    await act(async () => input.focus());
    await app.choose(".global-search-dialog .dialog__header select", "ja");
    expect(document.activeElement).toBe(input); expect(input.value).toBe("1001");
    expect(app.element('[data-search-kind="Invoice"]')).toBe(row);
    expect(row.textContent).toContain("請求書"); expect(row.dataset.searchId).toBe(id);
    await app.choose(".global-search-dialog .dialog__header select", "en");
    expect(row.textContent).toContain("Invoice"); expect(input.value).toBe("1001");
    await app.click('[data-search-kind="Invoice"]');
    await app.waitFor(() => expect(router.state.location.pathname).toBe("/app/invoices/" + encodeURIComponent(id!)));
    await app.click(".search-return");
    expect(router.state.location.search).toBe("?keep=tg05"); expect(router.state.location.hash).toBe("#origin");
  });
  // 기능 : 캐시된 조회 오류는 언어만 바뀌며 명시적 재시도 전에는 새 조회로 성공하지 않는다.
  it("translates cached errors without retry and preserves explicit retry", async () => {
    await act(async () => { const scenario = app.element<HTMLSelectElement>(".client-tools select"); scenario.value = "read-error"; scenario.dispatchEvent(new Event("change", { bubbles: true })); void router.navigate("/app/projects"); });
    await app.click(".global-search-trigger");
    await app.waitFor(() => expect(app.element(".global-search-dialog [role=alert]").textContent).toContain("불러오지 못했어요"));
    await app.choose(".global-search-dialog .dialog__header select", "ja");
    await app.settle();
    expect(app.element(".global-search-dialog [role=alert]").textContent).toContain("読み込めませんでした");
    await app.choose(".global-search-dialog .dialog__header select", "en");
    expect(app.element(".global-search-dialog [role=alert]").textContent).toContain("Unable to load search results");
    await app.click(".search-status .button");
    await app.waitFor(() => expect(app.element(".global-search-dialog").textContent).toContain("No recently viewed"));
  });
  // 기능 : 로그아웃 대기 중 언어 변경·취소가 기존 세션과 계정 메뉴를 유지한다.
  it("keeps the account session when a localized pending logout is cancelled", async () => {
    await app.choose('[aria-label="Authentication scenario"]', "slow");
    await app.click(".auth-account>button");
    await app.click(".auth-account-popover nav button");
    expect(app.element(".auth-cancel-logout").textContent).toBe("로그아웃 취소");
    await app.choose(".auth-account-popover select", "ja");
    expect(app.element(".auth-cancel-logout").textContent).toBe("ログアウトをキャンセル");
    await app.click(".auth-cancel-logout");
    await app.settle();
    expect(router.state.location.pathname).toBe("/app/clients");
    expect(app.element(".auth-account-popover nav button").textContent).toBe("ログアウト");
  });
  // 기능 : 날짜/통화/사용자 지정 상태를 표시할 때 원본 검색 레코드를 변경하지 않는다.
  it("formats metadata without mutating values or translating custom statuses", () => {
    const row: SearchItem = { kind: "Invoice", id: "id", path: "/app/invoices/id", title: "원문 Invoice", relation: "顧客", detail: "", terms: "", display: { status: "Drafted", invoice: { clientName: "원문", amount: 5517.75, currency: "USD", issued: "2026-12-10" } } };
    const before = structuredClone(row);
    expect(searchItemText(row, "ko").title).toBe("원문 청구서");
    expect(searchItemText(row, "ja").detail).toContain("5,517.75");
    expect(searchItemText(row, "en").detail).toContain("Dec 10, 2026");
    expect(row).toEqual(before);
    expect(searchItemText({ ...row, display: { status: "Done", customStatus: true } }, "ko").detail).toBe("Done");
  });
});
