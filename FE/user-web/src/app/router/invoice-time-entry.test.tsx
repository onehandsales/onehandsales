import { act } from "react";
import { expect, it, vi } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
// 기능 : 실제 앱 저장소의 시간 조회에만 제어 가능한 지연·권한 오류를 주입한다.
const injected = vi.hoisted(() => ({ projects: null as import("@/features/projects").ProjectStore | null }));
vi.mock("@/features/projects", async original => {
  const actual = await original<typeof import("@/features/projects")>();
  return { ...actual, createProjectStore(...args: Parameters<typeof actual.createProjectStore>) { injected.projects = actual.createProjectStore(...args); return injected.projects; } };
});
const app = setupPreviewApp("/app/invoices");
// 기능 : 조회 중 비활성 버튼을 조용히 건너뛰지 않고 실제 사용 가능 상태에서 연결을 실행한다.
async function clickText(text: string, within = "body") { let node: HTMLButtonElement | undefined; await app.waitFor(() => { node = [...document.querySelectorAll<HTMLButtonElement>(`${within} button`)].find(item => item.textContent?.trim() === text); expect(node, `Missing button ${text}`).toBeDefined(); expect(node!.disabled, `Disabled button ${text}`).toBe(false); }); await act(async () => node!.click()); await app.settle(); }
// 기능 : 확인/선택/상위 저장·취소와 기간 검증·조합 차단·중복 편입을 실제 라우터로 확인한다.
it("G59 separates selection from save and reopens the same raw time IDs", async () => {
  await clickText("New Invoice"); await app.choose('[aria-label="Invoice client"]', "studio-a:client-doe"); await app.choose('[aria-label="Invoice project"]', "studio-a:team-project-2"); await clickText("Create Invoice"); await app.waitFor(() => expect(document.querySelector(".invoice-document")).not.toBeNull());
  await clickText("Add Unbilled Time"); await clickText("Skip Adding Hours"); expect(document.querySelector('[data-time-id]')).toBeNull(); await clickText("Add Unbilled Time"); await clickText("Add My Hours"); await app.waitFor(() => expect(document.querySelector('.invoice-time-dialog')?.textContent).toContain("01:00:07"));
  await app.input('[aria-label="Time from"]', "2024-02-30"); expect(app.element<HTMLButtonElement>('.invoice-time-dialog .invoice-primary').disabled).toBe(true); await app.input('[aria-label="Time from"]', "2024-02-06");
  await act(async () => { app.element('[aria-label="Time from"]').dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })); }); await clickText("Add Unbilled Time", ".invoice-time-dialog"); expect(document.querySelector('.invoice-time-dialog')).not.toBeNull(); await act(async () => { app.element('[aria-label="Time from"]').dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })); });
  await clickText("Add Unbilled Time", ".invoice-time-dialog"); await app.waitFor(() => expect(document.querySelector('.invoice-time-dialog')).toBeNull()); expect(app.element<HTMLInputElement>('[aria-label="Item 1 quantity"]').value).toBe("1.002"); await clickText("Cancel changes"); expect(document.querySelector('[data-time-id]')).toBeNull();
  await clickText("Add Unbilled Time"); await clickText("Add My Hours"); await app.settle(900); await clickText("Add Unbilled Time", ".invoice-time-dialog"); await app.waitFor(() => expect(document.querySelector('.invoice-time-dialog')).toBeNull()); await clickText("Save Changes"); expect(document.body.textContent).toContain("Invoice changes saved locally");
  expect([...document.querySelectorAll<HTMLElement>('[data-time-id]')].map(node => node.dataset.timeId)).toEqual(["studio-a:project-time-1","studio-a:project-time-2"]); await clickText("Edit Timesheet"); await app.settle(900); await clickText("Add Unbilled Time", ".invoice-time-dialog"); await app.waitFor(() => expect(document.querySelector('.invoice-time-dialog')).toBeNull()); expect(document.querySelectorAll('[data-item-id]')).toHaveLength(1); expect(document.querySelectorAll('[data-time-id]')).toHaveLength(2);
  await clickText("Edit Timesheet"); await app.settle(900); await act(async () => { app.element('[aria-label="Time from"]').dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })); }); await app.click('.invoice-time-dialog [aria-label="Close dialog"]'); await clickText("Save Changes"); expect(document.body.textContent).toContain("Invoice changes saved locally");
});

// 기능 : 보관된 조회 결과가 있어도 재조회·권한 실패를 미청구 시간 존재로 표시하지 않는지 확인한다.
it("G59 distinguishes confirmation loading and access failure from available hours", async () => {
  await clickText("New Invoice"); await app.choose('[aria-label="Invoice client"]', "studio-a:client-doe"); await app.choose('[aria-label="Invoice project"]', "studio-a:team-project-2"); await clickText("Create Invoice"); await app.waitFor(() => expect(document.querySelector(".invoice-document")).not.toBeNull()); await app.settle(700);
  const id = app.element('.invoice-document').dataset.invoiceId; let release!: () => void; const held = new Promise<void>(resolve => { release = resolve; });
  const read = vi.spyOn(injected.projects!, "read").mockImplementation(async () => { await held; throw new Error("Permission denied for project time."); });
  try {
    await clickText("Add Unbilled Time"); const dialog = app.element('.invoice-time-dialog'); expect(dialog.textContent).toContain("Loading unbilled time"); expect(dialog.textContent).not.toContain("You have unbilled hours"); expect(app.element<HTMLButtonElement>('.invoice-time-confirm .invoice-primary').disabled).toBe(true);
    release(); await app.settle(400); expect(dialog.textContent).toContain("Permission denied for project time"); expect(dialog.textContent).not.toContain("You have unbilled hours"); expect(app.element<HTMLButtonElement>('.invoice-time-confirm .invoice-primary').disabled).toBe(true);
    read.mockRestore(); await clickText("Retry time", ".invoice-time-dialog"); await app.settle(500); expect(dialog.textContent).toContain("You have unbilled hours"); expect(app.element<HTMLButtonElement>('.invoice-time-confirm .invoice-primary').disabled).toBe(false); await clickText("Skip Adding Hours"); expect(app.element('.invoice-document').dataset.invoiceId).toBe(id); expect(document.querySelector('[data-time-id]')).toBeNull();
  } finally { release(); read.mockRestore(); }
});
