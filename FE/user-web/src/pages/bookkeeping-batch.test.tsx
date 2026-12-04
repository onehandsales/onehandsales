import { act } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import * as bookkeeping from "@/features/bookkeeping";
import { setupPreviewApp } from "@/test/preview-app";
import { ledgerOverview } from "@/features/bookkeeping/model/ledger-overview";

const createStore = bookkeeping.createBookkeepingStore;
let ledger: ReturnType<typeof createStore>; let dependencies: Parameters<typeof createStore>;
// 기능 : 실제 읽기에 사용된 provider만 관찰하고 이미지 디코딩은 메모리 대체로 한정한다.
beforeEach(function observe() {
  vi.spyOn(bookkeeping, "createBookkeepingStore").mockImplementation((...args) => { const created = createStore(...args); const read = created.read; vi.spyOn(created, "read").mockImplementation((...input) => { ledger = created; dependencies = args; return read(...input); }); return created; });
  vi.stubGlobal("createImageBitmap", async () => ({ close() {} })); const BaseURL = URL;
  vi.stubGlobal("URL", class extends BaseURL {
    // 기능 : 외부 파일 없이 해당 미리보기의 메모리 주소만 만든다.
    static createObjectURL() { return `blob:batch-${crypto.randomUUID()}`; }
    // 기능 : 이 연결 검사에서는 네이티브 URL 해제를 별도 이미지 수명 검사에 위임한다.
    static revokeObjectURL() {}
  });
});
const app = setupPreviewApp("/app/bookkeeping?tab=categories&keep=batch#origin", true);
// 기능 : 현재 actor·workspace·revision으로 저장소를 읽는다.
function scope() { const value = dependencies[0].getSnapshot(); return { actorId: value.session!.id, workspaceId: value.workspaceId!, revision: value.revision }; }
// 기능 : 이름이 같은 비활성 버튼을 건너뛰지 않고 실제 준비를 확인한다.
async function press(label: string) { let found: HTMLButtonElement | undefined; await app.waitFor(() => { found = Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find(row => row.textContent?.trim() === label); expect(found?.disabled).toBe(false); }); await act(async () => { found!.focus(); found!.click(); }); }
// 기능 : 직접 저장 결과를 별도 신호로 조회한다.
async function read() { return inspect(() => ledger.read(scope(), new AbortController().signal)); }
// 기능 : 직접 원본 조회를 기다리는 동안 React의 연결 조회 완료도 act 안에서 처리한다.
async function inspect<T>(operation: () => Promise<T>): Promise<T> { let result!: T; await act(async () => { result = await operation(); }); return result; }

