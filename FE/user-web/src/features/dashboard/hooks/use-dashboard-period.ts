import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { dashboardRangeValid, type DashboardRange } from "../model/dashboard-period";
import { useDashboardEntry } from "./use-dashboard-entry";
// 기능 : 기간의 연속 입력·첫 제출·조합 종료와 취소를 현재 방문의 초안으로 제한한다.
export function useDashboardPeriod(range: DashboardRange, apply: (range: DashboardRange) => void) {
  const entry = useDashboardEntry(), [draft, setDraft] = useState(range), latest = useRef(range), [error, setError] = useState<"from" | "to" | null>(null);
  const generation = useRef(0), cycle = generation.current;
  const live = useRef(true), submitted = useRef(false), composing = useRef(false), settling = useRef(false), timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // 기능 : 닫힌 초안·이전 방문·이미 제출한 의도의 입력을 동기 거부한다.
  function current() { return live.current && cycle === generation.current && entry.isCurrent() && !submitted.current; }
  // 기능 : 렌더 전 연속 변경도 최신 필드와 합친다.
  function update(field: keyof DashboardRange, value: string) { if (!current()) return; latest.current = { ...latest.current, [field]: value }; setDraft(latest.current); setError(null); }
  // 기능 : 조합 종료 예약을 지워 연속 조합을 독립 처리한다.
  function compositionStart() { if (!current()) return; if (timer.current !== null) clearTimeout(timer.current); timer.current = null; composing.current = true; settling.current = false; }
  // 기능 : 같은 이벤트 구간의 암묵 Enter만 보류한다.
  function deferEnter() { if (!current()) return; if (timer.current !== null) clearTimeout(timer.current); settling.current = true; timer.current = setTimeout(function finishComposition() { timer.current = null; settling.current = false; }, 0); }
  // 기능 : 조합 종료와 제출을 다른 의도로 구분한다.
  function compositionEnd() { if (!current()) return; composing.current = false; deferEnter(); }
  // 기능 : 네이티브 조합·229·종료 직후 Enter의 암묵 제출을 차단한다.
  function keyDown(event: KeyboardEvent<HTMLFormElement>) { if (event.key === "Enter" && (composing.current || settling.current || event.nativeEvent.isComposing || event.keyCode === 229)) { event.preventDefault(); deferEnter(); } }
  // 기능 : 첫 유효 snapshot을 확정하고 잘못된 첫 필드를 반환한다.
  function submit() { if (!current() || composing.current || settling.current) return null; const snapshot = { ...latest.current }; if (!dashboardRangeValid(snapshot)) { const field = dashboardRangeValid({ from: snapshot.from, to: snapshot.from }) ? "to" : "from"; setError(field); return field; } submitted.current = true; setError(null); apply(snapshot); return null; }
  // 기능 : 이전 취소가 새 입력을 덮지 않도록 렌더 당시 초안을 확인한다.
  function cancel() { if (!current() || latest.current !== draft) return; generation.current++; if (timer.current !== null) clearTimeout(timer.current); timer.current = null; composing.current = false; settling.current = false; latest.current = { ...range }; setDraft(latest.current); setError(null); }
  // 기능 : StrictMode 재설정과 이탈에서 조합 예약과 초안 제어를 정리한다.
  useEffect(function lifetime() { live.current = true; return function dispose() { live.current = false; if (timer.current !== null) clearTimeout(timer.current); timer.current = null; composing.current = false; settling.current = false; }; }, []);
  return { draft, error, update, submit, cancel, compositionStart, compositionEnd, keyDown };
}
