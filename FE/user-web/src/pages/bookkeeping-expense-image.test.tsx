import { act } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import * as bookkeeping from "@/features/bookkeeping";
import { setupPreviewApp } from "@/test/preview-app";

const createStore = bookkeeping.createBookkeepingStore; let ledger: ReturnType<typeof createStore>;
let scope: Parameters<ReturnType<typeof createStore>["read"]>[0];
const reads: { file: Blob; resolve: (value: ImageBitmap) => void; reject: (reason: Error) => void }[] = [];
let urls: Set<string>; let sequence = 0;
// 기능 : 실제 앱 저장소와 메모리 디코더 완료만 관찰하며 브라우저 디코딩으로 주장하지 않는다.
beforeEach(function observe() {
  vi.spyOn(bookkeeping, "createBookkeepingStore").mockImplementation((...args) => { const created = createStore(...args); const read = created.read; vi.spyOn(created, "read").mockImplementation((...input) => { ledger = created; scope = input[0]; return read(...input); }); return created; });
  reads.length = 0; urls = new Set();
  vi.stubGlobal("createImageBitmap", (file: Blob) => new Promise<ImageBitmap>((resolve, reject) => reads.push({ file, resolve, reject })));
  const BaseURL = URL;
  vi.stubGlobal("URL", class extends BaseURL {
    // 기능 : 실제 외부 URL 없이 생성·해제 균형을 관찰한다.
    static createObjectURL() { const url = `blob:memory-${++sequence}`; urls.add(url); return url; }
    // 기능 : 각 미리보기 URL의 정리를 기록한다.
    static revokeObjectURL(url: string) { expect(urls.delete(url)).toBe(true); }
  });
});
const app = setupPreviewApp("/app/bookkeeping?tab=expenses", true);
// 기능 : 현재 React 이벤트를 보관하여 오래된 읽기 제어를 재현한다.
function props(node: HTMLElement): Record<string, (event?: unknown) => void> { return (node as unknown as Record<string, Record<string, (event?: unknown) => void>>)[Object.keys(node).find(key => key.startsWith("__reactProps$"))!]!; }
// 기능 : 의미 있는 버튼을 현재 화면에서 선택한다.
function button(text: string) { const result = Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find(row => row.textContent === text); if (!result) throw new Error(`Missing button ${text}`); return result; }
// 기능 : 비용 폼에 유효한 이름·금액과 메모 영역을 준비한다.
async function prepare() { await app.waitFor(() => expect(button("New Expense").disabled).toBe(false)); await act(async () => button("New Expense").click()); await app.waitFor(() => expect(button("Create Expense").disabled).toBe(false)); await app.input('[aria-label="Expense name"]', "Image expense"); await app.input('[aria-label="Expense amount"]', "12.50"); await act(async () => button("Add Note").click()); }
// 기능 : OS 선택창 없이 메모리 File을 기존 입력 이벤트에 전달한다.
async function select(file?: File) { await act(async () => props(app.element('[aria-label="Expense image"]')).onChange!({ target: { files: file ? [file] : [], value: "" } })); }
// 기능 : 대체 디코더의 완료와 bitmap 정리를 확인한다.
async function complete(index: number) { const close = vi.fn(); await act(async () => reads[index]!.resolve({ close } as unknown as ImageBitmap)); expect(close).toHaveBeenCalledOnce(); }