// 기능 : 두 Goal의 생성/취소·같은 ID·재시도·설정·역할·로그아웃·Reset을 한 연결로 확인한다.
it("B10 G63–G64 preserves one category and expense chain with isolated scopes and originals", async () => {
  await app.waitFor(() => expect(document.querySelector("[data-category-id]")).not.toBeNull());
  const original = await read(); const invoices = await inspect(() => dependencies[1].read(scope(), new AbortController().signal)); const projects = await inspect(() => dependencies[2].read(scope(), new AbortController().signal));
  await press("New Category"); await app.input('[aria-label="Category name"]', "Discarded category"); await app.click('[aria-label="Close dialog"]');
  await press("New Category"); await app.input('[aria-label="Category name"]', "Batch category"); await app.click('[aria-label="Color #f3322c"]'); await press("Save"); await app.waitFor(() => expect(document.querySelector('[data-category-id*="created-"]')).not.toBeNull());
  const categoryId = app.element('[data-category-id*="created-"]').dataset.categoryId!;
  await app.choose('[aria-label="Bookkeeping scenario"]', "write-error"); await app.settle(400); await app.click(".app-new"); await act(async () => Array.from(document.querySelectorAll<HTMLAnchorElement>('[role="menuitem"]')).find(row => row.textContent === "Expense")!.click());
  await app.waitFor(() => expect(app.element<HTMLButtonElement>('dialog [type="submit"]').disabled).toBe(false)); await app.input('[aria-label="Expense name"]', "Batch business"); await app.input('[aria-label="Expense amount"]', "125"); await app.input('[aria-label="Expense date"]', "2024-02-06"); await app.choose('[aria-label="Expense category"]', categoryId);
  await act(async () => Array.from(document.querySelectorAll<HTMLLabelElement>("dialog label")).find(row => row.textContent === "Recurring Expense")!.querySelector<HTMLInputElement>("input")!.click()); await app.input('[aria-label="Repeat interval"]', "30"); await app.choose('[aria-label="Repeat unit"]', "days");
  const file = new File(["memory-only receipt"], "batch.png", { type: "image/png" }); await act(async () => { const input = app.element<HTMLInputElement>('[aria-label="Expense image"]'); Object.defineProperty(input, "files", { configurable: true, value: [file] }); input.dispatchEvent(new Event("change", { bubbles: true })); });
  await press("Add Note"); await act(async () => { const note = app.element<HTMLTextAreaElement>('[aria-label="Expense notes"]'); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!.call(note, "Batch memo"); note.dispatchEvent(new Event("input", { bubbles: true })); });
  await press("Create Expense"); await app.waitFor(() => expect(document.querySelector(".ledger-form-error")?.textContent).toContain("preserved")); await press("Retry Create Expense"); await app.waitFor(() => expect(document.querySelector("[data-saved-expense-id]")).not.toBeNull()); const id = app.element("[data-saved-expense-id]").dataset.savedExpenseId!;
  let data = await read(); const row = data.expenses.find(value => value.id === id)!; expect(row).toMatchObject({ categoryId, amountMinor: 12500, day: "2024-02-06", recurring: { interval: 30, unit: "days" }, note: "Batch memo" }); expect(row.attachment?.file).toBe(file); expect(data.expenses).toHaveLength(original.expenses.length + 1); expect(data.expenses.filter(value => value.id !== id)).toEqual(original.expenses);
  await press("Back to expenses"); await press("New Expense"); await app.waitFor(() => expect(app.element<HTMLButtonElement>('dialog [type="submit"]').disabled).toBe(false)); await press("Personal"); await app.input('[aria-label="Expense name"]', "Batch personal"); await app.input('[aria-label="Expense amount"]', "20"); await app.input('[aria-label="Expense date"]', "2024-02-06"); await press("Create Expense"); await app.waitFor(() => expect(document.querySelector("dialog[open]")).toBeNull());
  await app.navigate("/app/bookkeeping?tab=categories"); await app.waitFor(() => expect(app.element<HTMLInputElement>(".ledger-personal input").checked).toBe(true)); await app.click(".ledger-personal input"); await app.waitFor(() => expect(app.element<HTMLInputElement>(".ledger-personal input").checked).toBe(false));
  data = await read(); const period = { from: "2024-02-06", to: "2024-02-06", currency: "USD" as const }; expect(ledgerOverview(data, period).expenseMinor).toBe(data.expenses.filter(value => !value.personal && value.day === period.from && value.currency === "USD").reduce((total, value) => total + value.amountMinor, 0)); expect(data.expenses.find(value => value.id === id)).toEqual(row);
  const runtime = dependencies[0], owner = runtime.getSnapshot().session!; await act(async () => runtime.openSession({ ...owner, role: "member", memberships: { "studio-a": { role: "member" } } })); await expect(ledger.createExpense(scope(), { ...ledger.initialExpenseDraft(), name: "Forbidden", amount: "1" }, "member", new AbortController().signal)).rejects.toThrow("owner");
  await act(async () => runtime.openSession(owner)); await act(async () => runtime.setWorkspace("studio-a-two")); expect((await read()).expenses.some(value => value.id === id)).toBe(false); await act(async () => runtime.setWorkspace("studio-a")); expect((await read()).expenses.find(value => value.id === id)).toEqual(row);
  await act(async () => runtime.setSession(null)); await act(async () => runtime.setSession("preview-a")); await app.navigate("/app/bookkeeping?tab=expenses"); expect((await read()).expenses.find(value => value.id === id)).toEqual(row);
  expect((await inspect(() => dependencies[1].read(scope(), new AbortController().signal))).documents).toEqual(invoices.documents); expect(await inspect(() => dependencies[2].read(scope(), new AbortController().signal))).toEqual(projects);
  await act(async () => runtime.reset()); await act(async () => runtime.setSession("preview-a")); await app.navigate("/app/bookkeeping?tab=expenses"); data = await read(); expect(data.expenses.some(value => value.id === id)).toBe(false); expect(data.categories.some(value => value.id === categoryId)).toBe(false);
});
