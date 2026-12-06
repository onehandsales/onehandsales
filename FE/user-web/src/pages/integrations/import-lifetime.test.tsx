import { act } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import * as hooks from "@/features/bookkeeping/hooks/use-expense-import";
import * as ledger from "@/features/bookkeeping";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "@/app/router/router";
const original = hooks.useExpenseImport, factory = ledger.createBookkeepingStore;
let form: ReturnType<typeof original>, store: ReturnType<typeof factory>;
// 기능 : 실제 렌더 hook과 StrictMode에서 사용 중인 저장소의 명령을 관찰한다.
beforeEach(() => {
  vi.spyOn(hooks, "useExpenseImport").mockImplementation(() => { form = original(); return form; });
  vi.spyOn(ledger, "createBookkeepingStore").mockImplementation((...args) => { const value = factory(...args), snapshot = value.getSnapshot; vi.spyOn(value, "getSnapshot").mockImplementation(() => { store = value; return snapshot(); }); return value; });
});
const app = setupPreviewApp("/app/settings/integrations?keep=78#csv", true);
const csv = "Name,Amount,Date,Other\nFirst,13,2024-02-06,Latest";
// 기능 : 실제 선택창 없이 메모리 파일을 읽고 매핑 단계에 진입한다.
async function prepare() { await app.choose('[aria-label="Import data type"]', "Expenses"); await act(async () => form.chooseFile(new File([csv], "virtual.csv"))); await act(async () => form.startMapping()); }
// 기능 : 보관된 React 제어를 호출해 렌더 전 수명을 검사한다.
function handler(node: HTMLElement, name = "onClick") { const key = Object.keys(node).find(key => key.startsWith("__reactProps"))!; return (node as unknown as Record<string, Record<string, (event: unknown) => unknown>>)[key]![name]!; }
// 기능 : 매핑의 연속 변경과 즉시 제출이 첫 유효 전체 입력을 저장하는지 확인한다.
it("uses the latest synchronous mapping and locks the first submit", async () => {
  await prepare(); const before = form, writes = vi.spyOn(store, "importExpenses");
  await act(async () => { before.changeMapping("Name", "column:3"); before.changeMapping("Amount", "column:1"); before.changeMapping("Date", "column:2"); void before.submit(); void before.submit(); before.changeMapping("Name", "column:0"); });
  await app.waitFor(() => expect(form.phase).toBe("done")); expect(writes).toHaveBeenCalledTimes(1); expect(form.savedRows[0]?.name).toBe("Latest");
});
// 기능 : 조합 종료 확정 키와 229는 가져오기를 실행하지 않는다.
it("blocks composition settling and keyCode229 before import", async () => {
  await prepare(); for (const [i, field] of ["Name", "Amount", "Date"].entries()) await app.choose(`[aria-label="Map ${field}"]`, `column:${i}`);
  const writes = vi.spyOn(store, "importExpenses"), node = app.element('[aria-label="Map Name"]');
  await act(async () => { node.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })); node.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })); const event = new KeyboardEvent("keydown", { key: "Enter", keyCode: 229, bubbles: true, cancelable: true }); node.dispatchEvent(event); expect(event.defaultPrevented).toBe(true); void form.submit(); });
  expect(writes).not.toHaveBeenCalled();
});
// 기능 : 실제 라우터가 바뀐 직후 이전 파일·저장·복구 제어는 실행하지 않는다.
it("rejects previous callbacks before route cleanup", async () => {
  await prepare(); for (const [i, field] of ["Name", "Amount", "Date"].entries()) await app.choose(`[aria-label="Map ${field}"]`, `column:${i}`);
  const old = form, writes = vi.spyOn(store, "importExpenses"), reads = vi.spyOn(FileReader.prototype, "readAsArrayBuffer");
  await act(async () => { const move = router.navigate("/app/settings/integrations?new=1"); void old.submit(); void old.chooseFile(new File([csv], "old.csv")); await move; });
  expect(writes).not.toHaveBeenCalled(); expect(reads).not.toHaveBeenCalled();
});
// 기능 : 이전 파일 제거와 실패 Retry가 새 파일의 선택을 바꾸지 않는다.
it("rejects old remove and file retry after replacement", async () => {
  await app.choose('[aria-label="Import data type"]', "Expenses"); await act(async () => form.chooseFile(new File(["bad"], "bad.txt"))); const retry = form.retryRead;
  await act(async () => form.chooseFile(new File([csv], "one.csv"))); const remove = form.clear;
  await act(async () => form.chooseFile(new File([csv], "two.csv"))); const reads = vi.spyOn(FileReader.prototype, "readAsArrayBuffer");
  await act(async () => { void retry(); remove(); }); expect(form.selection?.name).toBe("two.csv"); expect(reads).not.toHaveBeenCalled();
});
// 기능 : 저장 의도 중 이전 파일 선택은 요청을 취소하거나 바꾸지 않는다.
it("does not let a previous file control cancel an active import", async () => {
  await prepare(); const choose = form.chooseFile; for (const [i, field] of ["Name", "Amount", "Date"].entries()) await app.choose(`[aria-label="Map ${field}"]`, `column:${i}`);
  await act(async () => { void form.submit(); void choose(new File([csv], "replacement.csv")); });
  await app.waitFor(() => expect(form.phase).toBe("done")); expect(form.receipt?.fileName).toBe("virtual.csv");
});
// 기능 : 저장 후 복구된 조회의 과거 Retry는 새 조회나 화면 변경을 만들지 않는다.
it("rejects recovered saved-result retries", async () => {
  await app.choose(".company-tools select", "read-error"); await prepare(); for (const [i, field] of ["Name", "Amount", "Date"].entries()) await app.choose(`[aria-label="Map ${field}"]`, `column:${i}`);
  await act(async () => form.submit()); expect(form.phase).toBe("saved-error"); const retry = form.readSaved; await act(async () => retry()); expect(form.phase).toBe("done"); const reads = vi.spyOn(store, "readExpenseImport");
  await act(async () => retry()); expect(reads).not.toHaveBeenCalled(); expect(form.phase).toBe("done");
});
// 기능 : 과거 URL 복구와 안내 닫기는 새 방문·재열린 안내를 건드리지 않는다.
it("rejects obsolete recovery and reopened notice callbacks", async () => {
  await app.navigate("/app/settings/integrations?fileId=bad#old"); const recover = handler(app.element('[role="alert"] button'));
  await app.navigate("/app/settings/integrations?keep=new#new"); await act(async () => recover({})); expect(router.state.location.search).toBe("?keep=new");
  await app.click(".integration-card"); const close = handler(app.element('[aria-label="Close dialog"]')); await app.click('[aria-label="Close dialog"]'); await app.click(".integration-card"); await act(async () => close({})); expect(document.querySelector("dialog")).not.toBeNull();
});
// 기능 : Reset과 권한 변경 직후 이전 입력·시나리오 제어를 거부한다.
it("rejects stale controls immediately after a context change", async () => {
  await prepare(); const old = form, change = handler(app.element(".company-tools select"), "onChange"), reads = vi.spyOn(FileReader.prototype, "readAsArrayBuffer");
  await act(async () => { store.setScenario("denied"); void old.chooseFile(new File([csv], "stale.csv")); change({ target: { value: "normal" } }); });
  expect(reads).not.toHaveBeenCalled(); expect(store.getSnapshot().scenario).toBe("denied");
});
// 기능 : 장부에서 보관된 설정 복귀 제어가 새 방문의 query/hash/state를 덮지 않는다.
it("rejects an old bookkeeping return before router cleanup", async () => {
  await app.click(".expense-csv-downloads a"); await app.settle();
  const button = Array.from(document.querySelectorAll("button")).find(node => node.textContent === "Back to Integrations & Data")!;
  const back = handler(button);
  await act(async () => { const move = router.navigate("/app/bookkeeping?tab=expenses&keep=current#new", { state: { keep: "current" } }); back({}); await move; });
  expect(router.state.location.pathname).toBe("/app/bookkeeping"); expect(router.state.location.search).toContain("keep=current"); expect(router.state.location.state).toEqual({ keep: "current" });
});
// 기능 : 정상 장부 publish는 열린 매핑을 보존하고 같은 시나리오의 새 실행 문맥은 폐기한다.
it("keeps a mapping on normal publish and clears it on a new context revision", async () => {
  await prepare(); await app.choose('[aria-label="Map Name"]', "column:0");
  await act(async () => store.setIncludePersonal(form.scope, false, "independent-publish", new AbortController().signal));
  expect(form.phase).toBe("mapping"); expect(form.mapping.Name).toBe("column:0");
  const old = form; await act(async () => { store.setScenario("normal"); old.clear(); });
  expect(form.phase).toBe("file"); expect(form.selection).toBeNull();
});
// 기능 : 중첩 도움말에서 취소된 조합이 상위 저장을 실행하거나 다음 제출을 잠그지 않는다.
it("isolates help composition and keeps current close focus", async () => {
  await prepare(); for (const [i, field] of ["Name", "Amount", "Date"].entries()) await app.choose(`[aria-label="Map ${field}"]`, `column:${i}`);
  await app.click("form .expense-csv-link"); const writes = vi.spyOn(store, "importExpenses"), dialog = app.element("dialog");
  await act(async () => { dialog.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })); const enter = new KeyboardEvent("keydown", { key: "Enter", keyCode: 229, bubbles: true, cancelable: true }); dialog.dispatchEvent(enter); expect(enter.defaultPrevented).toBe(true); });
  await app.click('[aria-label="Close dialog"]'); expect(writes).not.toHaveBeenCalled();
  await act(async () => form.submit()); expect(form.phase).toBe("done");
});
// 기능 : 읽기 중 보이는 교체 진입은 유지하되 실제 선택창을 열지 않고 이전 키 이벤트를 차단한다.
it("keeps the file chooser available during reading and rejects obsolete key handlers", async () => {
  await app.choose('[aria-label="Import data type"]', "Expenses");
  vi.spyOn(FileReader.prototype, "readAsArrayBuffer").mockImplementation(() => {});
  await act(async () => { void form.chooseFile(new File([csv], "pending.csv")); }); expect(form.phase).toBe("reading");
  const choose = vi.spyOn(app.element<HTMLInputElement>('[aria-label="Choose local CSV"]'), "click").mockImplementation(() => {});
  await app.click(".expense-csv-file button"); expect(choose).toHaveBeenCalledTimes(1);
  const key = handler(app.element(".expense-csv"), "onKeyDown"), preventDefault = vi.fn();
  await act(async () => { const move = router.navigate("/app/settings/integrations?new=key"); key({ key: "Enter", nativeEvent: { isComposing: true, keyCode: 229 }, preventDefault }); await move; });
  expect(preventDefault).not.toHaveBeenCalled();
});
// 기능 : 도움말의 일반 Enter와 조합 확정 Enter를 분리하고 닫기·재열기의 초안/초점을 보존한다.
it.each(["template", "support"])("allows ordinary help button Enter while guarding nested composition: %s", async kind => {
  if (kind === "support") await prepare(); else await app.choose('[aria-label="Import data type"]', "Expenses");
  const opener = app.element<HTMLButtonElement>(".expense-csv-link"); await act(async () => { opener.focus(); opener.click(); });
  const close = app.element<HTMLButtonElement>('dialog [aria-label="Close dialog"]'), writes = vi.spyOn(store, "importExpenses");
  // 기능 : DOM에서 키 기본 동작의 허용 여부만 검사하고 실제 OS 키보드 검증과 구분한다.
  function enter(code = 13) { const event = new KeyboardEvent("keydown", { key: "Enter", keyCode: code, bubbles: true, cancelable: true }); close.dispatchEvent(event); return event.defaultPrevented; }
  await act(async () => { close.focus(); expect(enter()).toBe(false); close.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })); expect(enter()).toBe(true); close.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })); expect(enter()).toBe(true); });
  await act(async () => { expect(enter(229)).toBe(true); expect(enter()).toBe(false); close.click(); });
  expect(document.querySelector("dialog")).toBeNull(); expect(document.activeElement).toBe(opener); expect(writes).not.toHaveBeenCalled();
  await act(async () => opener.click()); const staleClose = handler(app.element('[aria-label="Close dialog"]'));
  const staleStart = handler(app.element(".expense-csv"), "onCompositionStart"), staleEnd = handler(app.element(".expense-csv"), "onCompositionEnd");
  await act(async () => { app.element("dialog").dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })); app.element('[aria-label="Close dialog"]').click(); });
  await act(async () => opener.click()); const current = app.element('[aria-label="Close dialog"]');
  await act(async () => { staleClose({}); staleStart({ target: current, stopPropagation: vi.fn() }); staleEnd({ target: current, stopPropagation: vi.fn() }); const event = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }); current.dispatchEvent(event); expect(event.defaultPrevented).toBe(false); });
  expect(document.querySelector("dialog")).not.toBeNull();
  const outside = app.element<HTMLHeadingElement>(".expense-csv h2");
  await act(async () => { outside.focus(); current.click(); }); expect(document.activeElement).toBe(outside);
  if (kind === "support") { for (const [index, field] of ["Name", "Amount", "Date"].entries()) await app.choose(`[aria-label="Map ${field}"]`, `column:${index}`); await act(async () => form.submit()); expect(form.phase).toBe("done"); }
});
