import { act } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import * as bookkeeping from "@/features/bookkeeping";
import { setupPreviewApp } from "@/test/preview-app";

const original = bookkeeping.createBookkeepingStore;
let failReads = false, failAfterWrite = false; let activeStore: ReturnType<typeof original> | undefined;
// 기능 : 실제 저장은 유지하면서 저장 직후 재조회만 실패시키는 경계를 주입한다.
beforeEach(function observe() { failReads = false; failAfterWrite = false; activeStore = undefined; vi.spyOn(bookkeeping, "createBookkeepingStore").mockImplementation((...args) => {
  const store = original(...args); const create = store.createIncome, remove = store.deleteIncome, read = store.read;
  vi.spyOn(store, "createIncome").mockImplementation(async (...input) => { activeStore = store; const value = await create(...input); if (failAfterWrite) failReads = true; return value; });
  vi.spyOn(store, "deleteIncome").mockImplementation(async (...input) => { activeStore = store; const value = await remove(...input); if (failAfterWrite) failReads = true; return value; });
  vi.spyOn(store, "read").mockImplementation((...input) => failReads ? Promise.reject(new Error("Readback unavailable")) : read(...input)); return store;
}); });
const app = setupPreviewApp("/app/bookkeeping?tab=income&keep=recovery#origin", true);
// 기능 : 현재 이름의 실제 버튼을 선택한다.
function button(text: string) { const node = Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find(row => row.textContent === text); if (!node) throw new Error(`Missing ${text}`); return node; }
// 기능 : 이전 안내·제출 핸들러를 보존하여 재열기와 구분한다.
function props(node: HTMLElement): Record<string, (event?: unknown) => void> { return (node as unknown as Record<string, Record<string, (event?: unknown) => void>>)[Object.keys(node).find(key => key.startsWith("__reactProps$"))!]!; }
// 기능 : 명시적인 기간 안의 수기 입력을 준비한다.
async function create(name: string) { await app.waitFor(() => expect(app.element<HTMLButtonElement>("[data-new-income]").disabled).toBe(false)); await act(async () => button("New Income").click()); await app.input('[aria-label="Income name"]', name); await app.input('[aria-label="Income amount"]', "10"); await app.input('[aria-label="Income date"]', "2024-02-06"); }
// 기능 : 저장 후 재조회 실패·재시도는 같은 수입 ID만 확인하고 저장을 롤백하지 않는다.
it("G67 keeps committed income through readback failure and retries the same ID", async () => {
  await create("Readback income"); failAfterWrite = true; await act(async () => button("Save Income").click()); await app.waitFor(() => expect(app.element("dialog [role=alert]").textContent).toContain("Readback unavailable")); const oldSubmit = props(app.element("dialog form")).onSubmit!;
  failReads = false; failAfterWrite = false; await act(async () => button("Retry Save Income").click()); await app.waitFor(() => expect(document.querySelector("dialog[open]")).toBeNull()); await app.waitFor(() => expect(document.querySelectorAll('[data-income-id*="created-"]')).toHaveLength(1)); const id = app.element('[data-income-id*="created-"]').dataset.incomeId!;
  await create("New intent"); await act(async () => oldSubmit({ preventDefault() {} })); expect(app.element<HTMLInputElement>('[aria-label="Income name"]').value).toBe("New intent"); expect(activeStore!.createIncome).toHaveBeenCalledTimes(2); await act(async () => button("Cancel").click()); await act(async () => button("Readback income").click()); await app.waitFor(() => expect(app.element("[data-income-detail]").dataset.incomeDetail).toBe(id));
});
// 기능 : 삭제 직후 재조회 실패의 재시도는 삭제된 ID를 복구하거나 다른 수입을 제거하지 않는다.
it("G67 keeps deletion committed through readback failure", async () => {
  await create("Preserved other"); await act(async () => button("Save Income").click()); await app.waitFor(() => expect(document.querySelector("dialog[open]")).toBeNull()); await app.click('[aria-label="Income options Payout from Upwork"]'); await act(async () => button("Delete Income").click()); failAfterWrite = true;
  await act(async () => button("Confirm Delete Income").click()); await app.waitFor(() => expect(app.element("dialog [role=alert]").textContent).toContain("Readback unavailable")); failReads = false; failAfterWrite = false; await act(async () => button("Confirm Delete Income").click()); await app.waitFor(() => expect(document.querySelector("dialog[open]")).toBeNull()); await app.waitFor(() => expect(document.querySelectorAll("[data-income-id]")).toHaveLength(1)); expect(app.element("[data-income-id]").textContent).toContain("Preserved other"); expect(activeStore!.deleteIncome).toHaveBeenCalledTimes(2); expect(app.element('[aria-label="Income total"]').textContent).toContain("$10.00");
});
// 기능 : 같은 문구의 새 성공 안내는 이전 View·Dismiss로 바뀌지 않고 외부 초점을 보존한다.
it("G67 isolates repeated success notices and their focus", async () => {
  await create("First income"); await act(async () => button("Save Income").click()); await app.waitFor(() => expect(document.querySelector("dialog[open]")).toBeNull()); const dismiss = props(app.element('[aria-label="Dismiss income notice"]')).onClick!, view = props(button("View income")).onClick!;
  await create("Second income"); await act(async () => button("Save Income").click()); await app.waitFor(() => expect(document.querySelector("dialog[open]")).toBeNull()); await act(async () => { app.element(".app-track").focus(); dismiss(); view(); }); expect(document.querySelector("dialog[open]")).toBeNull(); expect(document.querySelector('[aria-label="Dismiss income notice"]')).not.toBeNull(); expect(document.activeElement).toBe(app.element(".app-track"));
  await act(async () => props(app.element('[aria-label="Dismiss income notice"]')).onClick!()); expect(document.activeElement).toBe(app.element(".app-track"));
});
