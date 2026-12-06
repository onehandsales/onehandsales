import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Dialog } from "@/components/ui/dialog";
import { useObjectUrl } from "@/lib/use-object-url";
import type { EventBranding as Branding } from "../model/scheduling-types";
import { brandingIssue, eventColors, eventThemes } from "../model/event-settings";
import { useSchedulingComposition } from "../hooks/use-scheduling-composition";
import { useEventImage } from "../hooks/use-event-image";
// 기능 : 관찰되지 않은 사용자 지정 상세는 두 색의 로컬 목 입력으로 명시하고 취소를 격리한다.
function CustomColors({ value, onSave, onClose, current }: { value: Branding; onSave: (colors: Branding["custom"]) => void; onClose: () => void; current: () => boolean }) {
  const [colors, setColors] = useState(value.custom); const latest = useRef(colors); const [error, setError] = useState(""); const closed = useRef(false);
  // 기능 : 닫힌 색 선택기의 이전 입력·확정은 새 선택기에 적용하지 않는다.
  function active() { return !closed.current && current(); }
  const composition = useSchedulingComposition("colors", active); const inputs = useRef<HTMLDivElement>(null); const focusedError = useRef("");
  // 기능 : 새 색 검증 오류의 첫 입력으로만 초점을 옮기고 외부 초점은 보존한다.
  useEffect(function focusError() { if (focusedError.current === error) return; focusedError.current = error; if (error && active() && inputs.current?.closest("dialog")?.contains(document.activeElement)) inputs.current.querySelector<HTMLElement>("[aria-invalid=true]")?.focus(); });
  // 기능 : 현재 색 초안만 폐기하고 상위 초안과 조합 상태는 보존한다.
  function close() { if (!active()) return; closed.current = true; composition.clear(); onClose(); }
  // 기능 : 연속 입력의 마지막 두 색을 검증하고 한 번만 상위에 전달한다.
  function save() { if (!active() || composition.blocked()) return; const issue = brandingIssue({ ...value, theme: "Custom Theme", custom: latest.current }); setError(issue); if (!issue) { closed.current = true; onSave(latest.current); } }
  // 기능 : 중첩 Enter·229를 상위 Finish와 분리한다.
  function customKeyDown(event: import("react").KeyboardEvent) { if (event.key === "Enter" || event.keyCode === 229) { event.preventDefault(); event.stopPropagation(); composition.confirm(); } }
  return <Dialog title="Custom Theme" onClose={close} canRestoreFocus={current}><div ref={inputs} onKeyDown={customKeyDown} onCompositionStart={event => { event.stopPropagation(); composition.start(); }} onCompositionEnd={event => { event.stopPropagation(); composition.end(); }}><p>Local preview: six-digit hex colors. The original custom editor is not recorded.</p>{(["background", "accent"] as const).map(key => <label className="event-custom-color" key={key}>{key}<input aria-label={`Custom ${key}`} aria-invalid={!!error && !/^#[\da-f]{6}$/i.test(colors[key]) || undefined} aria-describedby={error ? "event-color-error" : undefined} value={colors[key]} maxLength={7} onChange={event => { if (!active()) return; latest.current = { ...latest.current, [key]: event.target.value }; setColors(latest.current); }} /></label>)}{error && <p role="alert" id="event-color-error">{error}</p>}<button type="button" onClick={close}>Cancel colors</button><button type="button" className="scheduling-primary" onClick={save}>Apply colors</button></div></Dialog>;
}
// 기능 : 유형별 테마·로컬 이미지·브랜딩 초안을 표시하고 회사 프로필은 수정하지 않는다.
export function EventBranding({ value, onChange, onBusy, onImage, current, signal }: { value: Branding; onChange: (value: (prior: Branding) => Branding) => void; onBusy: (busy: boolean) => void; onImage: (logo: Branding["logo"]) => void; current: () => boolean; signal: AbortSignal }) {
  const [customOpen, setCustomOpen] = useState(false); const custom = useRef(false); const fileInput = useRef<HTMLInputElement>(null); const file = useEventImage(onImage, onBusy, current, signal); const url = useObjectUrl(value.logo?.file ?? null); const colors = eventColors(value);
  const imageControl = useRef<HTMLDivElement>(null); const imageFocus = useRef(false);
  // 기능 : 제거된 이미지 제어가 소유한 초점만 현재 파일 선택 버튼으로 돌린다.
  useEffect(function restoreImageFocus() { if (!imageFocus.current) return; imageFocus.current = false; if (current() && (document.activeElement === document.body || imageControl.current?.contains(document.activeElement))) imageControl.current?.querySelector<HTMLElement>("button")?.focus(); });
  // 기능 : 현재 이미지 제거의 초점 소유권을 기록하고 이전 파일 제어는 거부한다.
  function removeImage() { if (!file.active()) return; imageFocus.current = !!imageControl.current?.contains(document.activeElement); file.remove(); }
  // 기능 : 사용자 지정 색 편집 취소는 현재 테마와 다른 브랜딩 초안을 보존한다.
  function theme(name: Branding["theme"]) { if (!current() || custom.current) return; if (name === "Custom Theme") { custom.current = true; setCustomOpen(true); } else onChange(prior => ({ ...prior, theme: name })); }
  // 기능 : 파일 선택창 취소는 기존 이미지를 보존하고 선택 파일만 로컬 디코딩한다.
  function chooseImage(event: ChangeEvent<HTMLInputElement>) { const selected = event.currentTarget.files?.[0]; event.currentTarget.value = ""; if (selected) void file.select(selected); }
  // 기능 : 두 색 확정은 해당 필드만 갱신하고 이미지·브랜딩 표시를 유지한다.
  function saveColors(colors: Branding["custom"]) { if (!current() || !custom.current) return; onChange(prior => ({ ...prior, theme: "Custom Theme", custom: colors })); custom.current = false; setCustomOpen(false); }
  // 기능 : 현재 색 선택기를 닫을 때만 열림 잠금을 해제한다.
  function closeColors() { if (!current() || !custom.current) return; custom.current = false; setCustomOpen(false); }
  return <div className="event-branding"><section className="event-theme-layout"><label><strong>Booking Page Theme</strong><select aria-label="Booking Page Theme" value={value.theme} onChange={event => theme(event.target.value as Branding["theme"])}>{Object.keys(eventThemes).map(name => <option key={name}>{name}</option>)}</select>{value.theme === "Custom Theme" && <button type="button" onClick={() => theme("Custom Theme")}>Edit colors</button>}</label><div className="event-theme-preview" aria-label={`${value.theme} theme preview`}><div><span style={{ background: colors[0] }}><i /><i /></span><b style={{ background: colors[1] }} /></div></div></section><section className="event-image-layout"><div><h4>Images &amp; Branding</h4><p>Recommended: Square image at least 160px wide</p><input ref={fileInput} hidden type="file" aria-label="Custom profile image" accept="image/png,image/jpeg,image/webp" onChange={chooseImage} /><div ref={imageControl} className="event-image-control"><button type="button" disabled={file.pending} onClick={() => { if (file.active()) fileInput.current?.click(); }}>{value.logo?.name ?? "▧ Add Custom Profile Image"}</button>{(value.logo || file.pending) && <button type="button" aria-label="Remove profile image" onClick={removeImage}>×</button>}</div>{file.pending && <p role="status">Reading local image… <button type="button" onClick={file.cancel}>Cancel image</button></p>}{file.error && <p role="alert">{file.error}<button type="button" onClick={file.retry}>Retry image</button></p>}<label className="event-checkbox"><input type="checkbox" role="switch" aria-label="Bonsai Branding" checked={value.bonsai} onChange={event => onChange(prior => ({ ...prior, bonsai: event.target.checked }))} />Bonsai Branding</label></div>{url && <img className="event-profile-image" src={url} alt="Event profile" />}</section><small>Images remain in local memory; no upload or company profile change is performed.</small>{customOpen && <CustomColors value={value} onSave={saveColors} onClose={closeColors} current={current} />}</div>;
}
