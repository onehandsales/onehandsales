import { useEffect, useRef, useState } from "react";
import { eventImageIssue } from "../model/event-settings";
import type { EventBranding } from "../model/scheduling-types";
// 기능 : 로컬 이미지 디코딩·오류·재시도를 관리하고 저장·회사 정보 변경과 분리한다.
export function useEventImage(onChange: (image: EventBranding["logo"]) => void, onBusy: (busy: boolean) => void) {
  const changeRef = useRef(onChange);
  // 기능 : 파일 읽기 중 변경한 테마·브랜딩을 최신 콜백으로 보존한다.
  useEffect(function latestChange() { changeRef.current = onChange; }, [onChange]);
  const [pending, setPending] = useState(false); const [error, setError] = useState(""); const request = useRef<AbortController | null>(null); const last = useRef<File | null>(null);
  // 기능 : 선택 취소와 이탈에서 디코딩 결과를 폐기한다.
  function cancel() { request.current?.abort(); request.current = null; setPending(false); setError(""); onBusy(false); }
  // 기능 : 이미지 읽기는 메모리에서만 수행하고 성공한 파일만 초안에 전달한다.
  async function select(file: File) { cancel(); last.current = file; const issue = eventImageIssue(file); if (issue) { setError(issue); return; } const controller = new AbortController(); request.current = controller; setPending(true); onBusy(true); try { const bitmap = await createImageBitmap(file); bitmap.close(); controller.signal.throwIfAborted(); changeRef.current({ id: `event-image-${crypto.randomUUID()}`, name: file.name, file }); } catch { if (!controller.signal.aborted) setError("Unable to read this local image. Retry or choose another file."); } finally { if (request.current === controller) { request.current = null; setPending(false); onBusy(false); } } }
  // 기능 : 마지막 선택 파일만 다시 읽는다.
  function retry() { if (last.current) void select(last.current); }
  // 기능 : 이미지 제거는 현재 유형 초안에만 반영한다.
  function remove() { cancel(); last.current = null; changeRef.current(null); }
  // 기능 : 단계나 화면 이탈 뒤 오래된 파일 선택이 초안에 반영되지 않게 한다.
  useEffect(function lifetime() { return function cleanup() { request.current?.abort(); onBusy(false); }; }, [onBusy]);
  return { select, retry, remove, cancel, pending, error };
}
