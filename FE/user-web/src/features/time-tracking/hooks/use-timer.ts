import { useEffect, useMemo, useRef, useState } from "react";
import { usePreviewEnvironment } from "@/features/preview";
import { useTimeStore } from "../data/time-context";
import type { TimeFields } from "../model/time-types";
import { timerSeconds } from "../model/time-types";
import { useTimeEntry } from "./use-time-entry";
// 기능 : 화면 갱신 주기와 시간 원본을 분리하고 화면 이탈 시 미완료 저장만 취소한다.
export function useTimer(boundary?: { isCurrent: () => boolean; signal: () => AbortSignal }) {
  const { store, state } = useTimeStore(); const { state: preview } = usePreviewEnvironment(); const entry = useTimeEntry();
  if (!preview.session || !preview.workspaceId) throw new Error("Time workspace required");
  const scope = { actorId: preview.session.id, workspaceId: preview.workspaceId, revision: preview.revision };
  const [, tick] = useState(0); const [failure, setFailure] = useState<Error | null>(null); const pending = useRef<AbortController | null>(null);
  const edits = useMemo(() => ({ key: entry.key, id: state.timer?.id, revision: state.timer?.revision }), [state.timer, entry.key]);
  const renderedEdits = useRef(edits); renderedEdits.current = edits;
  // 기능 : 같은 렌더의 연속 입력만 최신 필드에 병합하고 이전 렌더·외부 조작·저장 중 입력은 거부한다.
  function change(patch: Partial<TimeFields>) {
    const current = store.getSnapshot();
    if (renderedEdits.current !== edits || edits.key !== entry.key || !entry.isCurrent() || boundary && !boundary.isCurrent() || current.pending || !current.timer || current.timer.id !== edits.id || current.timer.revision !== edits.revision) return false;
    try { store.update(scope, { ...current.timer.fields, ...patch }); edits.revision = store.getSnapshot().timer?.revision; setFailure(null); return true; }
    catch (reason) { setFailure(reason instanceof Error ? reason : new Error("Unable to update timer.")); return false; }
  }
  // 기능 : interval은 표시만 갱신하며 실행 구간은 저장소의 시계에서 읽는다.
  useEffect(function refreshClock() { if (!state.timer || state.timer.startedAt === null) return; const id = setInterval(() => tick(value => value + 1), 250); return () => clearInterval(id); }, [state.timer]);
  // 기능 : 닫힌 화면의 저장 요청은 취소하되 진행 타이머를 정지시키지 않는다.
  useEffect(function cancelOnLeave() { setFailure(null); return () => { pending.current?.abort(); pending.current = null; }; }, [entry.key]);
  // 기능 : 같은 실행·차수의 현재 제어만 허용해 이전 시작·정지·폐기가 새 실행에 적용되지 않게 한다.
  function isCurrentTimer() { const current = store.getSnapshot().timer; return entry.isCurrent() && (!boundary || boundary.isCurrent()) && current?.id === state.timer?.id && current?.revision === state.timer?.revision; }
  // 기능 : 유효한 실행 제어의 동기 오류만 현재 화면에 표시한다.
  function act(action: () => void, allowPending = false) { if (!isCurrentTimer() || !allowPending && store.getSnapshot().pending) return false; try { action(); setFailure(null); return true; } catch (reason) { setFailure(reason instanceof Error ? reason : new Error("Unable to update timer.")); return false; } }
  // 기능 : 연속 제출은 한 요청으로 제한하고 실패 시 같은 타이머로 재시도한다.
  async function done() { if (!isCurrentTimer() || !state.timer || pending.current || store.getSnapshot().pending) return; const controller = new AbortController(); const signal = AbortSignal.any([controller.signal, entry.signal(), ...(boundary ? [boundary.signal()] : [])]); pending.current = controller; setFailure(null); try { await store.done(scope, state.timer.id, signal); } catch (reason) { if (!signal.aborted && entry.isCurrent()) setFailure(reason instanceof Error ? reason : new Error("Unable to save time.")); } finally { if (pending.current === controller) pending.current = null; } }
  return { store, state, scope, error: failure?.message ?? "", failure, act, change, done, entry, isCurrentTimer, seconds: timerSeconds(state.timer, store.now()) };
}
