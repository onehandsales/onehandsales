import { act } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import * as bookkeeping from "@/features/bookkeeping";
import { router } from "@/app/router/router";
import { setupPreviewApp } from "@/test/preview-app";

const createStore = bookkeeping.createBookkeepingStore;
// 기능 : 달력 빠른 기간 표본의 기준 시각만 고정하고 실제 앱·저장소 수명은 유지한다.
beforeEach(function clock() { vi.spyOn(bookkeeping, "createBookkeepingStore").mockImplementation((runtime, invoices, projects, clients) => createStore(runtime, invoices, projects, clients, () => Date.parse("2024-02-06T12:00:00Z"))); });
const app = setupPreviewApp("/app/bookkeeping?tab=expenses&from=2024-01-01&to=2024-02-06&keep=extra#origin", true);
// 기능 : 현재 렌더의 이전 핸들러를 보관하여 빠른 이벤트·재열기 경계를 재현한다.
function props(node: HTMLElement): Record<string, (event?: unknown) => void> { return (node as unknown as Record<string, Record<string, (event?: unknown) => void>>)[Object.keys(node).find(key => key.startsWith("__reactProps$"))!]!; }
// 기능 : 실제 화면에 표시된 이름의 버튼만 선택한다.
function button(text: string) { const found = Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find(node => node.textContent?.trim() === text); if (!found) throw new Error(`Missing ${text}`); return found; }
// 기능 : 실제 비용 필터 패널의 날짜 달력을 연다.
async function range() { await app.waitFor(() => expect(document.querySelector("[data-expense-id]")).not.toBeNull()); await act(async () => button("Filters").click()); await app.click(".ledger-filter-grid>label>button"); }
// 기능 : 이전 날짜 진입점은 재열린 달력을 닫거나 수명을 되돌리지 않는다.
it("G66 ignores a previous calendar toggle after closing and reopening", async () => {
  await range(); const toggle = props(app.element(".ledger-filter-grid>label>button")).onClick!; await act(async () => button("Close calendar").click()); await app.click(".ledger-filter-grid>label>button"); await act(async () => toggle()); expect(document.querySelector(".ledger-range-picker")).not.toBeNull(); expect(app.element(".ledger-filter-grid>label>button").getAttribute("aria-expanded")).toBe("true");
});
// 기능 : 같은 렌더 구간의 두 번 월 이동도 각각 반영한다.
it("G66 retains consecutive calendar month navigation", async () => {
  await range(); const next = props(app.element('[aria-label="Next calendar month"]')).onClick!; await act(async () => { next(); next(); }); expect(app.element(".ledger-calendars strong").textContent).toBe("April 2024"); expect(new URLSearchParams(router.state.location.search).get("from")).toBe("2024-01-01");
});
// 기능 : 빠른 기간이 완성된 뒤의 새 날짜 선택은 이전 종료 선택 단계에 묶이지 않는다.
it("G66 starts a fresh range after selecting a complete preset", async () => {
  await range(); await app.click('[aria-label="2024-02-01"]'); await app.waitFor(() => expect(new URLSearchParams(router.state.location.search).get("from")).toBe("2024-02-01")); await act(async () => button("Last 30 Days").click()); await app.waitFor(() => expect(new URLSearchParams(router.state.location.search).get("to")).toBe("2024-02-06")); await app.click('[aria-label="2024-02-10"]'); await app.waitFor(() => expect(new URLSearchParams(router.state.location.search).get("from")).toBe("2024-02-10")); expect(new URLSearchParams(router.state.location.search).get("to")).toBeNull();
});
// 기능 : 수입 달력도 연속 월 이동을 누락하지 않고 저장 날짜는 선택 전까지 유지한다.
it("G67 retains consecutive income calendar navigation", async () => {
  await app.navigate("/app/bookkeeping?tab=income"); await app.waitFor(() => expect(app.element<HTMLButtonElement>("[data-new-income]").disabled).toBe(false)); await act(async () => button("New Income").click()); await app.click('[aria-label="Choose income date"]'); const next = props(app.element('[aria-label="Next income month"]')).onClick!; await act(async () => { next(); next(); }); expect(app.element(".ledger-income-calendar strong").textContent).toBe("April 2024"); expect(app.element<HTMLInputElement>('[aria-label="Income date"]').value).toBe("2024-02-06");
});
// 기능 : 이전 도움말의 닫기 의도는 재열린 도움말을 닫지 않는다.
it("G67 rejects a previous income information close", async () => {
  await app.navigate("/app/bookkeeping?tab=income"); await app.waitFor(() => expect(document.querySelector("[data-new-income]")).not.toBeNull()); await act(async () => button("Learn More").click()); const close = props(button("Close income information")).onClick!; await act(async () => button("Close income information").click()); await act(async () => button("Learn More").click()); await act(async () => { app.element(".app-track").focus(); close(); }); expect(app.element("dialog h2").textContent).toBe("Income in this preview"); expect(document.activeElement).toBe(app.element(".app-track")); await act(async () => button("Close income information").click()); expect(document.querySelector("dialog")).toBeNull(); expect(document.activeElement).toBe(app.element(".app-track"));
});
// 기능 : 연속 월 이동도 두 달 표시의 마지막 지원 월을 넘지 않는다.
it("G66 preserves the two-month upper boundary during consecutive navigation", async () => {
  await app.navigate("/app/bookkeeping?tab=expenses&from=2024-01-01&to=2100-10-06"); await range(); const next = props(app.element('[aria-label="Next calendar month"]')).onClick!; await act(async () => { next(); next(); }); expect(Array.from(document.querySelectorAll(".ledger-calendars strong")).map(node => node.textContent)).toEqual(["November 2100", "December 2100"]); expect(app.element<HTMLButtonElement>('[aria-label="Next calendar month"]').disabled).toBe(true);
});
// 기능 : 마지막 유효 종료일로 직접 진입해도 지원하지 않는 다음 연도를 표시하지 않는다.
it("G66 starts both calendar months inside the supported range", async () => {
  await app.navigate("/app/bookkeeping?tab=expenses&from=2024-01-01&to=2100-12-31"); await range(); expect(Array.from(document.querySelectorAll(".ledger-calendars strong")).map(node => node.textContent)).toEqual(["November 2100", "December 2100"]); expect(app.element<HTMLInputElement>('[aria-label="Expense end date"]').value).toBe("2100-12-31"); expect(new URLSearchParams(router.state.location.search).get("to")).toBe("2100-12-31");
});
// 기능 : 수입 달력의 빠른 이동은 마지막 지원 월을 넘거나 입력 날짜를 변경하지 않는다.
it("G67 preserves the income calendar upper boundary during consecutive navigation", async () => {
  await app.navigate("/app/bookkeeping?tab=income"); await app.waitFor(() => expect(app.element<HTMLButtonElement>("[data-new-income]").disabled).toBe(false)); await act(async () => button("New Income").click()); await app.input('[aria-label="Income date"]', "2100-11-06"); await app.click('[aria-label="Choose income date"]'); const next = props(app.element('[aria-label="Next income month"]')).onClick!; await act(async () => { next(); next(); }); expect(app.element(".ledger-income-calendar strong").textContent).toBe("December 2100"); expect(app.element<HTMLButtonElement>('[aria-label="Next income month"]').disabled).toBe(true); expect(app.element<HTMLInputElement>('[aria-label="Income date"]').value).toBe("2100-11-06");
});
// 기능 : 실제 라우터 변경 직후 이전 도움말 진입과 닫기 모두 새 방문에 적용되지 않는다.
it("G67 rejects previous information controls immediately after navigation", async () => {
  await app.navigate("/app/bookkeeping?tab=income"); await app.waitFor(() => expect(document.querySelector("[data-new-income]")).not.toBeNull()); const trigger = button("Learn More"), open = props(trigger).onClick!; await act(async () => trigger.click()); const close = props(button("Close income information")).onClick!; await act(async () => { void router.navigate("/app/bookkeeping?tab=income&keep=review#origin"); close(); open({ currentTarget: trigger }); }); expect(document.querySelector("dialog")).toBeNull(); await act(async () => button("Learn More").click()); await act(async () => close()); expect(app.element("dialog h2").textContent).toBe("Income in this preview"); expect(router.state.location.hash).toBe("#origin");
});
