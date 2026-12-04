import { useEffect, useRef, useState } from "react";
import type { LedgerFile } from "../model/bookkeeping-types";
import { expenseFileError } from "../model/expense-values";
import type { useBookkeepingEntry } from "./use-bookkeeping-entry";

// 기능 : 비용 이미지의 읽기 의도·실패·취소를 저장 요청과 분리하고 이전 첨부를 보존한다.
export function useExpenseImage(entry: ReturnType<typeof useBookkeepingEntry>, isCurrent: () => boolean, isLocked: () => boolean, onChange: (attachment: LedgerFile | null) => void, getAttachment: () => LedgerFile | null) {
  const request = useRef<AbortController | null>(null); const attempt = useRef<{ file: File; error: string } | null>(null);
  const [reading, setReading] = useState(false); const [error, setError] = useState(""); const renderedRequest = request.current; const renderedAttempt = attempt.current; const renderedAttachmentId = getAttachment()?.id;
  // 기능 : 방문 종료·StrictMode 정리에서 읽기 신호와 미저장 파일 참조를 폐기한다.
  useEffect(function lifetime() {
    const signal = entry.signal();
    // 기능 : 디코더의 늦은 완료가 새 초안에 적용되지 않게 한다.
    function abort() { request.current?.abort(); request.current = null; attempt.current = null; }
    signal.addEventListener("abort", abort, { once: true }); return () => { signal.removeEventListener("abort", abort); abort(); };
  }, [entry]);
  // 기능 : 파일 취소는 유지하고 새 선택만 검증·디코딩하여 최신 초안에 붙인다.
  async function select(file?: File) {
    if (!file || !isCurrent() || isLocked()) return;
    request.current?.abort(); request.current = null;
    const issue = expenseFileError(file) || (!file.name.trim() || file.name.length > 200 ? "Use an image filename of 1–200 characters." : "");
    const selected = { file, error: issue }; attempt.current = selected; setError(issue); setReading(false); if (issue) return;
    const controller = new AbortController(); request.current = controller; setReading(true);
    try {
      const bitmap = await createImageBitmap(file); bitmap.close(); controller.signal.throwIfAborted();
      if (!isCurrent() || isLocked() || request.current !== controller) return;
      onChange({ id: `ledger-file:${crypto.randomUUID()}`, name: file.name, file }); attempt.current = null; setError("");
    } catch { if (!controller.signal.aborted && isCurrent() && request.current === controller) { selected.error = "Unable to read this local image. Retry or choose another file."; setError(selected.error); } }
    finally { if (request.current === controller) { request.current = null; if (isCurrent()) setReading(false); } }
  }
  // 기능 : 현재 파일 읽기와 오류만 지우며 기존 첨부와 다른 입력을 유지한다.
  function stop() { request.current?.abort(); request.current = null; attempt.current = null; setReading(false); setError(""); }
  // 기능 : 이전 Cancel이 다음 파일 읽기를 취소하지 못하게 한다.
  function cancelRead() { if (!isCurrent() || isLocked() || !renderedRequest || request.current !== renderedRequest) return; stop(); }
  // 기능 : 실패한 동일 파일 의도만 재시도한다.
  function retry() { if (!isCurrent() || isLocked() || request.current || !renderedAttempt || attempt.current !== renderedAttempt) return; void select(renderedAttempt.file); }
  // 기능 : 현재 교체 오류를 무시하고 이전 이미지로 계속한다.
  function keepPrevious() { if (!isCurrent() || isLocked() || !renderedAttempt || attempt.current !== renderedAttempt || request.current) return; stop(); }
  // 기능 : 표시했던 동일 첨부만 제거하며 이전 Remove가 새 파일·읽기를 폐기하지 않게 한다.
  function remove() { if (!isCurrent() || isLocked() || !renderedAttachmentId || getAttachment()?.id !== renderedAttachmentId) return; stop(); onChange(null); }
  // 기능 : 렌더 전에도 읽기 또는 오류가 있는 비용 제출을 막는다.
  function blocked() { return !!request.current || !!attempt.current?.error; }
  return { select, remove, retry, keepPrevious, cancelRead, stop, reading, error, blocked };
}
