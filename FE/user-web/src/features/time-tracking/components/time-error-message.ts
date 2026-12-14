import type { Message } from "@/lib/i18n/translate";
import { TimeEntryError, type TimeEntryErrorCode } from "../model/time-entry-error";

const errorMessages = {
  project: "taskDetail.invalidProject",
  task: "taskDetail.invalidTask",
  date: "projectDetail.dateError",
  dateRequired: "taskDetail.requiredDate",
  rate: "projectDetail.rateError",
  notes: "taskDetail.notesTooLong",
  hours: "taskDetail.invalidHours",
  minutes: "taskDetail.invalidMinutes",
  seconds: "taskDetail.invalidSeconds",
  duration: "taskDetail.durationError",
  manualMode: "taskDetail.manualModeError",
  timerMinimum: "taskDetail.timerMinimum",
  manualSave: "taskDetail.manualSaveError",
  timerSave: "taskDetail.timerSaveError",
} as const satisfies Record<TimeEntryErrorCode, Message["key"]>;

// 기능 : 같은 업무 오류를 새 조회나 저장 없이 현재 화면에서 번역할 수 있게 한다.
export function timeErrorMessage(error: Error): Message {
  return { key: error instanceof TimeEntryError ? errorMessages[error.code] : "common.errorMessage" };
}
