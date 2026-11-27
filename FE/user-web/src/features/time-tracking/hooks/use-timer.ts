import { useEffect, useRef, useState } from "react";
import { usePreviewEnvironment } from "@/features/preview";
import { useTimeStore } from "../data/time-context";
import { timerSeconds } from "../model/time-types";
// 기능 : 화면 갱신 주기와 시간 원본을 분리하고 화면 이탈 시 미완료 저장만 취소한다.
export function useTimer() {
  const { store, state } = useTimeStore(); const { state: preview } = usePreviewEnvironment();
  if (!preview.session || !preview.workspaceId) throw new Error("Time workspace required");
  const scope = { actorId: preview.session.id, workspaceId: preview.workspaceId, revision: preview.revision };
  const [, tick] = useState(0); const [error, setError] = useState(""); const pending = useRef<AbortController | null>(null);
  // 기능 : interval은 표시만 갱신하며 실행 구간은 저장소의 시계에서 읽는다.
  useEffect(function refreshClock() { if (!state.timer || state.timer.startedAt === null) return; const id = setInterval(() => tick(value => value + 1), 250); return () => clearInterval(id); }, [state.timer]);
  // 기능 : 닫힌 화면의 저장 요청은 취소하되 진행 타이머를 정지시키지 않는다.
  useEffect(function cancelOnLeave() { return () => pending.current?.abort(); }, []);
  // 기능 : 동기 상태 전환 오류를 같은 화면의 안내로 노출한다.
  function act(action: () => void) { try { action(); setError(""); } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to update timer."); } }
  // 기능 : 연속 제출은 한 요청으로 제한하고 실패 시 같은 타이머로 재시도한다.
  async function done() { if (!state.timer || pending.current) return; const controller = new AbortController(); pending.current = controller; setError(""); try { await store.done(scope, state.timer.id, controller.signal); } catch (reason) { if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Unable to save time."); } finally { if (pending.current === controller) pending.current = null; } }
  return { store, state, scope, error, act, done, seconds: timerSeconds(state.timer, store.now()) };
}
