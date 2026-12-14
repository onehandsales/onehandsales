import { useLocale } from "@/lib/i18n/use-locale";
import { useRef, type InputHTMLAttributes } from "react";
import { projectDate } from "../model/project-view";
import { useProjectEntry } from "../hooks/use-project-entry";
// 기능 : 관찰된 날짜 표시와 지우기를 제공하고 미수록 달력 내부는 브라우저 기본 입력으로 처리한다.
export function ProjectDateField({ label, value, disabled, onChange, inputProps }: { inputProps?: Pick<InputHTMLAttributes<HTMLInputElement>, "name" | "aria-invalid" | "aria-describedby">; label: string; value: string; disabled: boolean; onChange: (value: string) => boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const { t, locale } = useLocale(); const entry = useProjectEntry();
  // 기능 : 날짜 지우기로 제거되는 버튼의 초점만 같은 날짜 입력으로 옮긴다.
  function clear(button: HTMLButtonElement) { if (disabled || !entry.isCurrent()) return; const ownsFocus = document.activeElement === button; if (!onChange("")) return; if (ownsFocus && document.activeElement === button) input.current?.focus(); }
  return <label className="project-date-label">{label}<span className="project-date-input"><span className={value ? "" : "project-date-placeholder"}>{value ? projectDate(value, locale) : t({ key: "projectDetail.selectDate" })}</span><input ref={input} {...inputProps} type="date" aria-label={label} value={value} disabled={disabled} min="1900-01-01" max="9999-12-31" onChange={event => onChange(event.currentTarget.value)} onClick={event => { if (entry.isCurrent() && !disabled && typeof event.currentTarget.showPicker === "function") event.currentTarget.showPicker(); }} />{value && <button type="button" aria-label={t({ key: "projectDetail.clearDate", values: { label: locale === "en" ? label.toLowerCase() : label } })} disabled={disabled} onClick={event => { event.preventDefault(); clear(event.currentTarget); }}>×</button>}</span></label>;
}
