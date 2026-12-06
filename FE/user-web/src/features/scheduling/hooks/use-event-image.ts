import { useEffect, useRef, useState } from "react";
import { eventImageIssue } from "../model/event-settings";
import type { EventBranding } from "../model/scheduling-types";
// 기능 : 파일 선택 세대와 방문을 묶고 최신 브랜딩의 이미지 필드만 교체한다.
export function useEventImage(onChange: (image: EventBranding["logo"]) => void, onBusy: (busy: boolean) => void, current: () => boolean, signal: AbortSignal) {
  const callbacks = useRef({ onChange, onBusy, current });
  useEffect(function latestCallbacks() { callbacks.current = { onChange, onBusy, current }; }, [onChange, onBusy, current]);
  const [pending, setPending] = useState(false); const [error, setError] = useState("");
  const request = useRef<AbortController | null>(null); const last = useRef<File | null>(null);
  const generation = useRef(0); const [version, setVersion] = useState(0); const mounted = useRef(true);
  // 기능 : 이전 파일의 취소·제거·재시도와 현재 파일을 구분한다.
  function active() { return mounted.current && !signal.aborted && current() && generation.current === version; }
  // 기능 : 현재 읽기만 폐기하고 다음 렌더 전에도 이전 파일 제어를 만료시킨다.
  function clear() { request.current?.abort(); request.current = null; last.current = null; generation.current++; setVersion(generation.current); setPending(false); setError(""); callbacks.current.onBusy(false); }
  // 기능 : 유효한 선택 파일만 디코딩하고 완료 시 비트맵을 해제하며 이전 이미지는 실패 때 보존한다.
  async function select(file: File) {
    if (!active()) return;
    clear(); last.current = file;
    const issue = eventImageIssue(file); if (issue) { setError(issue); return; }
    const controller = new AbortController(); request.current = controller; setPending(true); callbacks.current.onBusy(true);
    // 기능 : 이 요청이 현재 파일과 방문의 소유자인지 완료 직전에 확인한다.
    function owned() { return mounted.current && !signal.aborted && !controller.signal.aborted && request.current === controller; }
    try { const bitmap = await createImageBitmap(file); bitmap.close(); if (owned()) callbacks.current.onChange({ id: `event-image-${crypto.randomUUID()}`, name: file.name, file }); }
    catch { if (owned()) setError("Unable to read this local image. Retry or choose another file."); }
    finally { if (request.current === controller) { request.current = null; if (mounted.current && !signal.aborted) { setPending(false); callbacks.current.onBusy(false); } } }
  }
  // 기능 : 실패한 현재 파일의 재시도만 허용한다.
  function retry() { if (active() && error && !request.current && last.current) void select(last.current); }
  // 기능 : 현재 읽기 취소는 저장된 이미지와 다른 입력을 유지한다.
  function cancel() { if (active()) clear(); }
  // 기능 : 현재 이미지 제거만 초안에 반영한다.
  function remove() { if (!active()) return; clear(); callbacks.current.onChange(null); }
  useEffect(function lifetime() {
    mounted.current = true;
    // 기능 : 실제 방문 종료 즉시 읽기를 취소하고 파일 참조를 해제한다.
    function abort() { request.current?.abort(); request.current = null; last.current = null; }
    signal.addEventListener("abort", abort, { once: true });
    return function dispose() { mounted.current = false; abort(); signal.removeEventListener("abort", abort); callbacks.current.onBusy(false); };
  }, [signal]);
  return { select, retry, remove, cancel, pending, error, active };
}
