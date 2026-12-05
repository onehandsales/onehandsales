import { useContext, useLayoutEffect, useId, useRef, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { DashboardEntryContext } from "../model/dashboard-entry-context";
import { useDashboardEntry } from "../hooks/use-dashboard-entry";
import { useDashboardPeriod } from "../hooks/use-dashboard-period";
import { dashboardRangeValid, type DashboardRange } from "../model/dashboard-period";
export type { DashboardRange } from "../model/dashboard-period";
// 기능 : 기간 확정만 URL에 반영하며 현재 방문이 소유한 초점만 새 입력으로 복원한다.
export function DashboardPeriod({ name, defaults, children }: { name: string; defaults: DashboardRange; children: (range: DashboardRange) => React.ReactNode }) {
  const source = useContext(DashboardEntryContext)!; const location = useLocation(), navigate = useNavigate(), entry = useDashboardEntry(), params = new URLSearchParams(location.search);
  const host = useRef<HTMLDivElement>(null), pending = useRef<{ key: string; targetKey: string; search: string; hash: string; owner: Element | null; context: string; revision: number } | null>(null);
  // 기능 : 명시적 확정 뒤 같은 문맥·목적지에서만 유실된 초점을 복구한다.
  useLayoutEffect(function restoreFocus() { const value = pending.current; pending.current = null; if (!value || value.key === location.key || value.targetKey !== location.key || !entry.isCurrent() || value.context !== entry.lifetime.context || value.revision !== entry.lifetime.revision || value.search !== location.search || value.hash !== location.hash) return; const active = document.activeElement; if (active === value.owner || active === document.body) host.current?.querySelector<HTMLElement>("[data-dashboard-period]")?.focus(); }, [location.key, location.search, location.hash, entry]);
  const range = { from: params.get(`${name}From`) ?? defaults.from, to: params.get(`${name}To`) ?? defaults.to };
  // 기능 : 현재 방문에서 다른 query·hash·state를 보존하고 첫 확정만 이력에 반영한다.
  function apply(value: DashboardRange, replace = false) { if (!entry.isCurrent()) return; params.set(`${name}From`, value.from); params.set(`${name}To`, value.to); const search = "?" + params.toString(), active = document.activeElement; pending.current = active === document.body || active?.id === "main-content" || host.current?.contains(active) ? { key: location.key, targetKey: "", search, hash: location.hash, owner: active, context: entry.lifetime.context, revision: entry.lifetime.revision } : null; void navigate({ pathname: location.pathname, search, hash: location.hash }, { state: location.state, replace }); if (pending.current) pending.current.targetKey = source.getKey(); }
  // 기능 : 잘못된 실제 URL을 현재 기본 기간으로 복구한다.
  function reset() { apply(defaults, true); }
  return <div ref={host}>{!dashboardRangeValid(range) ? <p role="alert">Invalid {name} period (up to 366 days).<button onClick={reset}>Reset {name} period</button></p> : <><PeriodInput key={`${entry.key}:${name}`} name={name} range={range} apply={apply} />{children(range)}</>}</div>;
}
// 기능 : 기간 초안의 첫 오류·설명·IME와 명시적 취소를 연결한다.
function PeriodInput({ name, range, apply }: { name: string; range: DashboardRange; apply: (value: DashboardRange) => void }) {
  const form = useDashboardPeriod(range, apply), errorId = useId(), element = useRef<HTMLFormElement>(null);
  // 기능 : 오류가 현재 제출에서 발생한 경우에만 해당 입력으로 초점을 안내한다.
  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); const invalid = form.submit(); if (invalid) element.current?.querySelector<HTMLElement>(`[name="${invalid}"]`)?.focus(); }
  return <form ref={element} className="dashboard-period" aria-label={`${name} period`} onCompositionStart={form.compositionStart} onCompositionEnd={form.compositionEnd} onKeyDown={form.keyDown} onSubmit={submit}>
    {(["from", "to"] as const).map(field => <label key={field}>{field === "from" ? "From" : "To"}<input name={field} type="date" min="1900-01-01" max="2100-12-31" aria-label={`${name} ${field}`} value={form.draft[field]} aria-invalid={form.error === field || undefined} aria-describedby={form.error === field ? errorId : undefined} onChange={event => form.update(field, event.target.value)} /></label>)}<button data-dashboard-period={name}>Apply {name} period</button><button type="button" onClick={form.cancel}>Cancel</button>{form.error && <p id={errorId} role="alert">Choose valid dates in order, up to 366 days.</p>}
  </form>;
}
