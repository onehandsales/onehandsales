import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import type { PreviewScope } from "@/features/preview";
import type { CalendarConnection, EventDraft, EventType } from "../model/scheduling-types";
import { availabilityIssue, changeDraftCalendar, copyEventDraft, eventDetailsIssue } from "../model/event-draft";
import { advancedIssue, brandingIssue } from "../model/event-settings";
import { useSchedulingMutation } from "./use-scheduling-mutation";
import { useSchedulingStore } from "../data/scheduling-context";
// 기능 : 예약 작성 초안·단계·검증을 소유하고 저장 전 이동을 실제 유형 생성과 구분한다.
export function useEventEditor(scope: PreviewScope, connections: CalendarConnection[], initial?: EventType, onSaved?: () => void) {
  const { store } = useSchedulingStore(); const base = useRef(initial); const mutation = useSchedulingMutation(); const intent = useRef(crypto.randomUUID()); const [attempted, setAttempted] = useState(false); const [saved, setSaved] = useState<EventType | null>(null); const [imageBusy, setImageBusy] = useState(false); const [draft, setDraft] = useState(() => initial ? copyEventDraft(initial.draft) : store.newDraft(scope)); const [step, setStep] = useState(0); const [error, setError] = useState(""); const composing = useRef(false);
  // 기능 : 입력 초안의 한 필드만 변경해 다른 단계의 입력을 보존한다.
  function change<K extends keyof EventDraft>(key: K, value: EventDraft[K]) { if (mutation.pending || attempted) return; setDraft(current => ({ ...current, [key]: value })); setError(""); }
  // 기능 : 동일 캘린더는 입력을 보존하고 다른 계정에서만 포함 선택을 초기화한다.
  function chooseCalendar(id: string) { if (mutation.pending || attempted) return; setDraft(current => changeDraftCalendar(current, id, connections)); setError(""); }
  // 기능 : 회의 방식 변경 시 이전 방식의 조건부 위치 초안을 폐기한다.
  function chooseMeeting(value: EventDraft["meetingType"]) { if (mutation.pending || attempted) return; if (value !== draft.meetingType) setDraft(current => ({ ...current, meetingType: value, location: "" })); setError(""); }
  // 기능 : 작성은 단계별 검증 후 Finish로 생성하고 편집은 모든 설정을 같은 ID에 명시적으로 저장한다.
  async function next(event?: FormEvent) {
    event?.preventDefault(); if (composing.current || mutation.pending || imageBusy || saved) return;
    const issues = [eventDetailsIssue(draft, connections), availabilityIssue(draft, connections), advancedIssue(draft.advanced), brandingIssue(draft.branding)];
    const invalid = issues.findIndex((issue, index) => issue && (base.current || index <= step));
    if (invalid !== -1) { setError(issues[invalid]!); setStep(invalid); return; }
    setError(""); if (!base.current && step < 3) { setStep(step + 1); return; }
    setAttempted(true);
    // 기능 : 편집 시작 시점의 ID와 revision을 유지하여 조회 갱신이 dirty 초안을 덮어쓰지 않게 한다.
    const result = await mutation.run(signal => base.current ? store.saveType(scope, base.current.id, base.current.revision, draft, intent.current, signal) : store.createType(scope, draft, intent.current, signal));
    if (result && store.current(scope, result.id)) { setSaved(result); if (base.current) onSaved?.(); }
  }
  // 기능 : 실패 뒤 입력 수정은 저장되지 않은 이전 의도를 끝내고 새 의도로 시작한다.
  function editAttempt() { if (mutation.pending) return; mutation.cancel(); intent.current = crypto.randomUUID(); setAttempted(false); }
  // 기능 : 이전 단계 이동은 현재 초안을 저장하거나 폐기하지 않는다.
  function back(value: number) { if (!mutation.pending && !attempted && !imageBusy && (base.current || value <= step)) { setStep(value); setError(""); } }
  // 기능 : 한글 조합 중 Enter를 단계 확정으로 전달하지 않는다.
  function keyDown(event: KeyboardEvent) { if (event.key === "Enter" && (composing.current || event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault(); }
  // 기능 : IME 조합 시작을 기록한다.
  function compositionStart() { composing.current = true; }
  // 기능 : IME 조합 종료를 기록한다.
  function compositionEnd() { composing.current = false; }
  return { draft, step, error: error || mutation.error, pending: mutation.pending, attempted, saved, imageBusy, setImageBusy, editAttempt, change, chooseCalendar, chooseMeeting, next, back, keyDown, compositionStart, compositionEnd };
}
