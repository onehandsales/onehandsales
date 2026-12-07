import { act } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import * as bookkeeping from "@/features/bookkeeping";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "./router";

const createStore = bookkeeping.createBookkeepingStore;
let ledger: ReturnType<typeof createStore>;
let projects: Parameters<typeof createStore>[2];

// 기능 : 실제 앱이 조립한 저장소만 관찰해 업무 코드 교체 없이 장애 시점을 제어한다.
beforeEach(function observeAppStores() {
  // 기능 : 원래 저장소 생성과 구독을 유지하면서 해당 테스트의 장부·프로젝트 참조를 얻는다.
  function observeCreation(...args: Parameters<typeof createStore>) {
    projects = args[2];
    ledger = createStore(...args);
    return ledger;
  }
  vi.spyOn(bookkeeping, "createBookkeepingStore").mockImplementation(observeCreation);
});

const app = setupPreviewApp("/app?keep=recovery#origin");

// 기능 : 준비가 끝난 전역 비용 폼에 고정 날짜와 금액을 입력한다.
async function prepareExpense() {
  await app.navigate("/app?keep=recovery&create=expense#origin");
  await app.waitFor(() => expect(app.element('dialog button[type="submit"]').matches(":disabled")).toBe(false));
  await app.input('[aria-label="Expense name"]', "Recovery expense");
  await app.input('[aria-label="Expense amount"]', "10.25");
  await app.input('[aria-label="Expense date"]', "2024-02-06");
  await app.choose('[aria-label="Expense project"]', "studio-a:team-project-2");
}

// 기능 : 의미 있는 버튼 이름으로 재시도 제어의 존재와 사용 가능 여부를 검증한다.
function button(label: string) {
  const found = Array.from(document.querySelectorAll<HTMLButtonElement>("dialog button")).find(node => node.textContent === label);
  expect(found).toBeTruthy();
  return found!;
}
// 기능 : 복구된 이전 Retry 이벤트가 새 조회를 시작하는지 검사한다.
function clickHandler(node: HTMLElement): () => void { return (node as unknown as Record<string, { onClick: () => void }>)[Object.keys(node).find(key => key.startsWith("__reactProps$"))!]!.onClick; }

// 기능 : 최초 입력·재시도 공간·사용자 초점을 유지하며 조회 복구 뒤 비용 한 건만 생성한다.
it.each(["retry", "close"])("B01 retries project loading after a failed submission and preserves %s focus", async focus => {
  await act(async () => ledger.setScenario("write-error"));
  await prepareExpense();
  await app.click('dialog button[type="submit"]');
  await app.waitFor(() => expect(app.element(".ledger-form-error").textContent).toContain("Unable to save"));
  const choices = vi.spyOn(ledger, "expenseProjects").mockRejectedValue(new Error("Project choices unavailable for recovery."));
  await act(async () => projects.setScenario("normal"));
  await app.waitFor(() => expect(app.element("dialog").textContent).toContain("Project choices unavailable for recovery."));
  expect(button("Retry projects").matches(":disabled")).toBe(false);
  expect(app.element('[aria-label="Expense name"]').matches(":disabled")).toBe(true);
  choices.mockRestore();
  const oldRetry = clickHandler(button("Retry projects")); const reads = vi.spyOn(ledger, "expenseProjects");
  await act(async () => { button("Retry projects").focus(); button("Retry projects").click(); });
  if (focus === "close") await act(async () => app.element('[aria-label="Close dialog"]').focus());
  await app.waitFor(() => expect(button("Retry Create Expense").matches(":disabled")).toBe(false));
  expect(document.activeElement).toBe(app.element(focus === "close" ? '[aria-label="Close dialog"]' : "[data-dialog-heading]"));
  expect(app.element<HTMLInputElement>('[aria-label="Expense name"]').value).toBe("Recovery expense");
  expect(app.element<HTMLSelectElement>('[aria-label="Expense project"]').value).toBe("studio-a:team-project-2");
  const count = reads.mock.calls.length; await act(async () => oldRetry()); expect(reads.mock.calls).toHaveLength(count); expect(button("Retry Create Expense").matches(":disabled")).toBe(false);
  const previousError = app.element(".ledger-form-error");
  await app.click('dialog button[type="submit"]');
  expect(app.element(".ledger-form-error")).toBe(previousError);
  expect(previousError.style.visibility).toBe("hidden");
  expect(previousError.getAttribute("aria-hidden")).toBe("true");
  expect(previousError.hasAttribute("role")).toBe(false);
  expect(button("Saving…").disabled).toBe(true);
  await app.waitFor(() => expect(document.querySelector('[data-saved-expense-id]')).not.toBeNull());
  const id = app.element('[data-saved-expense-id]').dataset.savedExpenseId;
  expect(new URLSearchParams(router.state.location.search).get("expense")).toBe(id);
  expect(app.element("dialog").textContent).toContain("$10.25");
  await act(async () => button("Back to expenses").click());
  await app.waitFor(() => expect(document.querySelectorAll('[data-expense-id*="created-"]')).toHaveLength(1));
});

// 기능 : 저장 후 조회 실패를 재시도하거나 닫아도 이미 생성된 실제 비용 ID와 한 건의 결과를 보존한다.
it.each(["retry", "cancel"])("B01 preserves the committed expense after reload failure and %s", async action => {
  await prepareExpense();
  const create = ledger.createExpense; const read = ledger.read;
  let savedId: string | undefined;
  // 기능 : 실제 원자 저장이 반환한 ID를 관찰하고 저장 성공을 가짜 결과로 바꾸지 않는다.
  async function observeSave(...args: Parameters<typeof create>) {
    const saved = await create(...args); savedId = saved.id; return saved;
  }
  // 기능 : 실제 저장 이후 완료되는 조회만 실패시켜 저장 성공과 결과 조회 실패를 분리한다.
  async function failCommittedRead(...args: Parameters<typeof read>) {
    const data = await read(...args);
    if (savedId) throw new Error("Committed expense reload unavailable.");
    return data;
  }
  vi.spyOn(ledger, "createExpense").mockImplementation(observeSave);
  const failedRead = vi.spyOn(ledger, "read").mockImplementation(failCommittedRead);
  await app.click('dialog button[type="submit"]');
  await app.waitFor(() => expect(app.element(".ledger-form-error").textContent).toContain("Committed expense reload unavailable."));
  await app.waitFor(() => expect(button("Retry expense form")).toBeTruthy());
  expect(savedId).toBeTruthy();
  failedRead.mockRestore();
  if (action === "retry") {
    await act(async () => button("Retry expense form").click());
    await app.waitFor(() => expect(button("Retry Create Expense").matches(":disabled")).toBe(false));
    expect(app.element('[aria-label="Expense name"]').matches(":disabled")).toBe(true);
    await app.click('dialog button[type="submit"]');
    await app.waitFor(() => expect(app.element('[data-saved-expense-id]').dataset.savedExpenseId).toBe(savedId));
    expect(app.element("dialog").textContent).toContain("$10.25");
    await act(async () => button("Back to expenses").click());
  } else {
    await app.click('[aria-label="Close dialog"]');
    expect(router.state.location).toMatchObject({ pathname: "/app", search: "?keep=recovery", hash: "#origin" });
    await app.navigate("/app/bookkeeping?tab=expenses&from=2024-02-06&to=2024-02-06&currency=USD");
  }
  await app.waitFor(() => expect(document.querySelectorAll('[data-expense-id*="created-"]')).toHaveLength(1));
  expect(app.element('[data-expense-id*="created-"]').dataset.expenseId).toBe(savedId);
});
