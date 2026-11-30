import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { dashboardDay } from "../model/dashboard-values";
export type DashboardRange = { from: string; to: string };
// 기능 : UTC 날짜 양끝과 최대 366일 범위를 검증하고 잘못된 URL을 명시적으로 거부한다.
function dashboardRangeValid(range: DashboardRange) { return [range.from, range.to].every(day => /^\d{4}-\d{2}-\d{2}$/.test(day) && day >= "1900-01-01" && day <= "2100-12-31" && Number.isFinite(Date.parse(day + "T00:00:00Z")) && dashboardDay(Date.parse(day + "T00:00:00Z")) === day) && range.from <= range.to && (Date.parse(range.to) - Date.parse(range.from)) / 86400000 < 366; }
// 기능 : 기간 확정만 URL에 반영하며 이력 복귀에서는 미확정 초안을 폐기한다.
export function DashboardPeriod({ name, defaults, children }: { name: string; defaults: DashboardRange; children: (range: DashboardRange) => React.ReactNode }) {
  const location = useLocation(); const navigate = useNavigate(); const params = new URLSearchParams(location.search);
  const focusAfterApply = useRef(false);
  // 기능 : 확정 버튼으로 시작한 기간 변경에서만 교체된 버튼에 초점을 복원한다.
  useEffect(function restoreApplyFocus() { if (!focusAfterApply.current) return; focusAfterApply.current = false; const frame = requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-dashboard-period="${name}"]`)?.focus()); return () => cancelAnimationFrame(frame); }, [location.key, name]);
  const range = { from: params.get(`${name}From`) ?? defaults.from, to: params.get(`${name}To`) ?? defaults.to };
  // 기능 : 다른 영역 조회 조건과 복귀 state를 유지하면서 실제 잘못된 query를 교체한다.
  function apply(value: DashboardRange, replace = false) { focusAfterApply.current = true; params.set(`${name}From`, value.from); params.set(`${name}To`, value.to); void navigate({ pathname: location.pathname, search: params.toString(), hash: location.hash }, { state: location.state, replace }); }
  if (!dashboardRangeValid(range)) return <p role="alert">Invalid {name} period (up to 366 days).<button onClick={() => apply(defaults, true)}>Reset {name} period</button></p>;
  return <><PeriodInput key={`${location.key}:${name}`} name={name} range={range} apply={apply} />{children(range)}</>;
}
// 기능 : 기간 입력의 IME·취소와 확정·검증 오류를 분리한다.
function PeriodInput({ name, range, apply }: { name: string; range: DashboardRange; apply: (value: DashboardRange) => void }) {
  const [draft, setDraft] = useState(range), [error, setError] = useState(""); const composing = useRef(false);
  return <form className="dashboard-period" aria-label={`${name} period`} onCompositionStart={() => { composing.current = true; }} onCompositionEnd={() => { composing.current = false; }} onKeyDown={event => { if (event.key === "Enter" && (composing.current || event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault(); }} onSubmit={event => { event.preventDefault(); if (composing.current) return; if (!dashboardRangeValid(draft)) { setError("Choose valid dates in order, up to 366 days."); return; } setError(""); apply(draft); }}>
    <label>From<input type="date" min="1900-01-01" max="2100-12-31" aria-label={`${name} from`} value={draft.from} onChange={event => { setDraft({ ...draft, from: event.target.value }); setError(""); }} /></label><label>To<input type="date" min="1900-01-01" max="2100-12-31" aria-label={`${name} to`} value={draft.to} onChange={event => { setDraft({ ...draft, to: event.target.value }); setError(""); }} /></label><button data-dashboard-period={name}>Apply {name} period</button><button type="button" onClick={() => { setDraft(range); setError(""); }}>Cancel</button>{error && <p role="alert">{error}</p>}
  </form>;
}