// 기능 : 이미지 읽는 동안의 입력을 보존하며 메모·반복·파일을 같은 실제 ID로 원자 저장한다.
it("G64 atomically stores a decoded image with the latest note and recurrence", async () => {
  await prepare(); const file = new File(["memory bytes"], "receipt.png", { type: "image/png" }); await select(file); expect(button("Create Expense").disabled).toBe(true);
  await app.input('[aria-label="Expense name"]', "Latest image expense");
  await act(async () => { props(app.element('[aria-label="Expense notes"]')).onChange!({ target: { value: "Travel notes\nPreserved during reading" } }); const recurring = Array.from(document.querySelectorAll<HTMLLabelElement>("dialog label")).find(row => row.textContent === "Recurring Expense")!; recurring.querySelector<HTMLInputElement>("input")!.click(); });
  await app.input('[aria-label="Repeat interval"]', "30"); await app.choose('[aria-label="Repeat unit"]', "days"); const outside = app.element('[aria-label="Expense name"]'); await act(async () => outside.focus()); await complete(0); expect(document.activeElement).toBe(outside); expect(urls.size).toBe(1);
  await app.click('dialog [type="submit"]'); await app.waitFor(() => expect(document.querySelector("dialog[open]")).toBeNull()); expect(urls.size).toBe(0);
  await act(async () => button("View expense").click()); await app.waitFor(() => expect(document.querySelector("[data-saved-expense-id]")).not.toBeNull());
  const id = app.element("[data-saved-expense-id]").dataset.savedExpenseId!; expect(app.element("dialog").textContent).toContain("30 days"); expect(app.element("dialog").textContent).toContain("Preserved during reading"); expect(app.element<HTMLImageElement>(".ledger-expense-image img").alt).toBe("receipt.png");
  const stored = (await ledger.read(scope, new AbortController().signal)).expenses.find(row => row.id === id)!;
  expect(stored).toMatchObject({ name: "Latest image expense", amountMinor: 1250, note: "Travel notes\nPreserved during reading", recurring: { interval: 30, unit: "days" } }); expect(stored.attachment?.file).toBe(file);
  stored.attachment!.name = "external metadata change"; const again = (await ledger.read(scope, new AbortController().signal)).expenses.find(row => row.id === id)!; expect(again.attachment?.name).toBe("receipt.png"); expect(again.attachment?.id).toBe(stored.attachment!.id);
  await act(async () => button("Back to expenses").click()); await app.settle(200); expect(urls.size).toBe(0);
});
// 기능 : 실제 파일 선택창의 cancel 버블이 비용 모달·입력·기존 미저장 이미지를 닫거나 저장하지 않는다.
it("B03 preserves the expense draft when its file chooser is cancelled", async () => {
  await prepare(); await select(new File(["memory image"], "receipt.png", { type: "image/png" })); await complete(0);
  const before = await ledger.read(scope, new AbortController().signal);
  await act(async () => app.element('[aria-label="Expense image"]').dispatchEvent(new Event("cancel", { bubbles: true })));
  expect(document.querySelector("dialog[open]")).not.toBeNull();
  expect(app.element<HTMLInputElement>('[aria-label="Expense name"]').value).toBe("Image expense");
  expect(app.element<HTMLImageElement>(".ledger-expense-image img").alt).toBe("receipt.png");
  expect(await ledger.read(scope, new AbortController().signal)).toEqual(before);
});

