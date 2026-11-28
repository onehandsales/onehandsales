import { useRef, useState, type ChangeEvent, type CompositionEvent } from "react";
import { Dialog } from "@/components/ui/dialog";
import { useObjectUrl } from "@/lib/use-object-url";
import type { EventBranding as Branding } from "../model/scheduling-types";
import { brandingIssue, eventColors, eventThemes } from "../model/event-settings";
import { useEventImage } from "../hooks/use-event-image";
// 기능 : 관찰되지 않은 사용자 지정 상세는 두 색의 로컬 목 입력으로 명시하고 취소를 격리한다.
function CustomColors({ value, onSave, onClose }: { value: Branding; onSave: (colors: Branding["custom"]) => void; onClose: () => void }) { const [colors, setColors] = useState(value.custom); const [error, setError] = useState(""); const composing = useRef(false);
  // 기능 : 유효한 두 색만 상위 초안에 전달하며 IME 중 확정을 막는다.
  function save() { if (composing.current) return; const issue = brandingIssue({ ...value, theme: "Custom Theme", custom: colors }); setError(issue); if (!issue) onSave(colors); }
  // 기능 : 중첩 색 입력의 Enter가 상위 Finish를 실행하지 않게 한다.
  function customKeyDown(event: import("react").KeyboardEvent) { if (event.key === "Enter") { event.preventDefault(); event.stopPropagation(); } }
  // 기능 : 색 입력의 조합 시작을 중첩 창에 한정해 취소 후 상위 저장 잠금이 남지 않게 한다.
  function compositionStart(event: CompositionEvent) { event.stopPropagation(); composing.current = true; }
  // 기능 : 색 입력 조합 종료도 상위 유형 폼의 입력 상태와 분리한다.
  function compositionEnd(event: CompositionEvent) { event.stopPropagation(); composing.current = false; }
  return <Dialog title="Custom Theme" onClose={onClose}><div onKeyDown={customKeyDown} onCompositionStart={compositionStart} onCompositionEnd={compositionEnd}><p>Local preview: six-digit hex colors. The original custom editor is not recorded.</p>{(["background", "accent"] as const).map(key => <label className="event-custom-color" key={key}>{key}<input aria-label={`Custom ${key}`} value={colors[key]} maxLength={7} onChange={event => setColors({ ...colors, [key]: event.target.value })} /></label>)}{error && <p role="alert">{error}</p>}<button type="button" onClick={onClose}>Cancel colors</button><button type="button" className="scheduling-primary" onClick={save}>Apply colors</button></div></Dialog>;
}
// 기능 : 유형별 테마·로컬 이미지·브랜딩 초안을 표시하고 회사 프로필은 수정하지 않는다.
export function EventBranding({ value, onChange, onBusy }: { value: Branding; onChange: (value: Branding) => void; onBusy: (busy: boolean) => void }) {
  const [customOpen, setCustomOpen] = useState(false); const fileInput = useRef<HTMLInputElement>(null); const file = useEventImage(logo => onChange({ ...value, logo }), onBusy); const url = useObjectUrl(value.logo?.file ?? null); const colors = eventColors(value);
  // 기능 : 사용자 지정 색 편집 취소는 현재 테마와 다른 브랜딩 초안을 보존한다.
  function theme(name: Branding["theme"]) { if (name === "Custom Theme") setCustomOpen(true); else onChange({ ...value, theme: name }); }
  // 기능 : 파일 선택창 취소는 기존 이미지를 보존하고 선택 파일만 로컬 디코딩한다.
  function chooseImage(event: ChangeEvent<HTMLInputElement>) { const selected = event.currentTarget.files?.[0]; event.currentTarget.value = ""; if (selected) void file.select(selected); }
  // 기능 : 두 색 확정은 해당 필드만 갱신하고 이미지·브랜딩 표시를 유지한다.
  function saveColors(custom: Branding["custom"]) { onChange({ ...value, theme: "Custom Theme", custom }); setCustomOpen(false); }
  return <div className="event-branding"><section className="event-theme-layout"><label><strong>Booking Page Theme</strong><select aria-label="Booking Page Theme" value={value.theme} onChange={event => theme(event.target.value as Branding["theme"])}>{Object.keys(eventThemes).map(name => <option key={name}>{name}</option>)}</select>{value.theme === "Custom Theme" && <button type="button" onClick={() => setCustomOpen(true)}>Edit colors</button>}</label><div className="event-theme-preview" aria-label={`${value.theme} theme preview`}><div><span style={{ background: colors[0] }}><i /><i /></span><b style={{ background: colors[1] }} /></div></div></section><section className="event-image-layout"><div><h4>Images &amp; Branding</h4><p>Recommended: Square image at least 160px wide</p><input ref={fileInput} hidden type="file" aria-label="Custom profile image" accept="image/png,image/jpeg,image/webp" onChange={chooseImage} /><div className="event-image-control"><button type="button" disabled={file.pending} onClick={() => fileInput.current?.click()}>{value.logo?.name ?? "▧ Add Custom Profile Image"}</button>{(value.logo || file.pending) && <button type="button" aria-label="Remove profile image" onClick={file.remove}>×</button>}</div>{file.pending && <p role="status">Reading local image… <button type="button" onClick={file.cancel}>Cancel image</button></p>}{file.error && <p role="alert">{file.error}<button type="button" onClick={file.retry}>Retry image</button></p>}<label className="event-checkbox"><input type="checkbox" role="switch" aria-label="Bonsai Branding" checked={value.bonsai} onChange={event => onChange({ ...value, bonsai: event.target.checked })} />Bonsai Branding</label></div>{url && <img className="event-profile-image" src={url} alt="Event profile" />}</section><small>Images remain in local memory; no upload or company profile change is performed.</small>{customOpen && <CustomColors value={value} onSave={saveColors} onClose={() => setCustomOpen(false)} />}</div>;
}
