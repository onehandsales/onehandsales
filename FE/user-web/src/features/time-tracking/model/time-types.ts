import type { PreviewScope, Scenario } from "@/features/preview";
import type { ProjectTimeEntry } from "@/features/projects/model/project-types";
import type { TimeReportData } from "./time-report";
export type TimeFields = { projectId: string; taskId: string; memberId: string; day: string; rate: string; note: string };
export type ManualTimeDraft = TimeFields & { hours: string; minutes: string; seconds: string; withoutTimer: boolean };
export type ActiveTimer = { id: string; scope: PreviewScope; fields: TimeFields; elapsedMs: number; startedAt: number | null; revision: number };
export type TimeState = { version: number; contextRevision: number; scenario: Scenario; timer: ActiveTimer | null; pending: boolean; notice: string };
export type TimeStore = {
  getSnapshot(): TimeState; subscribe(listener: () => void): () => void; connect(): () => void;
  setScenario(scenario: Scenario): void; now(): number; memberId(scope: PreviewScope): string;
  read(scope: PreviewScope, signal: AbortSignal): Promise<TimeReportData>;
  start(scope: PreviewScope, taskId?: string): void;
  pause(scope: PreviewScope): void; resume(scope: PreviewScope): void; discard(scope: PreviewScope): void;
  update(scope: PreviewScope, fields: TimeFields): void;
  done(scope: PreviewScope, timerId: string, signal: AbortSignal): Promise<ProjectTimeEntry>;
  manual(scope: PreviewScope, draft: ManualTimeDraft, submissionId: string, signal: AbortSignal): Promise<ProjectTimeEntry>;
};
// 기능 : 실행 구간과 정지 구간을 단조 시계로 합산하고 표시·저장 시에만 정수 초로 내린다.
export function timerSeconds(timer: ActiveTimer | null, now: number) { return timer ? Math.floor((timer.elapsedMs + (timer.startedAt === null ? 0 : Math.max(0, now - timer.startedAt))) / 1000) : 0; }
// 기능 : 표시 시간과 독립적으로 원시 초·minor 요율을 정수 계산하고 항목별 반올림한다.
export function timeAmount(seconds: number, rateMinor: number) { if (!Number.isSafeInteger(seconds) || seconds <= 0 || !Number.isSafeInteger(rateMinor) || rateMinor < 0) throw new Error("Invalid time or rate."); const amount = (BigInt(seconds) * BigInt(rateMinor) + 1800n) / 3600n; if (amount > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error("Time amount is too large."); return Number(amount); }
// 기능 : 수동 입력을 정규화로 숨기지 않고 시·분·초 한도와 양수 시간을 검증한다.
export function manualSeconds(draft: Pick<ManualTimeDraft, "hours" | "minutes" | "seconds">) { for (const [label, value, maximum] of [["HR", draft.hours, 9999], ["MIN", draft.minutes, 59], ["SEC", draft.seconds, 59]] as const) { if (!/^\d{0,4}$/.test(value.trim()) || Number(value) > maximum) throw new Error(`Enter ${label} as a whole number from 0 to ${maximum}.`); } const seconds = Number(draft.hours) * 3600 + Number(draft.minutes) * 60 + Number(draft.seconds); if (!seconds) throw new Error("Enter at least one second."); return seconds; }
