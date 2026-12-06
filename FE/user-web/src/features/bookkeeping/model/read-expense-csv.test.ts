import { expect, it, vi } from "vitest";
import { readExpenseCsv } from "./read-expense-csv";
// 기능 : 메모리 FileReader의 자체 중단·동기 실패가 요청과 리스너를 남기지 않는지 확인한다.
it("settles spontaneous reader aborts and synchronous read failures with cleanup", async () => {
  const controller = new AbortController(), remove = vi.spyOn(controller.signal, "removeEventListener");
  const readers: FileReader[] = [];
  const read = vi.spyOn(FileReader.prototype, "readAsArrayBuffer").mockImplementation(function (this: FileReader) { readers.push(this); this.dispatchEvent(new ProgressEvent("abort")); });
  const file = new File(["Name,Amount,Date\nLocal,1,2024-02-06"], "memory.csv");
  await expect(readExpenseCsv(file, "one", controller.signal)).rejects.toMatchObject({ name: "AbortError" });
  expect([readers.at(-1)!.onload, readers.at(-1)!.onerror, readers.at(-1)!.onabort]).toEqual([null, null, null]); expect(remove).toHaveBeenCalledTimes(1);
  read.mockImplementation(function (this: FileReader) { readers.push(this); throw new Error("local read failed"); });
  await expect(readExpenseCsv(file, "two", controller.signal)).rejects.toThrow("local read failed");
  expect([readers.at(-1)!.onload, readers.at(-1)!.onerror, readers.at(-1)!.onabort]).toEqual([null, null, null]); expect(remove).toHaveBeenCalledTimes(2);
});
