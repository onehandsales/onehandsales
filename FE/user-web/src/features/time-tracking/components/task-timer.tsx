import { Pause, Play } from "lucide-react";
import type { ReactNode } from "react";
import { projectDuration } from "@/features/projects/data-access";
import { useTimer } from "../hooks/use-timer";
// 기능 : 작업 상세가 전역 타이머와 같은 실행 ID를 조작하고 기존 기록 합계와 실행 시간을 구분한다.
export function TaskTimer({ taskId, children, boundary }: { taskId: string; children?: ReactNode; boundary?: { isCurrent: () => boolean; signal: () => AbortSignal } }) {
  const { store, state, scope, error, act, done, seconds } = useTimer(boundary); const active = state.timer?.fields.taskId === taskId ? state.timer : null; const running = active?.startedAt !== null && !!active;
  return <div className="task-timer"><button type="button" disabled={state.pending || !!state.timer && !active || state.scenario === "denied"} aria-label={active ? running ? "Pause task timer" : "Resume task timer" : "Start task timer"} className={running ? "is-running" : ""} onClick={() => act(() => active ? running ? store.pause(scope) : store.resume(scope) : store.start(scope, taskId))}>{running ? <Pause size={18} fill="currentColor" /> : <Play size={16} fill="currentColor" />}</button>{active ? <output>{projectDuration(seconds)}</output> : children}{active && !running && <><button type="button" disabled={state.pending} onClick={() => void done()}>{state.pending ? "Saving…" : "Done"}</button><button type="button" onClick={() => act(() => store.discard(scope))}>Discard</button></>}{error && <p role="alert">{error}</p>}</div>;
}
