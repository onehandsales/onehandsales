import { act } from "react";
import { expect, it, vi } from "vitest";
import { router } from "@/app/router/router";
import { setupPreviewApp } from "@/test/preview-app";
const app = setupPreviewApp("/app/pending/integrations?keep=yes#context");
const valid = "Name,Amount,Date,Billable,Currency\n한글 비용,12.34,2024-02-29,true,USD\n다른 비용,1.01,2024-02-28,,USD";
// 기능 : 실제 OS 선택창 대신 메모리 File의 change만 전달한다.
async function selectFile(text: string, name = "virtual.csv") { await act(async () => { const node = app.element<HTMLInputElement>('input[type="file"]'); Object.defineProperty(node, "files", { configurable: true, value: [new File([text], name, { type: "text/csv" })] }); node.dispatchEvent(new Event("change", { bubbles: true })); }); await app.waitFor(() => expect(app.element(".expense-csv-file").textContent).toContain(name)); }
// 기능 : 접근 가능한 버튼 문구를 기준으로 실제 클릭과 선택적 초점을 전달한다.
async function clickText(text: string, focus = false) { const button = Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find(node => node.textContent?.trim() === text); if (!button) throw new Error(`Missing button: ${text}`); await act(async () => { if (focus) button.focus(); button.click(); }); }
// 기능 : 필수·선택 열을 위치 ID로 매핑한다.
async function mapColumns() { for (const [i, field] of ["Name", "Amount", "Date", "Billable", "Currency"].entries()) await app.choose(`[aria-label="Map ${field}"]`, `column:${i}`); }
// 기능 : 정상 저장을 실제 재조회 ID·목록 상세·복귀 이력까지 검증한다.
it("G78 replaces the placeholder, previews the selected columns and reads saved IDs in the expense detail", async () => {
  expect(router.state.location.pathname).toBe("/app/settings/integrations"); expect(router.state.location.search).toBe("?keep=yes"); expect(router.state.location.hash).toBe("#context");
  await app.choose('[aria-label="Import data type"]', "Expenses"); await selectFile(valid); await clickText("Import CSV", true); await mapColumns();
  expect(app.element('[aria-label="Sample imported data"]').textContent).toContain("한글 비용");
  await app.choose('[aria-label="Map Name"]', "column:0"); expect(app.element<HTMLSelectElement>('[aria-label="Map Amount"]').value).toBe("column:1");
  await clickText("Import Data", true); await app.waitFor(() => expect(app.element(".expense-csv-result").textContent).toContain("2 expenses imported successfully"));
  const id = app.element(".expense-csv-result [data-expense-id]").getAttribute("data-expense-id")!; expect(id).toContain("studio-a:ledger-expense-created-");
  expect(document.activeElement === app.element(".expense-csv h2")).toBe(true);
  await app.click(".expense-csv-result li a"); await app.waitFor(() => expect(app.element("dialog").textContent).toContain("한글 비용")); expect(new URLSearchParams(router.state.location.search).get("expense")).toBe(id);
  await clickText("Back to expenses"); await clickText("Back to Integrations & Data"); await app.waitFor(() => expect(app.element<HTMLSelectElement>('[aria-label="Import data type"]').value).toBe("")); expect(router.state.location.search).toBe("?keep=yes"); expect(router.state.location.hash).toBe("#context"); expect(document.querySelector(".expense-csv-result")).toBeNull();
});
// 기능 : 원본 형태의 가상17행 오류·매핑 수정·IME 차단·저장 실패 재시도를 확인한다.
it("G78 displays real Billable errors, clears changed input errors and blocks IME submission", async () => {
  await app.choose('[aria-label="Import data type"]', "Expenses");
  const text = "Account,Balance,Date\n" + Array.from({ length: 17 }, (_, i) => `Virtual ${i},10,2024-02-06`).join("\n"); await selectFile(text); await clickText("Import CSV");
  for (const [field, col] of [["Name", 0], ["Amount", 1], ["Date", 2], ["Billable", 0], ["Currency", 2]] as const) await app.choose(`[aria-label="Map ${field}"]`, `column:${col}`);
  await clickText("Import Data"); await app.waitFor(() => expect(document.querySelectorAll(".expense-csv-errors li")).toHaveLength(17)); expect(app.element(".expense-csv-errors").textContent).toContain("Line 18 - Billable");
  await clickText("try again."); await app.choose('[aria-label="Map Billable"]', ""); await app.choose('[aria-label="Map Currency"]', "");
  await act(async () => app.element(".expense-csv").dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }))); await clickText("Import Data"); expect(document.querySelector(".expense-csv-mapping")).not.toBeNull(); await act(async () => app.element(".expense-csv").dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })));
  await clickText("Import Data"); await app.waitFor(() => expect(app.element(".expense-csv-result").textContent).toContain("17 expenses imported successfully"));
});
// 기능 : 빠른 중복 제출은 한 요청으로 제한하고 처리 중 취소 후에는 새 파일 단계만 남긴다.
it("G78 blocks duplicate submit and cancels an uncommitted import", async () => {
  await app.choose(".company-tools select", "slow"); await app.choose('[aria-label="Import data type"]', "Expenses"); await selectFile(valid); await clickText("Import CSV"); await mapColumns();
  await clickText("Import Data", true); await clickText("Cancel import", true); expect(app.element(".expense-csv-file").textContent).toContain("Include a file");
  await app.choose(".company-tools select", "normal"); await app.choose('[aria-label="Import data type"]', "Expenses"); await selectFile(valid); await clickText("Import CSV"); await mapColumns();
  const submit = app.element<HTMLButtonElement>('.expense-csv button[type="submit"]'); await act(async () => { submit.click(); submit.click(); });
  await app.waitFor(() => expect(app.element(".expense-csv-result").textContent).toContain("2 expenses imported successfully"));
  const ids = Array.from(document.querySelectorAll(".expense-csv-result [data-expense-id]"), node => node.getAttribute("data-expense-id")); expect(new Set(ids).size).toBe(2); expect(ids[0]).toContain("created-1");
});
// 기능 : 파일 선택 취소·잘못된 파일·교체·취소·빠른 이탈에서 저장되지 않은 입력 수명을 검증한다.
it("G78 preserves selection on chooser cancellation and rejects invalid replacement without importing stale data", async () => {
  await app.choose('[aria-label="Import data type"]', "Expenses"); await selectFile(valid); await act(async () => { const input = app.element<HTMLInputElement>('input[type="file"]'); Object.defineProperty(input, "files", { configurable: true, value: [] }); input.dispatchEvent(new Event("change", { bubbles: true })); }); expect(app.element(".expense-csv-file").textContent).toContain("virtual.csv");
  await act(async () => { const input = app.element<HTMLInputElement>('input[type="file"]'); Object.defineProperty(input, "files", { configurable: true, value: [new File(["bad"], "invalid.txt")] }); input.dispatchEvent(new Event("change", { bubbles: true })); }); await app.waitFor(() => expect(app.element(".expense-csv [role=alert]").textContent).toContain(".csv"));
  const button = Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find(node => node.textContent === "Import CSV")!; expect(button.disabled).toBe(true);
  await selectFile(valid.replace("한글 비용", "Replacement"), "replacement.csv"); await clickText("Import CSV"); await mapColumns(); await clickText("Cancel"); expect(document.querySelector(".expense-csv-mapping")).toBeNull(); expect(app.element(".expense-csv-file").textContent).toContain("Include a file");
  await app.navigate("/app/settings/profile"); await act(async () => router.navigate(-1)); await app.waitFor(() => expect(app.element<HTMLSelectElement>('[aria-label="Import data type"]').value).toBe(""));
});
// 기능 : 처리 실패와 저장 후 재조회 실패를 구분하고 재시도 완료가 옮긴 초점을 빼앗지 않도록 한다.
it("G78 retries failed writes and committed lookups without duplicating expenses or stealing focus", async () => {
  await app.choose(".company-tools select", "write-error"); await app.choose('[aria-label="Import data type"]', "Expenses"); await selectFile(valid); await clickText("Import CSV"); await mapColumns(); await clickText("Import Data");
  await app.waitFor(() => expect(app.element(".expense-csv-errors").textContent).toContain("preserved")); await clickText("Retry same import", true); await act(async () => app.element(".company-tools summary").focus());
  await app.waitFor(() => expect(app.element(".expense-csv-result").textContent).toContain("2 expenses imported successfully")); expect(document.activeElement === app.element(".company-tools summary")).toBe(true);
  await app.choose(".company-tools select", "read-error"); await app.choose('[aria-label="Import data type"]', "Expenses"); await selectFile(valid); await clickText("Import CSV"); await mapColumns(); await clickText("Import Data");
  await app.waitFor(() => expect(app.element(".expense-csv [role=alert]").textContent).toContain("Your expenses were saved")); await clickText("Read saved expenses", true); await app.waitFor(() => expect(app.element(".expense-csv-result").textContent).toContain("2 expenses imported successfully"));
});
// 기능 : URL 복구·모달 취소·허용된 읽기와 금지된 멤버 쓰기를 구분한다.
it("G78 recovers invalid URLs, closes navigation notices and blocks non-owner imports", async () => {
  await app.navigate("/app/settings/integrations?workspaceId=other&keep=yes#context"); await clickText("Return to Integrations & Data", true); await app.waitFor(() => expect(router.state.location.search).toBe("?keep=yes")); expect(document.activeElement === app.element(".integrations-heading > h2")).toBe(true);
  await clickText("Request an integration", true); expect(document.querySelector("dialog[open]")).not.toBeNull(); await app.navigate("/app/settings/integrations?keep=changed"); expect(document.querySelector("dialog[open]")).toBeNull();
  await app.choose(".preview-tools label:first-of-type select", "preview-b"); await app.waitFor(() => expect(app.element(".expense-csv").textContent).toContain("Only the workspace owner")); await app.choose('[aria-label="Import data type"]', "Expenses"); expect(app.element<HTMLInputElement>('input[type="file"]').disabled).toBe(true);
});
// 기능 : 더 늦은 파일 읽기가 새 선택을 덮어쓰지 않는지 FileReader 경합을 메모리에서 검증한다.
it("G78 discards a late file read after another selection", async () => {
  await app.choose('[aria-label="Import data type"]', "Expenses");
  const original = FileReader.prototype.readAsArrayBuffer, readers: FileReader[] = [];
  vi.spyOn(FileReader.prototype, "readAsArrayBuffer").mockImplementation(function(this: FileReader, blob: Blob) { if (!readers.length) readers.push(this); else original.call(this, blob); });
  await act(async () => { const input = app.element<HTMLInputElement>('input[type="file"]'); Object.defineProperty(input, "files", { configurable: true, value: [new File([valid], "slow.csv")] }); input.dispatchEvent(new Event("change", { bubbles: true })); });
  await selectFile(valid, "new.csv"); expect(readers[0]!.onload).toBeNull(); expect(app.element(".expense-csv-file").textContent).toContain("new.csv");
});
// 기능 : 파일 단계 안에서 제거한 버튼의 초점은 복구하고 같은 단계 취소는 살아 있는 초점을 보존한다.
it("G78 restores focus after removing a file without stealing focus from a surviving control", async () => {
  await app.choose('[aria-label="Import data type"]', "Expenses"); await selectFile(valid);
  await act(async () => { const remove = app.element<HTMLButtonElement>('[aria-label="Remove selected CSV"]'); remove.focus(); remove.click(); });
  expect(app.element(".expense-csv-file").textContent).toContain("Include a file");
  expect(document.activeElement === app.element(".expense-csv h2")).toBe(true);
  await selectFile(valid); await clickText("Cancel", true);
  expect(document.activeElement?.textContent).toBe("Cancel");
});
// 기능 : 키보드 파일 진입점은 보이는 버튼 하나로 제공하고 필수 매핑을 보조 기술에도 표시한다.
it("G78 exposes one visible file entry and required mapping semantics", async () => {
  await app.choose('[aria-label="Import data type"]', "Expenses");
  expect(app.element<HTMLInputElement>('input[type="file"]').tabIndex).toBe(-1);
  const chooser = app.element<HTMLButtonElement>(".expense-csv-file button"); expect(chooser.disabled).toBe(false); expect(chooser.tabIndex).toBe(0);
  await selectFile(valid); await clickText("Import CSV");
  for (const field of ["Name", "Amount", "Date"]) expect(app.element(`[aria-label="Map ${field}"]`).getAttribute("aria-required")).toBe("true");
  for (const field of ["Billable", "Currency"]) expect(app.element(`[aria-label="Map ${field}"]`).getAttribute("aria-required")).not.toBe("true");
});
// 기능 : 조합 중 명시적 취소 뒤 새 입력은 제출 가능하고 확정 후 조회 취소는 같은 저장 ID를 보존한다.
it("G78 clears canceled composition and only retries lookup after a committed import", async () => {
  await app.choose(".company-tools select", "slow"); await app.choose('[aria-label="Import data type"]', "Expenses");
  await selectFile(valid); await clickText("Import CSV"); await mapColumns();
  await act(async () => app.element('[aria-label="Map Name"]').dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })));
  await clickText("Cancel", true); await selectFile(valid); await clickText("Import CSV"); await mapColumns(); await clickText("Import Data", true);
  await app.waitFor(() => expect(app.element(".expense-csv-progress").textContent).toContain("Reading saved expenses"));
  await clickText("Cancel lookup", true);
  const receipt = app.element('.expense-csv [role="alert"]').getAttribute('data-import-request'); expect(receipt).toBeTruthy();
  await clickText("Read saved expenses", true); await app.waitFor(() => expect(app.element(".expense-csv-result").textContent).toContain("2 expenses imported successfully"));
  expect(app.element(".expense-csv-result [data-expense-id]").getAttribute("data-expense-id")).toContain("created-1");
  expect(document.querySelectorAll(".expense-csv-result [data-expense-id]")).toHaveLength(2);
});
