import { expect, it } from "vitest";
import { csvMappingComplete, emptyCsvMapping, parseExpenseCsv, validateExpenseCsv, type CsvMapping } from "./expense-csv";
import { readExpenseCsv } from "./read-expense-csv";
const mapping: CsvMapping = { Name: "column:0", Amount: "column:1", Date: "column:2", Billable: "column:3", Currency: "column:4" };
// 기능 : 로컬 File 읽기의 잘못된 UTF-8·빈 파일·형식·취소를 실제 업로드 없이 확인한다.
it("G78 rejects unsupported encodings and canceled local reads", async () => {
  const signal = new AbortController().signal;
  await expect(readExpenseCsv(new File([new Uint8Array([0xff, 0xfe, 0x41, 0x00])], "utf16.csv"), "one", signal)).rejects.toThrow("UTF-8");
  await expect(readExpenseCsv(new File([], "empty.csv"), "two", signal)).rejects.toThrow("non-empty");
  await expect(readExpenseCsv(new File(["A,B,C\nx,1,2"], "file.tsv"), "three", signal)).rejects.toThrow(".csv");
  const controller = new AbortController(); controller.abort(); await expect(readExpenseCsv(new File(["A,B,C\nx,1,2"], "valid.csv"), "four", controller.signal)).rejects.toMatchObject({ name: "AbortError" });
  const parsed = await readExpenseCsv(new File([new Uint8Array([239,187,191]), "A,B,C\nx,1,2"], "bom.csv"), "five", signal); expect(parsed.id).toBe("five"); expect(parsed.parsed.columns[0]!.name).toBe("A");
});
// 기능 : 메모리 CSV의 BOM·개행·따옴표·빈 헤더/셀과 위치 ID를 검증한다.
it("G78 parses Unicode, quotes and physical lines without executing text or conflating duplicate headers", () => {
  const csv = parseExpenseCsv('\ufeffName,Name,,Billable,Currency\r\n"한글,""인용""\n둘째 줄",12.34,2024-02-29,,USD\r\n\r\n=SUM(A1),1,2024-03-01,FALSE,EUR\r\n');
  expect(csv.columns.map(column => column.id)).toEqual(["column:0", "column:1", "column:2", "column:3", "column:4"]);
  expect(csv.records.map(row => row.line)).toEqual([2, 5]); expect(csv.records[0]!.cells[0]).toBe('한글,"인용"\n둘째 줄'); expect(csv.records[1]!.cells[0]).toBe("=SUM(A1)");
  const checked = validateExpenseCsv(csv, mapping); expect(checked.issues).toEqual([]); expect(checked.rows[0]!.draft.billable).toBe(false); expect(checked.rows[1]!.draft.currency).toBe("EUR");
});
// 기능 : malformed·헤더만·열 불일치·인코딩·크기 한도를 묵시적으로 변환하지 않는다.
it("G78 rejects malformed and unsupported files", () => {
  for (const value of ["", "Name,Amount,Date\n", "Name;Amount;Date\nA;1;2024-01-01", 'A,B,C\n"unclosed,1,2', 'A,B,C\n"a"b,1,2', 'A,B,C\na"b,1,2', "A,B,C\na,1", "A,B,C\na,1,2,3", "A,B,C\n\u0000,1,2", "A,B,C\n\ufffd,1,2", "A\tB\tC\nx\t1\t2", `A,B,C\n${"x".repeat(10001)},1,2`]) expect(() => parseExpenseCsv(value)).toThrow();
  expect(() => parseExpenseCsv("A,B,C\n" + "x,1,2024-01-01\n".repeat(1001))).toThrow("1,000");
  expect(() => parseExpenseCsv("A".repeat(2 * 1024 * 1024 + 1))).toThrow("2 MB");
  expect(() => parseExpenseCsv(Array.from({ length: 51 }, (_, i) => `Col${i}`).join(",") + "\na,b,c")).toThrow("50 columns");
});
// 기능 : 원본 두 샘플만 빌린 가상17행으로 Billable 우선 오류를 재현하며 실제 원본 파일 복원과 구분한다.
it("G78 allows duplicate mappings and validates all rows instead of returning filename-based errors", () => {
  const csv = parseExpenseCsv("Account,Balance,Date\n" + Array.from({ length: 17 }, (_, i) => `My Cash Account,-10.00,2023-12-${String(i + 4).padStart(2, "0")}`).join("\n"));
  const wrong = { Name: "column:0", Amount: "column:1", Date: "column:2", Billable: "column:0", Currency: "column:2" };
  expect(csvMappingComplete(csv, wrong)).toBe(true); expect(csvMappingComplete(csv, emptyCsvMapping)).toBe(false);
  const result = validateExpenseCsv(csv, wrong); expect(result.visibleIssues).toHaveLength(17); expect(result.visibleIssues.map(row => row.line)).toEqual(Array.from({ length: 17 }, (_, i) => i + 2)); expect(result.visibleIssues.every(row => row.field === "Billable")).toBe(true);
  expect(result.issues.some(row => row.field === "Currency")).toBe(true); expect(result.issues.some(row => row.field === "Amount")).toBe(true);
  expect(validateExpenseCsv(csv, { ...wrong, Billable: "" }).visibleIssues.some(row => row.field === "Currency")).toBe(true);
});
// 기능 : 원시 금액·날짜·불리언·통화 계약을 기존 비용과 동일하게 검증한다.
it("G78 distinguishes blank, zero, negative, precision, leap dates and optional defaults", () => {
  const inputs = [",1,2024-02-29,,", "A,0,2024-02-29,true,USD", "A,-10,2024-02-29,true,USD", "A,1.001,2024-02-29,true,USD", "A,1000000000,2024-02-29,true,USD", "A,1,2023-02-29,true,USD", "A,1,2024-02-30,true,USD", "A,1,2024-01-01,yes,USD", "A,1,2024-01-01,,JPY", "A,,2024-01-01,,USD"];
  for (const line of inputs) expect(validateExpenseCsv(parseExpenseCsv(`Name,Amount,Date,Billable,Currency\n${line}`), mapping).issues.length).toBeGreaterThan(0);
  const valid = validateExpenseCsv(parseExpenseCsv('Name,Amount,Date,Billable,Currency\n"<img src=x>",999999999.99,2100-12-31, TrUe , eur \nA,0.01,1900-01-01,,'), mapping);
  expect(valid.issues).toEqual([]); expect(valid.rows[0]!.draft).toMatchObject({ name: "<img src=x>", currency: "EUR", billable: true }); expect(valid.rows[1]!.draft).toMatchObject({ currency: "USD", billable: false });
});
// 기능 : 상한과 빈 물리 줄·빈 셀·다중 행 레코드의 시작 줄을 별개로 검증한다.
it("G78 preserves exact limits, empty cells and multiline record positions", () => {
  const columns = Array.from({ length: 50 }, (_, index) => `C${index}`), row = Array.from({ length: 50 }, () => "").join(",");
  const maximum = parseExpenseCsv(`${columns.join(",")}\n${Array.from({ length: 1000 }, () => row).join("\n")}`);
  expect(maximum.columns).toHaveLength(50); expect(maximum.records).toHaveLength(1000); expect(maximum.records.at(-1)?.id).toBe("record:1001");
  expect(parseExpenseCsv(`A,B,C\n${"😀".repeat(5000)},1,2`).records[0]?.cells[0]).toHaveLength(10000);
  const parsed = parseExpenseCsv('Name,Amount,Date\n\n"",,\n"first\nsecond",1,2023-02-29');
  expect(parsed.records.map(value => [value.id, value.line])).toEqual([["record:2", 3], ["record:3", 4]]);
  expect(validateExpenseCsv(parsed, { ...emptyCsvMapping, Name: "column:0", Amount: "column:1", Date: "column:2" }).issues.find(value => value.recordId === "record:3")).toMatchObject({ line: 4, field: "Date" });
  for (const amount of ["1e2", "1.", ".1", "+1"]) expect(validateExpenseCsv(parseExpenseCsv(`Name,Amount,Date,Billable,Currency\nA,${amount},2024-01-01,,`), mapping).issues).toContainEqual(expect.objectContaining({ field: "Amount" }));
});
