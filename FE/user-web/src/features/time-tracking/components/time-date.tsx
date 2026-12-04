import { useId } from "react";
// 기능 : 시간대 없는 업무일을 원본의 영문 날짜 표시와 키보드 가능한 날짜 입력에 연결한다.
export function TimeDate({ value, onChange, label = "Date", disabled = false, hideLabel = false, errorId }: { value: string; onChange: (value: string) => void; label?: string; disabled?: boolean; hideLabel?: boolean; errorId?: string }) {
  const id = useId(); const date = new Date(value + "T00:00:00Z"); const text = value && Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(date) : "Choose date";
  return <label htmlFor={id} className="time-date-label"><span className={hideLabel ? "sr-only" : undefined}>{label}</span><span className="time-date-control"><span aria-hidden="true">{text}</span><input id={id} aria-label={label} aria-invalid={!!errorId || undefined} aria-describedby={errorId} type="date" min="1900-01-01" max="9999-12-31" value={value} disabled={disabled} onChange={event => onChange(event.currentTarget.value)} onClick={event => { if (event.currentTarget.showPicker) event.currentTarget.showPicker(); }} /></span></label>;
}
