import type { ManualTimeDraft } from "./time-types";

export type TimeEntryField = keyof ManualTimeDraft;
export type TimeEntryErrorCode = "project" | "task" | "date" | "dateRequired" | "rate" | "notes"
  | "hours" | "minutes" | "seconds" | "duration" | "manualMode" | "timerMinimum" | "manualSave" | "timerSave";

// 기능 : 폼이 오류 필드와 번역을 저장소의 영문 메시지에서 추측하지 않도록 구분한다.
export class TimeEntryError extends Error {
  constructor(readonly code: TimeEntryErrorCode, message: string, readonly field?: TimeEntryField) {
    super(message);
    this.name = "TimeEntryError";
  }
}
