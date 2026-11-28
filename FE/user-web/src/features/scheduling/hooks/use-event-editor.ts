import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import type { PreviewScope } from "@/features/preview";
import type { CalendarConnection, EventDraft } from "../model/scheduling-types";
import { availabilityIssue, changeDraftCalendar, eventDetailsIssue } from "../model/event-draft";
import { useSchedulingStore } from "../data/scheduling-context";
// 기능 : 예약 작성 초안·단계·검증을 소유하고 저장 전 이동을 실제 유형 생성과 구분한다.
export function useEventEditor(scope: PreviewScope, connections: CalendarConnection[]) {
  const { store } = useSchedulingStore(); const [draft, setDraft] = useState(() => store.newDraft(scope)); const [step, setStep] = useState(0); const [error, setError] = useState(""); const composing = useRef(false);
  // 기능 : 입력 초안의 한 필드만 변경해 다른 단계의 입력을 보존한다.
  function change<K extends keyof EventDraft>(key: K, value: EventDraft[K]) { setDraft(current => ({ ...current, [key]: value })); setError(""); }
  // 기능 : 동일 캘린더는 입력을 보존하고 다른 계정에서만 포함 선택을 초기화한다.
  function chooseCalendar(id: string) { setDraft(current => changeDraftCalendar(current, id, connections)); setError(""); }
  // 기능 : 회의 방식 변경 시 이전 방식의 조건부 위치 초안을 폐기한다.
  function chooseMeeting(value: EventDraft["meetingType"]) { if (value !== draft.meetingType) setDraft(current => ({ ...current, meetingType: value, location: "" })); setError(""); }
  // 기능 : 현재까지의 입력을 검증하고 다음 단계에 같은 초안을 전달한다.
  function next(event?: FormEvent) { event?.preventDefault(); if (composing.current) return; const issue = eventDetailsIssue(draft, connections) || (step > 0 ? availabilityIssue(draft, connections) : ""); if (issue) { setError(issue); return; } setError(""); setStep(Math.min(2, step + 1)); }
  // 기능 : 이전 단계 이동은 현재 초안을 저장하거나 폐기하지 않는다.
  function back(value: number) { if (value <= step) { setStep(value); setError(""); } }
  // 기능 : 한글 조합 중 Enter를 단계 확정으로 전달하지 않는다.
  function keyDown(event: KeyboardEvent) { if (event.key === "Enter" && (composing.current || event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault(); }
  // 기능 : IME 조합 시작을 기록한다.
  function compositionStart() { composing.current = true; }
  // 기능 : IME 조합 종료를 기록한다.
  function compositionEnd() { composing.current = false; }
  return { draft, step, error, change, chooseCalendar, chooseMeeting, next, back, keyDown, compositionStart, compositionEnd };
}
