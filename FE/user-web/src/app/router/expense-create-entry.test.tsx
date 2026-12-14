import { act } from "react";
import { expect, it } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "./router";

const app = setupPreviewApp("/app?keep=audit#expense");
// 기능 : 실제 전역 생성 메뉴에서 비용 진입을 선택한다.
async function enterExpense() {
  await app.click(".app-new");
  await act(async () => {
    const link = Array.from(document.querySelectorAll<HTMLAnchorElement>('[role="menuitem"]')).find(node => node.textContent === "Expense");
    expect(link).toBeTruthy(); link!.click();
  });
}
// 기능 : 실제 비용 입력이 준비된 다음에만 사용자 입력을 진행한다.
async function openExpense() { await enterExpense(); await app.waitFor(() => expect(document.querySelector('[aria-label="Expense name"]')).not.toBeNull()); }
// 기능 : 이름으로 찾은 조작 요소를 명시적으로 실행한다.
async function press(label: string) {
  await act(async () => {
    const button = Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find(node => node.textContent === label);
    expect(button).toBeTruthy(); button!.focus(); button!.click();
  });
}

// 기능 : 기존 비용 편집기를 출발 문맥 안에서 열고 취소 시 저장 없이 실제 New 진입점에 복귀한다.
it("G84 connects global New Expense and preserves the origin on cancel", async () => {
  await act(async () => router.navigate("/app?keep=audit#expense", { state: { audit: "expense-origin" } }));
  await openExpense();
  expect(router.state.location.pathname).toBe("/app");
  expect(router.state.location.search).toBe("?keep=audit&create=expense");
  await app.input('[aria-label="Expense name"]', "Discarded global draft");
  await app.click('[aria-label="Close dialog"]');
  expect(router.state.location.search).toBe("?keep=audit");
  expect(router.state.location.hash).toBe("#expense");
  expect(router.state.location.state).toEqual({ audit: "expense-origin" });
  expect(document.activeElement).toBe(app.element(".app-new"));
  await openExpense();
  expect(app.element<HTMLInputElement>('[aria-label="Expense name"]').value).toBe("");
});

// 기능 : 전역 진입도 기존 원자 저장·중복 방지·실제 ID 재조회와 비용 목록을 소비한다.
it("G84 saves one global expense and opens the same stored ledger ID", async () => {
  await openExpense();
  await app.waitFor(() => expect(app.element<HTMLSelectElement>('[aria-label="Expense project"]').disabled).toBe(false));
  await app.input('[aria-label="Expense name"]', "Global audit expense");
  await app.input('[aria-label="Expense amount"]', "10.25");
  await app.input('[aria-label="Expense date"]', "2024-02-06");
  await act(async () => { const form = app.element("dialog form"); form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); });
  await app.waitFor(() => expect(document.querySelector('[data-saved-expense-id]')).not.toBeNull());
  const id = app.element('[data-saved-expense-id]').dataset.savedExpenseId!;
  expect(app.element("dialog").textContent).toContain("$10.25");
  expect(router.state.location.pathname).toBe("/app/bookkeeping");
  expect(new URLSearchParams(router.state.location.search).get("expense")).toBe(id);
  await press("Back to expenses");
  await app.waitFor(() => expect(document.querySelectorAll('[data-expense-id*="created-"]')).toHaveLength(1));
  await press("Global audit expense");
  expect(app.element('[data-saved-expense-id]').dataset.savedExpenseId).toBe(id);
});

// 기능 : 직접 생성 URL도 일반 멤버에게 쓰기 권한을 부여하지 않는다.
it("G84 denies a member's direct expense creation while keeping the page readable", async () => {
  await app.choose(".preview-tools label:first-of-type select", "preview-b");
  await app.navigate("/app?create=expense&keep=member");
  await app.waitFor(() => expect(document.querySelector("dialog")?.textContent).toContain("Only workspace owners"));
  const dialog = app.element("dialog");
  for (const [locale, title, message] of [
    ["ko", "비용 추가", "작업공간 소유자만 비용을 추가할 수 있어요."],
    ["ja", "経費を追加", "経費を追加できるのはワークスペースの所有者だけです。"],
    ["en", "New Expense", "Only workspace owners can create expenses in an editable workspace."],
  ] as const) {
    await app.choose("dialog .language-selector select", locale);
    expect(app.element("dialog")).toBe(dialog);
    expect(app.element("dialog [data-dialog-heading]").textContent).toBe(title);
    expect(app.element('dialog [role="alert"]').textContent).toBe(message);
    expect(dialog.querySelector("form")).toBeNull();
  }
  await app.click('[aria-label="Close dialog"]');
  expect(router.state.location.search).toBe("?keep=member");
});

