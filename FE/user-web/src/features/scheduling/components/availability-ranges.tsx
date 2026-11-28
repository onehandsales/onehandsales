import type { AvailabilityDay, AvailabilityInterval } from "../model/scheduling-types";
import { weekdayNames } from "../model/event-draft";
type Props = { day: AvailabilityDay; onChange: (day: AvailabilityDay) => void };
// 기능 : 격자와 같은 주간 원본을 키보드로 세밀하게 편집하고 비활성 요일의 초안을 보존한다.
export function AvailabilityRanges({ day, onChange }: Props) {
  // 기능 : 하나의 시간 입력만 바꾸며 구간 ID와 나머지 요일 값을 유지한다.
  function change(kind: "ranges" | "excluded", id: string, field: "start" | "end", value: string) { onChange({ ...day, [kind]: day[kind].map(range => range.id === id ? { ...range, [field]: value } : range) }); }
  // 기능 : 추가 구간은 독립 ID와 빈 입력으로 만들어 자동 저장과 구분한다.
  function add(kind: "ranges" | "excluded") { const range: AvailabilityInterval = { id: crypto.randomUUID(), start: "", end: "" }; onChange({ ...day, [kind]: [...day[kind], range] }); }
  // 기능 : 선택한 시간 구간만 초안에서 제거한다.
  function remove(kind: "ranges" | "excluded", id: string) { onChange({ ...day, [kind]: day[kind].filter(range => range.id !== id) }); }
  return <fieldset className="availability-day"><legend>{weekdayNames[day.day]}</legend><label className="event-checkbox"><input type="checkbox" checked={day.enabled} onChange={event => onChange({ ...day, enabled: event.target.checked })} />Available</label>{(["ranges", "excluded"] as const).map(kind => <div key={kind}><h4>{kind === "ranges" ? "Available ranges" : "Excluded ranges"}</h4>{day[kind].map(range => <div key={range.id} className="availability-range"><label>Start<input aria-label={`${weekdayNames[day.day]} ${kind} start`} placeholder="09:00" value={range.start} disabled={!day.enabled} onChange={event => change(kind, range.id, "start", event.target.value)} /></label><label>End<input aria-label={`${weekdayNames[day.day]} ${kind} end`} placeholder="17:00" value={range.end} disabled={!day.enabled} onChange={event => change(kind, range.id, "end", event.target.value)} /></label><button type="button" disabled={!day.enabled} aria-label={`Remove ${weekdayNames[day.day]} ${kind}`} onClick={() => remove(kind, range.id)}>×</button></div>)}<button type="button" disabled={!day.enabled} onClick={() => add(kind)}>Add {kind === "ranges" ? "range" : "exclusion"}</button></div>)}</fieldset>;
}
