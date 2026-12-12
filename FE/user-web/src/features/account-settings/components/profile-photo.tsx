import { personalErrorCopy } from "../model/personal-copy";
import { useLocale } from "@/lib/i18n/use-locale";
import { useEffect, useRef, useState } from "react";
import { useObjectUrl } from "@/lib/use-object-url";
// 기능 : 개인 사진의 로컬 디코딩·재시도·제거만 담당하고 저장은 상위 프로필에 맡긴다.
export function ProfilePhoto({ file, initials, disabled, onChange, onBusy, onEdit, isCurrent }: { file: File | null; initials: string; disabled: boolean; onChange: (file: File | null) => void; onBusy: (busy: boolean) => void; onEdit: () => void; isCurrent: () => boolean }) {
  const { t } = useLocale();
  const input = useRef<HTMLInputElement>(null); const trigger = useRef<HTMLButtonElement>(null); const generation = useRef(0); const alive = useRef(true); const last = useRef<File | null>(null);
  const renderedGeneration = generation.current;
  const [reading, setReading] = useState(false); const [error, setError] = useState(""); const url = useObjectUrl(file);
  // 기능 : 이탈 후 늦은 디코딩 결과는 상위 초안을 바꾸지 못하게 한다.
  useEffect(function lifetime() { const counter = generation; alive.current = true; return function cleanup() { alive.current = false; counter.current++; }; }, []);
  // 기능 : 파일 오류가 해결되기 전에는 전체 프로필 저장을 막는다.
  useEffect(function busy() { return () => onBusy(false); }, [onBusy]);
  // 기능 : 유효한 파일만 디코딩 후 초안에 넣고 실패한 선택은 재시도용으로 유지한다.
  async function read(selected: File) {
    if (disabled || !alive.current || !isCurrent()) return;
    onBusy(true); const current = ++generation.current; last.current = selected; setError(""); onEdit();
    if (!["image/png", "image/jpeg", "image/webp"].includes(selected.type) || !selected.size || selected.size > 2 * 1024 * 1024) { setReading(false); setError("Choose a PNG, JPEG or WebP image up to 2 MB."); return; }
    setReading(true);
    try { const bitmap = await createImageBitmap(selected); bitmap.close(); if (current === generation.current && isCurrent()) { onChange(selected); onBusy(false); } }
    catch { if (current === generation.current && isCurrent()) setError("Unable to read this image. Your previous photo is preserved."); }
    finally { if (current === generation.current && isCurrent()) setReading(false); }
  }
  // 기능 : 사진 제어가 소유한 초점만 지속되는 진입점으로 돌려준다.
  function restoreFocus() { if (isCurrent() && alive.current && (document.activeElement === document.body || document.activeElement?.id === "main-content" || trigger.current?.closest(".personal-photo")?.contains(document.activeElement))) trigger.current?.focus(); }
  // 기능 : 오류 버튼이 사라지기 전에 지속되는 사진 진입점으로 초점을 옮기고 같은 파일을 재시도한다.
  function retry() { if (disabled || !alive.current || !isCurrent() || renderedGeneration !== generation.current || !last.current) return; restoreFocus(); void read(last.current); }
  // 기능 : 제거는 사진 초안만 비우고 다른 입력·저장 파일은 Save 전까지 보존한다.
  function remove() { if (disabled || !alive.current || !isCurrent() || renderedGeneration !== generation.current) return; generation.current++; onBusy(false); last.current = null; setReading(false); setError(""); onChange(null); restoreFocus(); }
  return <div className="personal-photo"><div className="personal-photo-tile">
    <input hidden ref={input} type="file" aria-label={t({ key: "personal.photoChoose" })} accept="image/png,image/jpeg,image/webp" disabled={disabled} onChange={event => { const selected = event.currentTarget.files?.[0]; event.currentTarget.value = ""; if (selected) void read(selected); }}/>
    <button ref={trigger} type="button" aria-label={t({ key: "personal.photoUpdate" })} className="personal-photo-update" disabled={disabled} onClick={() => { if (!disabled && alive.current && isCurrent()) input.current?.click(); }}>{url ? <img src={url} alt={t({ key: "personal.photoPreview" })}/> : <span className="personal-initials">{initials}</span>}<span className="personal-photo-overlay">{t({ key: "personal.photoUpdate" })}</span>{reading && <span className="personal-photo-reading" role="status" aria-label={t({ key: "personal.photoReading" })}/>}</button>
    <button type="button" className="personal-photo-remove" aria-label={t({ key: "personal.photoRemove" })} disabled={disabled} onClick={remove}>×</button></div>
    {error && <div role="alert" className="company-error"><p>{personalErrorCopy(error, { key: "personal.errPhoto" }, t)}</p><button type="button" disabled={disabled} onClick={retry}>{t({ key: "company.retryImage" })}</button><button type="button" disabled={disabled} onClick={() => { if (disabled || !alive.current || !isCurrent() || renderedGeneration !== generation.current) return; onBusy(false); generation.current++; setReading(false); setError(""); last.current = null; restoreFocus(); }}>{t({ key: "personal.photoKeep" })}</button></div>}
  </div>;
}