// 기능 : 느린 준비가 끝나도 사용자가 옮긴 닫기 초점을 교체 모달의 제목으로 빼앗지 않는다.
it("G84 preserves the live close control while the global expense form prepares", async () => {
  await app.navigate("/app/bookkeeping?tab=expenses");
  await app.choose('[aria-label="Bookkeeping scenario"]', "slow");
  await enterExpense();
  const close = app.element('[aria-label="Close dialog"]');
  await act(async () => close.focus());
  await app.waitFor(() => expect(app.element('dialog button[type="submit"]').matches(":disabled")).toBe(false));
  expect(document.activeElement).toBe(close);
});

// 기능 : 이전 비용 별칭은 실제 목록에 연결하되 원본 객체 ID·query/hash/state를 보존한다.
it("G84 recovers the old expense placeholder address into the existing ledger", async () => {
  await act(async () => router.navigate("/APP/PENDING/EXPENSES/?keep=alias#scope", { state: { audit: "legacy-expenses" } }));
  await app.waitFor(() => expect(router.state.location.pathname).toBe("/app/bookkeeping"));
  expect(router.state.location.search).toBe("?keep=alias&tab=expenses");
  expect(router.state.location.hash).toBe("#scope");
  expect(router.state.location.state).toEqual({ audit: "legacy-expenses" });
  await app.waitFor(() => expect(document.querySelectorAll("[data-expense-id]")).toHaveLength(3));
});

// 기능 : 다른 작업공간으로 이동하면 전역 비용 초안도 폐기하고 새 문맥에서만 입력한다.
it("G84 discards the expense draft on workspace change", async () => {
  await openExpense();
  await app.input('[aria-label="Expense name"]', "Previous workspace draft");
  await app.choose(".preview-tools label:nth-of-type(2) select", "studio-a-two");
  await app.waitFor(() => expect(app.element<HTMLInputElement>('[aria-label="Expense name"]').value).toBe(""));
  expect(document.body.textContent).not.toContain("Previous workspace draft");
  await app.click('[aria-label="Close dialog"]');
  expect(router.state.location.search).toBe("?keep=audit");
});

for (const origin of ["/APP/", "/app/"]) {
  // 기능 : 기존 대시보드 별칭에서 생성해도 같은 조회·이력 문맥으로 명시적으로 돌아온다.
  it(`G84 review returns a saved expense to dashboard origin ${origin}`, async () => {
    await act(async () => router.navigate(`${origin}?keep=review&ledgerCurrency=EUR#origin`, { state: { audit: origin } }));
    await openExpense();
    await app.waitFor(() => expect(app.element('dialog button[type="submit"]').matches(":disabled")).toBe(false));
    await app.input('[aria-label="Expense name"]', "Alias expense");
    await app.input('[aria-label="Expense amount"]', "5.05");
    await app.input('[aria-label="Expense date"]', "2024-02-06");
    await press("Create Expense");
    await app.waitFor(() => expect(document.querySelector('[data-saved-expense-id]')).not.toBeNull());
    await press("Back to expenses"); await press("Back to Dashboard");
    expect(router.state.location.pathname).toBe("/app");
    expect(router.state.location.search).toBe("?keep=review&ledgerCurrency=EUR");
    expect(router.state.location.hash).toBe("#origin");
    expect(router.state.location.state).toEqual({ audit: origin });
  });
}

// 기능 : 직접 생성 경로의 모달 초점을 공통 경로 이동 효과가 배경 본문으로 옮기지 않는다.
it("G84 review keeps initial focus inside a directly opened expense dialog", async () => {
  await app.navigate("/app/settings/profile?keep=review");
  await app.navigate("/app?create=expense");
  expect(app.element("dialog").contains(document.activeElement)).toBe(true);
});
