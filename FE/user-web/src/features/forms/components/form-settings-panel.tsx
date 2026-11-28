import { useEffect, useRef, useState } from "react";
import type { FormAlignment, FormSettings } from "../model/form-types";
import { formColorFields, validFormColor } from "../model/form-settings";
import { formFileError } from "../model/form-editing";
type ColorKey = typeof formColorFields[number]["key"];
// 기능 : 색 입력의 취소 범위는 현재 색에 한정하고 다른 설정 초안을 보존한다.
function FormColorInput({ label, value, onApply }: { label: string; value: string; onApply(value: string): void }) {
  const [open, setOpen] = useState(false); const [draft, setDraft] = useState(value); const trigger = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  // 기능 : 색 선택기를 열 때 키보드 입력 위치를 색 값으로 이동한다.
  useEffect(function focusColor() { if (open) input.current?.focus(); }, [open]);
  // 기능 : 색 선택기를 닫으며 원래 제어로 초점을 돌린다.
  function close() { setOpen(false); trigger.current?.focus(); }
  return <div className="form-color-input"><span>{label}</span><button ref={trigger} type="button" aria-label={`Choose ${label}`} aria-expanded={open} style={{ background: validFormColor(value) ? value : "transparent" }} onClick={() => { setDraft(value); setOpen(!open); }} /><div hidden={!open} className="form-color-popover" onKeyDown={event => { if (event.key === "Escape") { event.stopPropagation(); close(); } }}><label>{label} HEX<input ref={input} aria-label={`${label} HEX`} value={draft} onChange={event => setDraft(event.target.value)} /></label>{!validFormColor(draft) && <small role="alert">Enter a valid HEX color.</small>}<button type="button" onClick={() => { onApply(draft); close(); }}>Apply color</button><button type="button" onClick={close}>Cancel color</button></div></div>;
}
// 기능 : 관찰된 설정 입력을 부모 초안에 전달하고 파일과 색의 잘못된 입력을 구분한다.
export function FormSettingsPanel({ value, onChange }: { value: FormSettings; onChange(value: FormSettings): void }) {
  const [fileError, setFileError] = useState("");
  // 기능 : 선택 취소는 기존 이미지를 유지하고 유효한 로컬 이미지만 초안에 연결한다.
  function chooseFile(key: "background" | "logo", file?: File) { if (!file) return; const next = { ...value, [key]: { id: `form-image-${crypto.randomUUID()}`, name: file.name, file }, ...(key === "background" ? { coverPreset: false } : {}) }; const issue = !["image/png", "image/jpeg", "image/webp"].includes(file.type) ? "Choose a PNG, JPEG or WebP image." : formFileError(file); setFileError(issue); if (!issue) onChange(next); }
  // 기능 : 각 정렬 선택은 해당 속성만 변경한다.
  function alignment(key: "logoAlignment" | "titleAlignment" | "submitAlignment", label: string) { return <label className="form-setting-row">{label}<select value={value[key]} onChange={event => onChange({ ...value, [key]: event.target.value as FormAlignment })}>{["left", "center", "right"].map(align => <option key={align} value={align}>{align[0]!.toUpperCase() + align.slice(1)}</option>)}</select></label>; }
  return <div className="form-settings-fields">
    <label>Background Image<input type="file" accept=".png,.jpg,.jpeg,.webp" onChange={event => { chooseFile("background", event.target.files?.[0]); event.target.value = ""; }} /></label>{(value.background || value.coverPreset) && <div className="form-image-file"><span>{value.background?.name ?? "Sample cover (approximation)"}</span><button type="button" aria-label="Remove background image" onClick={() => onChange({ ...value, background: null, coverPreset: false })}>×</button></div>}
    <label className="form-setting-row">Display Logo<input type="checkbox" role="switch" checked={value.displayLogo} onChange={event => onChange({ ...value, displayLogo: event.target.checked })} /></label>
    <label>Logo image<input type="file" accept=".png,.jpg,.jpeg,.webp" onChange={event => { chooseFile("logo", event.target.files?.[0]); event.target.value = ""; }} /></label>{value.logo && <div className="form-image-file"><span>{value.logo.name}</span><button type="button" aria-label="Remove logo image" onClick={() => onChange({ ...value, logo: null })}>×</button></div>}
    {alignment("logoAlignment", "Logo Alignment")}{alignment("titleAlignment", "Form Title Alignment")}<label>Font<select value={value.font} disabled><option>Arial</option></select></label>
    {formColorFields.map(field => <FormColorInput key={field.key} label={field.label} value={value[field.key]} onApply={color => onChange({ ...value, [field.key as ColorKey]: color })} />)}
    {alignment("submitAlignment", "Submit Alignment")}<label className="form-setting-row">CAPTCHA<input type="checkbox" role="switch" checked={value.captcha} onChange={event => onChange({ ...value, captcha: event.target.checked })} /></label><small>Local mock check only; no external CAPTCHA service. Images stay in memory (up to 2 MB).</small>{fileError && <p role="alert">{fileError}</p>}
  </div>;
}
