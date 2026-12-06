import { parseExpenseCsv, type CsvSelection } from "./expense-csv";
// 기능 : 사용자가 선택한 파일만 메모리에서 읽고 UTF-8 오류·취소를 명시적으로 전달한다.
export function readExpenseCsv(file: File, id: string, signal: AbortSignal): Promise<CsvSelection> {
  if (!/\.csv$/i.test(file.name) || file.name.length > 255 || !file.size || file.size > 2 * 1024 * 1024) return Promise.reject(new Error("Choose a non-empty .csv file up to 2 MB with a name of at most 255 characters."));
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    // 기능 : 완료 후 취소 리스너와 파일 읽기 핸들러를 정리한다.
    function cleanup() { signal.removeEventListener("abort", cancel); reader.onload = null; reader.onerror = null; reader.onabort = null; }
    // 기능 : 이탈·교체된 파일 읽기 결과를 폐기한다.
    function cancel() { cleanup(); reader.abort(); reject(new DOMException("CSV reading canceled", "AbortError")); }
    if (signal.aborted) { cancel(); return; } signal.addEventListener("abort", cancel, { once: true });
    reader.onerror = () => { cleanup(); reject(new Error("Unable to read this local file. Retry or choose another CSV.")); };
    // 기능 : FileReader 자체의 중단도 Promise를 종료하고 파일·리스너 참조를 해제한다.
    reader.onabort = function aborted() { cleanup(); reject(new DOMException("CSV reading canceled", "AbortError")); };
    reader.onload = () => { cleanup(); try { signal.throwIfAborted(); const text = new TextDecoder("utf-8", { fatal: true }).decode(reader.result as ArrayBuffer); resolve({ id, name: file.name, text, parsed: parseExpenseCsv(text) }); } catch (error) { reject(error instanceof TypeError ? new Error("Unable to decode this file. Save it as UTF-8 CSV.") : error); } };
    try { reader.readAsArrayBuffer(file); } catch (error) { cleanup(); reject(error); }
  });
}
