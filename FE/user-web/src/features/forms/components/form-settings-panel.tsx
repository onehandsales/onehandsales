import { useLocale } from "@/lib/i18n/use-locale";
import { useEffect,useRef,useState } from "react";
import { formFileError } from "../model/form-editing";
import { formColorFields,validFormColor } from "../model/form-settings";
import type { FormAlignment,FormSettings } from "../model/form-types";
type ColorKey = typeof formColorFields[number]["key"];
// 기능 : 색 선택기의 임시값·열림 token과 소유 초점을 설정 저장 수명에서 분리한다.
function FormColorInput({id,label,value,onApply,isCurrent,onIssue}: {id:string;label:string;value:string;onApply(value:string):void;isCurrent():boolean;onIssue(key:string,issue:string):void}) {
  const { t } = useLocale();
  const [open,setOpen]=useState<object|null>(null);const active=useRef<object|null>(null);const [draft,setDraft]=useState(value);const latest=useRef(value);const trigger=useRef<HTMLButtonElement>(null);const input=useRef<HTMLInputElement>(null);const owner=useRef<Element|null>(null);const alive=useRef(true);
  // 기능 : 취소·패널 이탈 뒤 색 오류와 예약 초점을 폐기한다.
  useEffect(function bindColor(){alive.current=true;return function dispose(){alive.current=false;active.current=null;onIssue(id,"");};},[id,onIssue]);
  // 기능 : 사용자가 외부로 이동하지 않은 현재 열림만 입력 초점을 받는다.
  useEffect(function focusColor(){if(open && active.current===open && isCurrent() && (document.activeElement===owner.current || document.activeElement===document.body))input.current?.focus();},[open,isCurrent]);
  // 기능 : 이전 Apply·Cancel은 새로 열린 색 선택기에 적용하지 않는다.
  function current(){return alive.current && isCurrent() && !!open && active.current===open;}
  // 기능 : 현재 색만 닫고 그 안에 남아 있는 초점만 트리거로 돌린다.
  function close(){if(!current())return;const owned=trigger.current?.parentElement?.contains(document.activeElement);active.current=null;setOpen(null);onIssue(id,"");if(owned)trigger.current?.focus();}
  // 기능 : 새 열림은 저장 초안의 현재 색을 읽고 렌더 전 중복 열기를 막는다.
  function toggle(){if(!alive.current||!isCurrent())return;if(active.current){close();return;}const token={};active.current=token;owner.current=document.activeElement;latest.current=value;setDraft(value);setOpen(token);}
  // 기능 : 연속 입력은 마지막 색 문자열을 유지하고 미적용 오류를 저장 경계에 알린다.
  function change(next:string){if(!current())return;latest.current=next;setDraft(next);onIssue(id,validFormColor(next)?"":"Enter valid HEX colors (#RGB, #RRGGBB or #RRGGBBAA).");}
  return <div className="form-color-input"><span>{label}</span><button id={id} ref={trigger} type="button" aria-label={t({ key: "formEditor.colorChoose", values: { label } })} aria-expanded={!!open} style={{background:validFormColor(value)?value:"transparent"}} onClick={toggle}/><div hidden={!open} className="form-color-popover" onKeyDown={event=>{if(event.key==="Escape"&&!event.nativeEvent.isComposing&&event.keyCode!==229){event.stopPropagation();close();}}}><label>{t({ key: "formEditor.hexField", values: { label } })}<input ref={input} aria-label={t({ key: "formEditor.hexField", values: { label } })} aria-invalid={!validFormColor(draft)} aria-describedby={`${id}-error`} value={draft} onChange={event=>change(event.target.value)}/></label><small id={`${id}-error`} role={!validFormColor(draft)?"alert":undefined}>{!validFormColor(draft)&&t({ key: "formEditor.hexError" })}</small><button type="button" onClick={()=>{if(current()){onApply(latest.current);close();}}}>{t({ key: "formEditor.applyColor" })}</button><button type="button" onClick={close}>{t({ key: "formEditor.cancelColor" })}</button></div></div>;
}
// 기능 : 관찰된 설정 입력을 부모 초안에 전달하고 파일과 색의 잘못된 입력을 구분한다.
export function FormSettingsPanel({ value, onChange, isCurrent, onColorIssue }: { value: FormSettings; onChange(patch: Partial<FormSettings> | ((value:FormSettings)=>FormSettings)): void; isCurrent():boolean; onColorIssue(key:string,issue:string):void }) {
  const { t } = useLocale();
  const alive=useRef(true);
  // 기능 : StrictMode 재설정과 패널 해제를 구분해 이전 파일 제어를 차단한다.
  useEffect(function bindPanel(){alive.current=true;return function dispose(){alive.current=false;};},[]);
  // 기능 : 폐기된 패널과 이전 이미지 제어는 새 설정을 변경하지 않는다.
  function current(){return alive.current && isCurrent();}
  const [fileError, setFileError] = useState("");
  // 기능 : 선택 취소는 기존 이미지를 유지하고 유효한 로컬 이미지만 초안에 연결한다.
  function chooseFile(key: "background" | "logo", file?: File) { if (!current() || !file) return; const next = { [key]: { id: `form-image-${crypto.randomUUID()}`, name: file.name, file }, ...(key === "background" ? { coverPreset: false } : {}) }; const issue = !["image/png", "image/jpeg", "image/webp"].includes(file.type) ? "Choose a PNG, JPEG or WebP image." : formFileError(file); setFileError(issue); if (!issue) onChange(next); }
  // 기능 : 각 정렬 선택은 해당 속성만 변경한다.
  function alignment(key: "logoAlignment" | "titleAlignment" | "submitAlignment", label: string) { return <label className="form-setting-row">{label}<select value={value[key]} onChange={event => current() && onChange({ [key]: event.target.value as FormAlignment })}>{([["left", "formEditor.alignLeft"], ["center", "formEditor.alignCenter"], ["right", "formEditor.alignRight"]] as const).map(([align, key]) => <option key={align} value={align}>{t({ key })}</option>)}</select></label>; }
  return <div className="form-settings-fields">
    <label>{t({ key: "formEditor.background" })}<input type="file" accept=".png,.jpg,.jpeg,.webp" onChange={event => { chooseFile("background", event.target.files?.[0]); event.target.value = ""; }} /></label>{(value.background || value.coverPreset) && <div className="form-image-file"><span>{value.background?.name ?? t({ key: "formEditor.cover" })}</span><button type="button" aria-label={t({ key: "formEditor.removeBackground" })} onClick={() => { if(current()) onChange(next => next.background?.id === value.background?.id && next.coverPreset === value.coverPreset ? {...next,background:null,coverPreset:false}:next); }}>×</button></div>}
    <label className="form-setting-row">{t({ key: "formEditor.displayLogo" })}<input type="checkbox" role="switch" checked={value.displayLogo} onChange={event => current() && onChange({ displayLogo: event.target.checked })} /></label>
    <label>{t({ key: "formEditor.logo" })}<input type="file" accept=".png,.jpg,.jpeg,.webp" onChange={event => { chooseFile("logo", event.target.files?.[0]); event.target.value = ""; }} /></label>{value.logo && <div className="form-image-file"><span>{value.logo.name}</span><button type="button" aria-label={t({ key: "formEditor.removeLogo" })} onClick={() => { if(current()) onChange(next => next.logo?.id === value.logo?.id ? {...next,logo:null}:next); }}>×</button></div>}
    {alignment("logoAlignment", t({ key: "formEditor.logoAlign" }))}{alignment("titleAlignment", t({ key: "formEditor.titleAlign" }))}<label>{t({ key: "formEditor.font" })}<select value={value.font} disabled><option>Arial</option></select></label>
    {formColorFields.map(field => <FormColorInput key={field.key} id={`form-color-${field.key}`} isCurrent={current} onIssue={onColorIssue} label={t({ key: `formEditor.${field.key}` })} value={value[field.key]} onApply={color => current() && onChange({ [field.key as ColorKey]: color })} />)}
    {alignment("submitAlignment", t({ key: "formEditor.submitAlign" }))}<label className="form-setting-row">{t({ key: "formEditor.captcha" })}<input type="checkbox" role="switch" checked={value.captcha} onChange={event => current() && onChange({ captcha: event.target.checked })} /></label>{fileError && <p role="alert">{fileError}</p>}
  </div>;
}
