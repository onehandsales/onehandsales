import { useLocale } from "@/lib/i18n/use-locale";
import { LocalImageCard as TemplateFileCard } from "@/components/ui/local-image-card";
import { useEffect,useRef,useState } from "react";
import type { TemplateFile } from "../model/template-types";
import { templateFileError } from "../model/template-values";
export { LocalImageCard as TemplateFileCard } from "@/components/ui/local-image-card";

// 기능 : 파일 선택·실제 로컬 디코딩·재시도·취소를 상위 편집 초안에만 반영한다.
export function TemplateFiles({ files, disabled, onChange, onReading, isCurrent, isLocked, entryKey }: { files: TemplateFile[]; disabled: boolean; onChange: (files: TemplateFile[]) => void; onReading: (reading: boolean) => void; isCurrent: () => boolean; isLocked: () => boolean; entryKey: string }) {
  const { t, locale } = useLocale();
  const input = useRef<HTMLInputElement>(null); const request = useRef<AbortController | null>(null); const last = useRef<File | null>(null);
  const section = useRef<HTMLElement>(null); const add = useRef<HTMLButtonElement>(null); const retry = useRef<HTMLButtonElement>(null); const previousFocus = useRef<Element | null>(null);
  const latest = useRef(files); latest.current = files; const renderedRequest = request.current; const lastAttempt = useRef<object | null>(null); const renderedAttempt = lastAttempt.current;
  const [error, setError] = useState(""); const [reading, setReading] = useState(false);
  // 기능 : 편집기 이탈 이후의 파일 디코딩 결과를 폐기한다.
  useEffect(function bindReading() { setReading(false); onReading(false); setError(""); last.current = null; lastAttempt.current = null; return function cleanup() { request.current?.abort(); request.current = null; }; }, [entryKey, onReading]);
  // 기능 : 사라진 첨부 제어의 초점을 복구하되 읽는 동안 사용자가 옮긴 초점은 유지한다.
  useEffect(function restoreAttachmentFocus() {
    if (!isCurrent() || reading || disabled || !previousFocus.current) return;
    const previous = previousFocus.current; previousFocus.current = null;
    if (document.activeElement === document.body || document.activeElement === previous) (error ? retry.current : add.current)?.focus();
  }, [reading, disabled, error, files, isCurrent]);
  // 기능 : 새 파일 의도만 처리하고 손상 파일을 성공 첨부로 표시하지 않는다.
  async function select(file: File) {
    if (!isCurrent() || isLocked()) return; lastAttempt.current = {};
    previousFocus.current = section.current?.contains(document.activeElement) ? document.activeElement : null;
    request.current?.abort(); const controller = new AbortController(); request.current = controller; last.current = file;
    const invalid = templateFileError(file); setError(invalid); setReading(false); onReading(false); if (invalid) { request.current = null; return; }
    setReading(true); onReading(true);
    try {
      const bitmap = await createImageBitmap(file); bitmap.close(); controller.signal.throwIfAborted(); if (!isCurrent() || isLocked()) return;
      latest.current = [...latest.current, { id: crypto.randomUUID(), file, name: file.name }]; onChange(latest.current); last.current = null; lastAttempt.current = null; setError("");
    } catch { if (!controller.signal.aborted && isCurrent()) setError("Unable to read this image. Retry or choose another file."); }
    finally { if (request.current === controller && isCurrent()) { request.current = null; setReading(false); onReading(false); } }
  }
  // 기능 : 파일 읽기만 취소하며 이미 확정된 편집 초안의 파일은 보존한다.
  function cancelRead() { if (!isCurrent() || !renderedRequest || request.current !== renderedRequest) return; stopRead(); }
  // 기능 : 현재 실패한 파일 의도만 재시도하며 성공 후 이전 재시도는 거부한다.
  function retryRead() { if (!isCurrent() || isLocked() || request.current || !renderedAttempt || renderedAttempt !== lastAttempt.current || !last.current) return; void select(last.current); }
  // 기능 : 현재 읽기와 파일 참조를 정리하고 상위 입력 잠금을 해제한다.
  function stopRead() { previousFocus.current = section.current?.contains(document.activeElement) ? document.activeElement : null; request.current?.abort(); request.current = null; last.current = null; lastAttempt.current = null; setReading(false); onReading(false); setError(""); }
  // 기능 : 선택 대화상자의 취소는 유지하고 유효한 새 선택만 디코딩한다.
  function handleSelection() { if (!isCurrent() || isLocked()) return; const file = input.current?.files?.[0]; if (input.current) input.current.value = ""; if (file) void select(file); }
  // 기능 : 해당 첨부 ID만 초안에서 제거하고 늦은 읽기 결과를 막는다.
  function remove(id: string) { if (!isCurrent() || isLocked()) return; stopRead(); latest.current = latest.current.filter(entry => entry.id !== id); onChange(latest.current); }
  return <section ref={section} className="template-files"><h3>{t({ key: "taskDetail.files" })}</h3><div className="template-file-list">{files.map(entry => <TemplateFileCard key={`${entryKey}:${entry.id}`} entry={entry} isCurrent={isCurrent} onRemove={disabled ? undefined : () => remove(entry.id)} />)}</div>
    <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" aria-label={t({ key: "taskTemplate.file" })} className="sr-only" disabled={disabled} onChange={handleSelection} />
    <button ref={add} className="template-text-button" type="button" disabled={disabled || reading} onClick={() => { if (isCurrent() && !isLocked() && !request.current) input.current?.click(); }}>＋ {t({ key: "taskDetail.addFile" })}</button>
    {reading && <p role="status">{t({ key: "taskTemplate.readImage" })} <button type="button" onClick={cancelRead}>{t({ key: "taskTemplate.cancelImage" })}</button></p>}
    {error && <div role="alert"><p>{locale === "en" ? error : t({ key: error === "Choose a PNG, JPEG or WebP image." ? "taskTemplate.imageType" : error === "Choose an image up to 2 MB." ? "taskTemplate.imageSize" : "taskTemplate.imageError" })}</p><button ref={retry} type="button" disabled={disabled || reading} onClick={retryRead}>{t({ key: "taskTemplate.retryImage" })}</button></div>}
  </section>;
}
