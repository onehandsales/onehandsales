import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import type { PreviewScope } from "@/features/preview";
import type { CalendarConnection, EventDraft, EventType } from "../model/scheduling-types";
import { availabilityIssue, changeDraftCalendar, copyEventDraft, eventDetailsIssue } from "../model/event-draft";
import { advancedIssue, brandingIssue } from "../model/event-settings";
import { useSchedulingMutation } from "./use-scheduling-mutation";
import { useSchedulingComposition } from "./use-scheduling-composition";
import { useSchedulingStore } from "../data/scheduling-context";
// 기능 : 예약 작성 초안·단계·검증을 소유하고 저장 전 이동을 실제 유형 생성과 구분한다.
export function useEventEditor(scope: PreviewScope, connections: CalendarConnection[], initial?: EventType, canWrite: () => boolean = () => true) {
  const { store } = useSchedulingStore(); const base = useRef(initial); const mutation = useSchedulingMutation(); const intent = useRef(crypto.randomUUID()); const [attempted, setAttempted] = useState(false); const [saved, setSaved] = useState<EventType | null>(null); const [imageBusy, setImageBusy] = useState(false); const [draft, setDraft] = useState(() => initial ? copyEventDraft(initial.draft) : store.newDraft(scope)); const [step, setStep] = useState(0); const [error, setError] = useState(""); const latest = useRef(draft); const phase = useRef(0); const [phaseId, setPhaseId] = useState(0); const closed = useRef(false); const busyImage = useRef(false); const attemptLock = useRef(false); const committed = useRef<EventType | null>(null);
  // 기능 : 이전 단계·닫힌 작성기·실제 방문 변경의 제어를 차단한다.
  function current() { return !closed.current && phase.current === phaseId && mutation.isCurrent(); }
  const composition = useSchedulingComposition(`${mutation.entry.key}:${phaseId}`, current);
  // 기능 : 유효한 현재 조회와 쓰기 권한에서만 초안을 바꾼다.
  function writable() { return current() && canWrite() && !mutation.isBusy() && !attemptLock.current && !committed.current; }
  // 기능 : 단계 수명을 동기 교체해 중복 이동과 왕복 이전 콜백을 폐기한다.
  function move(value: number) { phase.current++; setPhaseId(phase.current); setStep(value); }
  // 기능 : 현재 닫기는 진행 요청과 조합을 폐기하고 부모에 이탈을 전달한다.
  function close(callback: () => void) { if (!current()) return; mutation.cancel(); composition.clear(); closed.current = true; callback(); }
  // 기능 : 이미지 처리 잠금을 다음 렌더 전에 반영한다.
  function imageStatus(value: boolean) { if (!current()) return; busyImage.current = value; setImageBusy(value); }
  // 기능 : 입력 초안의 한 필드만 변경해 다른 단계의 입력을 보존한다.
  function change<K extends keyof EventDraft>(key: K, value: EventDraft[K] | ((prior: EventDraft[K]) => EventDraft[K])) { if (!writable()) return; latest.current = { ...latest.current, [key]: typeof value === "function" ? value(latest.current[key]) : value }; setDraft(latest.current); setError(""); }
  // 기능 : 이미 시작한 이미지의 완료는 정상 재조회 중에도 같은 방문의 최신 브랜딩 초안에만 반영한다.
  function imageChange(logo: EventDraft["branding"]["logo"]) { if (!current() || attemptLock.current || committed.current) return; latest.current = { ...latest.current, branding: { ...latest.current.branding, logo } }; setDraft(latest.current); }
  // 기능 : 동일 캘린더는 초안을 유지하고 다른 연결에서만 포함 선택을 초기화한다.
  function chooseCalendar(id: string) { if (!writable()) return; latest.current = changeDraftCalendar(latest.current, id, connections); setDraft(latest.current); setError(""); }
  // 기능 : 회의 방식이 실제 달라질 때만 조건부 위치를 폐기한다.
  function chooseMeeting(value: EventDraft["meetingType"]) { if (!writable()) return; if (value !== latest.current.meetingType) { latest.current = {...latest.current, meetingType:value,location:""}; setDraft(latest.current); } setError(""); }
  // 기능 : 작성은 단계별 검증 후 Finish로 생성하고 편집은 모든 설정을 같은 ID에 명시적으로 저장한다.
  async function next(event?: FormEvent) {
    event?.preventDefault(); if (!current() || !canWrite() || composition.blocked() || mutation.isBusy() || busyImage.current || committed.current) return;
    const draft = latest.current;
    const issues = [eventDetailsIssue(draft, connections), availabilityIssue(draft, connections), advancedIssue(draft.advanced), brandingIssue(draft.branding)];
    const invalid = issues.findIndex((issue, index) => issue && (base.current || index <= step));
    if (invalid !== -1) { setError(issues[invalid]!); if (invalid !== step) move(invalid); return; }
    setError(""); if (!base.current && step < 3) { move(step + 1); return; }
    attemptLock.current = true; setAttempted(true);
    // 기능 : 편집 시작 시점의 ID와 revision을 유지하여 조회 갱신이 dirty 초안을 덮어쓰지 않게 한다.
    const result = await mutation.run(signal => base.current ? store.saveType(scope, base.current.id, base.current.revision, draft, intent.current, signal) : store.createType(scope, draft, intent.current, signal));
    if (result && current()) { committed.current = result; setSaved(result); }
  }
  // 기능 : 실패 뒤 입력 수정은 저장되지 않은 이전 의도를 끝내고 새 의도로 시작한다.
  function editAttempt() { if (!current() || !canWrite() || mutation.isBusy() || committed.current || !attemptLock.current) return; mutation.cancel(); attemptLock.current = false; intent.current = crypto.randomUUID(); setAttempted(false); }
  // 기능 : 이전 단계 이동은 현재 초안을 저장하거나 폐기하지 않는다.
  function back(value: number) { if (writable() && !busyImage.current && Number.isInteger(value) && value >= 0 && value < 4 && (base.current || value <= step) && value !== step) { move(value); setError(""); } }
  // 기능 : 조합 종료 직후 Enter·229와 일반 버튼의 기본 Enter를 구분한다.
  function keyDown(event: KeyboardEvent) { if (event.key === "Enter" && (composition.blocked() || event.nativeEvent.isComposing || event.keyCode === 229)) { event.preventDefault(); event.stopPropagation(); composition.confirm(); } }
  return { draft, step, phaseId, current, writable, close, entry:mutation.entry, error: error || mutation.error, pending: mutation.pending, attempted, saved, imageBusy, setImageBusy:imageStatus, imageChange, editAttempt, change, chooseCalendar, chooseMeeting, next, back, keyDown, compositionStart:composition.start, compositionEnd:composition.end };
}
