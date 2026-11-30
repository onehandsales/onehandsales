import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, FormEvent, KeyboardEvent } from "react";
import { Dialog } from "@/components/ui/dialog";
import { useObjectUrl } from "@/lib/use-object-url";

// 기능 : 포털 전용 이미지 선택·디코딩·재시도를 저장과 분리하고 취소 시 원래 파일을 보존한다.
export function PortalHeaderDialog({ file, pending, error, retry, onSave, onEdit, onClose, onSaved }: { file: File | null; pending: boolean; error: string; retry: boolean; onSave: (file?: File | null) => Promise<boolean>; onEdit: () => void; onClose: () => void; onSaved: () => void }) {
  const [draft, setDraft] = useState(file); const [reading, setReading] = useState(false); const [fileError, setFileError] = useState("");
  const last = useRef<File | null>(null); const generation = useRef(0); const composing = useRef(false); const url = useObjectUrl(draft);
  // 기능 : 이탈한 파일 디코딩 결과와 로컬 초안을 폐기한다.
  useEffect(function lifetime() { const requestGeneration = generation; return function cleanup() { requestGeneration.current++; }; }, []);
  // 기능 : 기존 로컬 PNG/JPEG/WebP·2MB 정책으로 실제 디코딩한 파일만 초안에 반영한다.
  async function read(selected: File) {
    const attempt = ++generation.current; last.current = selected; onEdit(); setFileError("");
    if (!["image/png", "image/jpeg", "image/webp"].includes(selected.type) || !selected.size || selected.size > 2 * 1024 * 1024) { setReading(false); setFileError("Choose a PNG, JPEG or WebP image up to 2 MB (local preview limit)."); return; }
    setReading(true);
    try { const bitmap = await createImageBitmap(selected); bitmap.close(); if (generation.current === attempt) setDraft(selected); }
    catch { if (generation.current === attempt) setFileError("Unable to read this local image. The saved header is unchanged."); }
    finally { if (generation.current === attempt) setReading(false); }
  }
  // 기능 : 파일 선택 취소는 기존 저장값과 현재 초안을 그대로 유지한다.
  function choose(event: ChangeEvent<HTMLInputElement>) { const selected = event.currentTarget.files?.[0]; event.currentTarget.value = ""; if (selected) void read(selected); }
  // 기능 : 저장 실패는 최초 파일 의도를 재시도하고 성공할 때만 편집기를 닫는다.
  async function submit(event: FormEvent) { event.preventDefault(); if (pending || reading || fileError || composing.current) return; if (await onSave(retry ? undefined : draft)) onSaved(); }
  // 기능 : 조합 확정 Enter를 헤더 저장으로 처리하지 않는다.
  function guard(event: KeyboardEvent) { if (event.key === "Enter" && (composing.current || event.nativeEvent.isComposing)) event.preventDefault(); }
  // 기능 : 제거는 전체 저장 이전까지 헤더 초안만 비우고 파일 오류·늦은 결과를 폐기한다.
  function remove() { generation.current++; last.current = null; setReading(false); setFileError(""); setDraft(null); onEdit(); }
  // 기능 : 실패한 최초 파일을 변경 없이 다시 디코딩한다.
  function retryImage() { if (last.current) void read(last.current); }
  return <Dialog title="Client Portal Header Image" className="portal-header-dialog" onClose={onClose} description="Local image preview. Save updates this portal only; no file is uploaded.">
    <form onSubmit={submit} onCompositionStart={() => { composing.current = true; }} onCompositionEnd={() => { composing.current = false; }} onKeyDown={guard}>
      <label>Custom Header<input type="file" aria-label="Choose portal header" accept="image/png,image/jpeg,image/webp" onChange={choose} disabled={pending}/></label>
      {url && <img className="portal-header-draft" src={url} alt={draft?.name ?? "Header draft"}/>}
      <p>{draft?.name ?? "No custom image"}</p><button type="button" onClick={remove} disabled={pending}>Remove image</button>
      {reading && <p role="status">Reading image…</p>}{fileError && <div role="alert"><p>{fileError}</p><button type="button" onClick={retryImage}>Retry image</button></div>}
      {error && <p role="alert">{error}</p>}<div className="portal-dialog-actions"><button type="button" onClick={onClose}>Cancel</button><button className="client-primary" type="submit" disabled={pending || reading || !!fileError}>{pending ? "Saving…" : retry ? "Retry header save" : "Save header"}</button></div>
    </form>
  </Dialog>;
}
