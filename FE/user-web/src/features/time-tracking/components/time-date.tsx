import { useLocale } from "@/lib/i18n/use-locale";
import { formatInstant } from "@/lib/i18n/formatters";
import { useId } from "react";
// 기능 : 시간대 없는 업무일의 지역화 표시와 키보드 가능한 날짜 입력에 연결한다.
export function TimeDate({ value, onChange, label, name, disabled = false, hideLabel = false, errorId }: { value: string; onChange: (value: string) => void; label?: string; name?: string; disabled?: boolean; hideLabel?: boolean; errorId?: string }) {
  const id = useId();
  const { t, locale } = useLocale(); const date = new Date(value + "T00:00:00Z"); const accessibleLabel = label ?? t({ key: "taskDetail.date" }); const text = value && Number.isFinite(date.getTime()) ? formatInstant(locale, date, "UTC", { month: "short", day: "numeric", year: "numeric" }) : t({ key: "taskDetail.chooseDate" });
  return <label htmlFor={id} className="time-date-label"><span className={hideLabel ? "sr-only" : undefined}>{accessibleLabel}</span><span className="time-date-control"><span aria-hidden="true">{text}</span><input id={id} name={name} aria-label={accessibleLabel} aria-invalid={!!errorId || undefined} aria-describedby={errorId} type="date" min="1900-01-01" max="9999-12-31" value={value} disabled={disabled} onChange={event => onChange(event.currentTarget.value)} onClick={event => { if (event.currentTarget.showPicker) event.currentTarget.showPicker(); }} /></span></label>;
}
