import type { Message } from "@/lib/i18n/translate";
import { useEffect, useRef, useState } from "react";
import { clientImageError } from "../model/client-edits";
import type { ClientImage } from "../model/client-edits";
import { useClientEntry } from "./use-client-entry";
// 기능 : 파일 선택·실제 디코딩·미리보기를 저장과 분리하고 마지막 선택만 초안으로 반영한다.
export function useClientImageDraft(initial: ClientImage | null) {
  const entry = useClientEntry();
  const [image, setImage] = useState(initial); const [changed, setChanged] = useState(false);
  const [reading, setReading] = useState(false); const [error, setError] = useState<Message | null>(null);
  const request = useRef<AbortController | null>(null); const lastFile = useRef<File | null>(null);
  // 기능 : 이미지 편집기를 떠난 뒤 디코딩된 파일이 다시 나타나지 않게 한다.
  useEffect(function bindReading() { return function dispose() { request.current?.abort(); request.current = null; lastFile.current = null; }; }, []);
  // 기능 : 허용 파일의 디코딩 성공만 표시하고 잘못된 형식·손상 파일은 저장하지 않는다.
  async function select(file: File) {
    if (!entry.isCurrent()) return;
    request.current?.abort(); const controller = new AbortController(); request.current = controller; lastFile.current = file; setReading(false); setError(null);
    const signal = AbortSignal.any([controller.signal, entry.lifetime.controller.signal]);
    const invalid = clientImageError(file); if (invalid) { setError({ key: "clientImage.help" }); return; }
    setReading(true);
    try { const bitmap = await createImageBitmap(file); bitmap.close(); signal.throwIfAborted(); if (entry.isCurrent()) { setImage({ file, name: file.name }); setChanged(true); } }
    catch { if (!signal.aborted && entry.isCurrent()) setError({ key: "clientImage.readError" }); }
    finally { if (request.current === controller && entry.isCurrent()) setReading(false); }
  }
  // 기능 : 실패한 파일을 보존해 재선택 없이 로컬 디코딩을 다시 시도한다.
  function retry() { if (entry.isCurrent() && lastFile.current) void select(lastFile.current); }
  // 기능 : 명시적 닫기에서 읽기와 재시도 파일 참조를 즉시 폐기한다.
  function cancel() { if (!entry.isCurrent()) return; request.current?.abort(); request.current = null; lastFile.current = null; setReading(false); }
  return { image, changed, reading, error, select, retry, cancel };
}