// 기능 : 손상·빈·잘못된 교체는 기존 첨부를 보존하고 명시적 복구만 저장을 허용한다.
it("G64 preserves the previous image after invalid or failed replacement", async () => {
  await prepare(); await select(new File(["old"], "old.png", { type: "image/png" })); await complete(0);
  for (const file of [new File([], "empty.png", { type: "image/png" }), new File(["text"], "wrong.txt", { type: "text/plain" }), new File([new Uint8Array(2 * 1024 * 1024 + 1)], "large.png", { type: "image/png" })]) { await select(file); expect(reads).toHaveLength(1); expect(button("Create Expense").disabled).toBe(true); expect(app.element<HTMLImageElement>(".ledger-expense-image img").alt).toBe("old.png"); await act(async () => button("Keep previous image").click()); }
  await select(); expect(app.element<HTMLImageElement>(".ledger-expense-image img").alt).toBe("old.png"); await select(new File(["corrupt"], "broken.png", { type: "image/png" })); await act(async () => reads[1]!.reject(new Error("decode failure"))); expect(document.body.textContent).toContain("Unable to read this local image");
  await act(async () => button("Retry image").click()); expect(reads[2]!.file).toBe(reads[1]!.file); await complete(2); expect(app.element<HTMLImageElement>(".ledger-expense-image img").alt).toBe("broken.png"); expect(urls.size).toBe(1);
  await act(async () => { button("Remove Image").focus(); button("Remove Image").click(); }); expect(urls.size).toBe(0); expect(document.querySelector(".ledger-expense-image")).toBeNull(); expect(document.activeElement).toBe(app.element('[aria-label="Expense image"]'));
});
// 기능 : 늦은 읽기·이전 Cancel과 Retry는 새 파일의 결과를 바꾸지 않는다.
it("G64 isolates consecutive selections, cancellation and stale recovery controls", async () => {
  await prepare(); const first = new File(["first"], "first.png", { type: "image/png" }); await select(first); const cancel = props(button("Cancel reading")).onClick!;
  await select(new File(["second"], "second.webp", { type: "image/webp" })); await act(async () => cancel()); await complete(0); expect(document.querySelector(".ledger-expense-image")).toBeNull(); await complete(1); expect(app.element<HTMLImageElement>(".ledger-expense-image img").alt).toBe("second.webp");
  await select(first); await act(async () => reads[2]!.reject(new Error("failed"))); const retry = props(button("Retry image")).onClick!, keep = props(button("Keep previous image")).onClick!;
  await select(first); await act(async () => { retry(); keep(); }); expect(reads).toHaveLength(4); expect(button("Create Expense").disabled).toBe(true); await act(async () => button("Cancel reading").click()); await complete(3); expect(app.element<HTMLImageElement>(".ledger-expense-image img").alt).toBe("second.webp");
});
// 기능 : 상위 닫기·범위 변경 뒤의 디코딩은 새 초안에 붙지 않고 URL을 만들지 않는다.
it.each(["close", "scope"])("G64 discards late image completion after %s", async boundary => {
  await prepare(); await select(new File(["late"], "late.png", { type: "image/png" }));
  if (boundary === "close") { await app.click('[aria-label="Close dialog"]'); await prepare(); } else { await app.choose(".preview-tools label:nth-of-type(2) select", "studio-a-two"); await app.settle(500); await prepare(); }
  await complete(0); expect(document.querySelector(".ledger-expense-image")).toBeNull(); expect(urls.size).toBe(0); expect(button("Create Expense").disabled).toBe(false);
});

// 기능 : 이전 첨부의 Remove는 새 이미지나 그 이후의 읽기를 제거하지 않는다.
it("G64 ignores an old remove after replacing the attachment", async () => {
  await prepare(); await select(new File(["first"], "first.png", { type: "image/png" })); await complete(0); const oldRemove = props(button("Remove Image")).onClick!;
  await select(new File(["second"], "second.png", { type: "image/png" })); await complete(1); await select(new File(["third"], "third.png", { type: "image/png" }));
  await act(async () => oldRemove()); expect(app.element<HTMLImageElement>(".ledger-expense-image img").alt).toBe("second.png"); expect(button("Create Expense").disabled).toBe(true);
  await complete(2); expect(app.element<HTMLImageElement>(".ledger-expense-image img").alt).toBe("third.png"); expect(urls.size).toBe(1);
});
// 기능 : 메모 진입은 textarea로 연결하고 같은 구간에 옮긴 외부 초점은 보존한다.
it.each([false, true])("G64 gives Add Note its own focus target; external=%s", async external => {
  await app.waitFor(() => expect(button("New Expense").disabled).toBe(false)); await act(async () => button("New Expense").click()); await app.waitFor(() => expect(button("Create Expense").disabled).toBe(false));
  const name = app.element('[aria-label="Expense name"]'); await act(async () => { const add = button("Add Note"); add.focus(); add.click(); if (external) name.focus(); });
  expect(document.activeElement).toBe(external ? name : app.element('[aria-label="Expense notes"]'));
});
