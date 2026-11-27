import type { PreviewScope, Scenario } from "@/features/preview";
import type { ProjectTimeEntry } from "@/features/projects/model/project-types";
export type TimeFields = { projectId: string; taskId: string; memberId: string; day: string; rate: string; note: string };
export type ActiveTimer = { id: string; scope: PreviewScope; fields: TimeFields; elapsedMs: number; startedAt: number | null; revision: number };
export type TimeState = { version: number; scenario: Scenario; timer: ActiveTimer | null; pending: boolean; notice: string };
export type TimeStore = {
  getSnapshot(): TimeState; subscribe(listener: () => void): () => void; connect(): () => void;
  setScenario(scenario: Scenario): void; now(): number; memberId(scope: PreviewScope): string;
  start(scope: PreviewScope, taskId?: string): void;
  pause(scope: PreviewScope): void; resume(scope: PreviewScope): void; discard(scope: PreviewScope): void;
  update(scope: PreviewScope, fields: TimeFields): void;
  done(scope: PreviewScope, timerId: string, signal: AbortSignal): Promise<ProjectTimeEntry>;
};
// 기능 : 실행 구간과 정지 구간을 단조 시계로 합산하고 표시·저장 시에만 정수 초로 내린다.
export function timerSeconds(timer: ActiveTimer | null, now: number) { return timer ? Math.floor((timer.elapsedMs + (timer.startedAt === null ? 0 : Math.max(0, now - timer.startedAt))) / 1000) : 0; }
// 기능 : 표시 시간과 독립적으로 원시 초·minor 요율을 정수 계산하고 항목별 반올림한다.
export function timeAmount(seconds: number, rateMinor: number) { if (!Number.isSafeInteger(seconds) || seconds <= 0 || !Number.isSafeInteger(rateMinor) || rateMinor < 0) throw new Error("Invalid time or rate."); const amount = (BigInt(seconds) * BigInt(rateMinor) + 1800n) / 3600n; if (amount > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error("Time amount is too large."); return Number(amount); }
