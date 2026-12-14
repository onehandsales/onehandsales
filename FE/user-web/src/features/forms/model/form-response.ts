import { formatInstant } from "@/lib/i18n/formatters";
import type { Locale } from "@/lib/i18n/locale";
import type { FormAnswer, FormQuestion, FormSubmission, PublishedForm } from "./form-types";
import { formFileError, isChoice } from "./form-editing";
// 기능 : 입력 초안은 연락처·질문 답변·로컬 CAPTCHA 확인을 저장 결과와 분리한다.
export function emptyFormSubmission(): FormSubmission { return { firstName: "", lastName: "", email: "", answers: {}, captcha: false, shareId: null }; }
// 기능 : 날짜 전용 값은 시간대 변환 없이 실제 달력 날짜와 지원 범위를 검증한다.
export function validFormDate(value: string) { if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < "1900-01-01" || value > "9999-12-31") return false; const date = new Date(value + "T00:00:00.000Z"); return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value; }
// 기능 : 질문 타입·필수·선택지 소속을 확인하며 빈 숫자와 실제 0을 구분한다.
function answerIssue(question: FormQuestion, answer: FormAnswer | undefined) {
  if (["content", "download"].includes(question.type)) return answer != null && answer !== "" ? "This element does not accept answers." : "";
  const empty = answer == null || typeof answer === "string" && !answer.trim() || Array.isArray(answer) && !answer.length;
  if (empty) return question.required ? question.type === "number" ? "Please enter a number value" : "Please answer this required question." : "";
  if (question.type === "upload") { if (!answer || typeof answer !== "object" || Array.isArray(answer) || !(answer.file instanceof Blob) || !answer.id.startsWith(question.id + ":answer-file-") || !answer.name.trim() || answer.name.length > 200) return "Choose a valid attachment."; return formFileError(answer.file); }
  if (isChoice(question.type)) { const values = question.type === "multiple" ? Array.isArray(answer) ? answer : null : typeof answer === "string" ? [answer] : null; return !values || values.length !== new Set(values).size || values.some(id => !question.options.some(option => option.id === id)) ? "Choose valid options for this question." : ""; }
  if (typeof answer !== "string") return "Enter a text value for this question.";
  const value = answer.trim(); if (value.length > 4000) return "Use at most 4,000 characters.";
  if (question.type === "number" && (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value) || !Number.isFinite(Number(value)) || Math.abs(Number(value)) > Number.MAX_SAFE_INTEGER)) return "Please enter a number value";
  if (question.type === "date" && !validFormDate(value)) return "Enter a valid date from 1900 to 9999 (YYYY-MM-DD).";
  if (question.type === "rating" && !/^[1-5]$/.test(value)) return "Choose a rating from 1 to 5.";
  if (question.type === "phone" && (!/^[+\d\s().-]+$/.test(value) || !/\d/.test(value))) return "Enter a valid phone number.";
  if (question.type === "website") { try { const url = new URL(value); if (!["http:", "https:"].includes(url.protocol) || !url.hostname) return "Enter an http or https website address."; } catch { return "Enter an http or https website address."; } }
  return "";
}
// 기능 : 공개 화면과 저장 adapter가 같은 게시 버전으로 검증하고 알 수 없는 질문 ID를 거부한다.
export function submissionIssues(published: PublishedForm, input: FormSubmission): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const field of ["firstName", "lastName"] as const) if (!input[field].trim() || input[field].length > 200) errors[field] = "Enter a name of 1–200 characters.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim()) || input.email.length > 254) errors.email = "Enter a valid email address.";
  for (const question of published.content.questions) { const error = answerIssue(question, input.answers[question.id]); if (error) errors[question.id] = error; }
  if (Object.keys(input.answers).some(id => !published.content.questions.some(question => question.id === id))) errors.form = "An answer belongs to a different form version.";
  if (published.settings.captcha && input.captcha !== true) errors.captcha = "Confirm that you are not a robot.";
  return errors;
}
// 기능 : 제출 요청 중 외부 초안 수정이 저장되는 답변을 바꾸지 않도록 복사한다.
export function copySubmission(value: FormSubmission): FormSubmission { return { ...value, answers: Object.fromEntries(Object.entries(value.answers).map(([id, answer]) => [id, Array.isArray(answer) ? [...answer] : answer && typeof answer === "object" ? { ...answer } : answer])) }; }
// 기능 : 응답 표시 시각은 기존 목 표본과 동일한 서울 시간대로 통일한다.
export function responseDate(at: number, locale: Locale) {
  const date = formatInstant(locale, at, "Asia/Seoul", { month: "short", day: "numeric", year: "numeric" });
  const time = formatInstant(locale, at, "Asia/Seoul", { hour: "numeric", minute: "2-digit" });
  return date + " - " + time;
}
