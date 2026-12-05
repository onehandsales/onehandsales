import { invitationAccess, PreviewError, type PreviewRuntime, type PreviewScope } from "@/features/preview";
import { abortableDelay } from "@/lib/abortable-delay";
import type { CalendarConnection, ConnectionInput, SchedulingScenario, SchedulingState, EventDraft, EventType, PublicEventType } from "../model/scheduling-types";

import { calculateBookingMonth } from "../model/booking-time";
import { copyEventDraft, eventDetailsIssue, availabilityIssue } from "../model/event-draft";
import { defaultAdvanced, defaultBranding, advancedIssue, brandingIssue, eventDraftFingerprint } from "../model/event-settings";

// 기능 : 캘린더 연결과 예약 유형을 작업공간별 메모리에 보관하고 외부 인증 없이 취소·재시도·권한을 검증한다.
export function createSchedulingStore(runtime: PreviewRuntime, now: () => number = Date.now) {
  const listeners = new Set<() => void>(); const connections = new Map<string, CalendarConnection[]>();
  const eventTypes = new Map<string, EventType[]>(); const eventIntents = new Map<string, { fingerprint: string; id?: string }>();
  const eventCompanyNames = new Map<string, string>();
  const savedEdits = new Map<string, { fingerprint: string; row?: EventType }>();
  const targets = new Map<string, string>(); const completed = new Map<string, string>();
  let previous = runtime.getSnapshot(); let generation = 0; let sequence = 0; let failed = false;
  let state: SchedulingState = { version: 0, contextRevision: 0, scenario: "normal" };
  // 기능 : 조회 반환값의 변경이 저장된 캘린더를 수정하지 않도록 복사한다.
  function copy(value: CalendarConnection): CalendarConnection { return { ...value, calendars: value.calendars.map(calendar => ({ ...calendar })) }; }
  // 기능 : 계정·작업공간·초대 권한과 쓰기 역할을 요청 전후에 확인한다.
  function assertScope(scope: PreviewScope, writing = false) {
    const current = runtime.getSnapshot();
    if (current.revision !== scope.revision || current.session?.id !== scope.actorId || current.workspaceId !== scope.workspaceId) throw new DOMException("Scheduling scope changed", "AbortError");
    if (invitationAccess(current) || state.scenario === "denied") throw new PreviewError("denied", "Scheduling is unavailable in this access scenario.");
    if (writing && current.session.role !== "owner") throw new Error("Only the workspace owner can change scheduling in this preview.");
  }
  // 기능 : 취소·문맥 변경·장애 설정 변경 이후의 오래된 결과를 폐기한다.
  async function wait(scope: PreviewScope, signal: AbortSignal, writing = false) { assertScope(scope, writing); const expected = generation; await abortableDelay(state.scenario === "slow" ? 1500 : 120, signal); signal.throwIfAborted(); assertScope(scope, writing); if (expected !== generation) throw new DOMException("Scheduling request replaced", "AbortError"); }
  // 기능 : 저장된 원본 변경을 구독자에게 알린다.
  function publish() { state = { ...state, version: state.version + 1 }; listeners.forEach(listener => listener()); }
  // 기능 : 저장 명령 없이 연결된 캘린더를 참조하는 새 작성 초안만 제공한다.
  function newDraft(scope: PreviewScope): EventDraft { assertScope(scope, true); const connection = connections.get(scope.workspaceId)?.[0]; if (!connection) throw new Error("Connect a calendar before creating an event type."); return { connectionId: connection.id, calendarId: connection.calendarId, name: "", slug: "", duration: "30", durationUnit: "minutes", meetingType: "video", location: "", description: "", confirmationEmail: true, timezone: "Asia/Kuala_Lumpur", includedCalendars: "all", advanced: defaultAdvanced(), branding: defaultBranding(), weekly: Array.from({ length: 7 }, (_, day) => ({ day, enabled: day > 0 && day < 6, ranges: [{ id: `weekday-${day}:default`, start: "09:00", end: "17:00" }], excluded: [] })) }; }
  // 기능 : 연결 조회 오류·빈 상태를 예약 건수와 별도로 제공한다.
  async function read(scope: PreviewScope, signal: AbortSignal) { await wait(scope, signal); if (state.scenario === "read-error" && !failed) { failed = true; throw new Error("Unable to load scheduling. Please retry."); } return { eventTypes: state.scenario === "empty" ? [] : (eventTypes.get(scope.workspaceId) ?? []).map(copyType), connections: state.scenario === "empty" ? [] : (connections.get(scope.workspaceId) ?? []).map(copy) }; }
  // 기능 : 유형 조회가 내부의 중첩 설정을 변경하지 못하도록 복사한다.
  function copyType(row: EventType): EventType { return { ...row, draft: copyEventDraft(row.draft) }; }
  // 기능 : 저장 성공 뒤 동일 작업공간·유형 ID로 저장본을 확인한다.
  function current(scope: PreviewScope, id: string) { assertScope(scope); if (state.scenario === "empty") return null; const row = eventTypes.get(scope.workspaceId)?.find(value => value.id === id); return row ? copyType(row) : null; }
  // 기능 : Finish의 유효한 초안을 한 번 저장하며 실패 재시도와 의도적인 추가 생성을 구분한다.
  async function createType(scope: PreviewScope, draft: EventDraft, intent: string, signal: AbortSignal) {
    assertScope(scope, true); const snapshot = copyEventDraft(draft); const issue = eventDetailsIssue(snapshot, connections.get(scope.workspaceId) ?? []) || availabilityIssue(snapshot, connections.get(scope.workspaceId) ?? []) || advancedIssue(snapshot.advanced) || brandingIssue(snapshot.branding);
    if (issue) throw new Error(issue); if (!intent.trim()) throw new Error("A creation intent is required.");
    const key = `${scope.workspaceId}:${scope.actorId}:create:${intent}`; const fingerprint = eventDraftFingerprint(snapshot); const attempt = eventIntents.get(key);
    if (attempt && attempt.fingerprint !== fingerprint) throw new Error("Retry the original settings or start a new save attempt.");
    if (!attempt) eventIntents.set(key, { fingerprint }); await wait(scope, signal, true);
    const rows = eventTypes.get(scope.workspaceId) ?? []; const replay = rows.find(row => row.id === eventIntents.get(key)?.id); if (replay) return copyType(replay);
    if (state.scenario === "empty") throw new Error("Creation is unavailable in the empty preview.");
    if (state.scenario === "write-error" && !failed) { failed = true; throw new Error("Unable to create event type. No type was saved. Retry the same settings."); }
    const row: EventType = { id: `${scope.workspaceId}:event-type-${++sequence}`, workspaceId: scope.workspaceId, ownerId: scope.actorId, createdAt: now(), revision: 1, draft: snapshot };
    eventCompanyNames.set(row.id, runtime.getSnapshot().session?.workspaces.find(workspace => workspace.id === scope.workspaceId)?.name ?? "Local workspace");
    rows.push(row); eventTypes.set(scope.workspaceId, rows); eventIntents.set(key, { fingerprint, id: row.id }); publish(); return copyType(row);
  }
  // 기능 : 저장 시작의 유형 ID·revision·초안을 고정하고 중복 재시도나 오래된 편집의 덮어쓰기를 막는다.
  async function saveType(scope: PreviewScope, id: string, revision: number, draft: EventDraft, intent: string, signal: AbortSignal) {
    assertScope(scope, true); const snapshot = copyEventDraft(draft);
    const issue = eventDetailsIssue(snapshot, connections.get(scope.workspaceId) ?? []) || availabilityIssue(snapshot, connections.get(scope.workspaceId) ?? []) || advancedIssue(snapshot.advanced) || brandingIssue(snapshot.branding);
    if (issue) throw new Error(issue); if (!intent.trim()) throw new Error("A save intent is required.");
    const key = `${scope.workspaceId}:${scope.actorId}:edit:${intent}`; const fingerprint = `${id}:${revision}:${eventDraftFingerprint(snapshot)}`; const prior = savedEdits.get(key);
    if (prior && prior.fingerprint !== fingerprint) throw new Error("Retry the original event and settings or start a new save attempt.");
    if (!prior) savedEdits.set(key, { fingerprint }); await wait(scope, signal, true);
    const replay = savedEdits.get(key)?.row; if (replay) return copyType(replay);
    const row = eventTypes.get(scope.workspaceId)?.find(value => value.id === id);
    if (!row || state.scenario === "empty") throw new Error("This event type is unavailable.");
    if (row.revision !== revision) throw new Error("This event type changed. Close and reopen it before saving.");
    if (state.scenario === "write-error" && !failed) { failed = true; throw new Error("Unable to save event type. No changes were saved. Retry the same settings."); }
    row.draft = snapshot; row.revision++; savedEdits.set(key, { fingerprint, row: copyType(row) }); publish(); return copyType(row);
  }
  // 기능 : 공개 조회는 내부 편집 권한과 분리하되 요청 수명·정확한 workspace/type 관계를 검증한다.
  async function publicRow(workspaceId: string, id: string, signal: AbortSignal) {
    const expected = generation; await abortableDelay(state.scenario === "slow" ? 1500 : 120, signal); signal.throwIfAborted();
    if (expected !== generation) throw new DOMException("Booking view changed", "AbortError");
    if (state.scenario === "denied") throw new Error("This booking page is unavailable in the restricted preview.");
    if (state.scenario === "read-error" && !failed) { failed = true; throw new Error("Unable to load this booking page. Please retry."); }
    const row = eventTypes.get(workspaceId)?.find(value => value.id === id && value.workspaceId === workspaceId);
    if (!row || state.scenario === "empty") throw new Error("Booking page unavailable. The link may be invalid or this tab’s local sample may have reset."); return row;
  }
  // 기능 : 공개 페이지에 필요한 표시 snapshot만 반환하고 계정·캘린더·작성자·내부 옵션은 노출하지 않는다.
  async function readPublic(workspaceId: string, id: string, signal: AbortSignal): Promise<PublicEventType> { const row = await publicRow(workspaceId, id, signal); const draft = copyEventDraft(row.draft); return { id: row.id, workspaceId: row.workspaceId, revision: row.revision, companyName: eventCompanyNames.get(row.id) ?? "Local workspace", slug: draft.slug, name: draft.name, description: draft.description, durationMinutes: Number(draft.duration) * (draft.durationUnit === "hours" ? 60 : 1), meetingType: draft.meetingType, location: draft.location, timezone: draft.timezone, branding: draft.branding }; }
  // 기능 : 현재 저장된 유형의 한 달 슬롯만 읽으며 연결·유형·예약 기록을 변경하지 않는다.
  async function readPublicMonth(workspaceId: string, id: string, month: string, zone: string, signal: AbortSignal) { const row = await publicRow(workspaceId, id, signal); return calculateBookingMonth(row.draft, month, zone, now()); }
  // 기능 : 같은 계정 재연결은 ID를 유지하며 최초 의도의 대상만 한 번 연결한다.
  async function linkCalendar(scope: PreviewScope, input: ConnectionInput, intent: string, signal: AbortSignal) {
    assertScope(scope, true); const snapshot = { ...input }; const key = `${scope.workspaceId}:${scope.actorId}:link:${intent}`; const target = `${snapshot.provider}:${snapshot.accountId}`;
    if (!intent.trim() || (targets.has(key) && targets.get(key) !== target)) throw new Error("Retry the original calendar account or cancel this attempt.");
    targets.set(key, target); await wait(scope, signal, true);
    if (!snapshot.consent || snapshot.provider !== "google" || !["sample-primary", "sample-secondary"].includes(snapshot.accountId)) throw new Error("Select the supported local account and consent before connecting.");
    const rows = connections.get(scope.workspaceId) ?? []; const replay = rows.find(value => value.id === completed.get(key)); if (replay) return copy(replay);
    if (state.scenario === "empty") throw new Error("Connection is unavailable in the empty preview.");
    if (["write-error", "callback-error"].includes(state.scenario) && !failed) { failed = true; throw new Error(state.scenario === "callback-error" ? "The local calendar callback failed. No connection was saved. Retry this account." : "Unable to connect. No connection was saved. Please retry."); }
    let row = rows.find(value => value.provider === snapshot.provider && value.accountId === snapshot.accountId && value.ownerId === scope.actorId);
    if (!row) { const id = `${scope.workspaceId}:calendar-connection-${++sequence}`; const accountLabel = snapshot.accountId === "sample-primary" ? "jane.calendar@example.test" : "studio.calendar@example.test"; row = { id, workspaceId: scope.workspaceId, ownerId: scope.actorId, provider: "google", accountId: snapshot.accountId, accountLabel, calendarId: `${id}:primary`, calendars: [{ id: `${id}:primary`, label: accountLabel }, { id: `${id}:work`, label: "Work (local sample)" }], status: "mock-connected" }; rows.push(row); connections.set(scope.workspaceId, rows); }
    completed.set(key, row.id); publish(); return copy(row);
  }
  // 기능 : 현재 연결 안에 있는 캘린더 ID만 선택하고 같은 ID 재선택은 변경하지 않는다.
  async function selectCalendar(scope: PreviewScope, id: string, calendarId: string, signal: AbortSignal) { await wait(scope, signal, true); const row = connections.get(scope.workspaceId)?.find(value => value.id === id); if (!row || !row.calendars.some(value => value.id === calendarId)) throw new Error("Calendar unavailable in this connection."); if (row.calendarId !== calendarId) { if (state.scenario === "write-error" && !failed) { failed = true; throw new Error("Unable to select calendar. Please retry."); } row.calendarId = calendarId; publish(); } return copy(row); }
  // 기능 : 시나리오 재설정은 원본을 보존하고 정상 publish와 구분되는 접근 세대를 알린다.
  function setScenario(scenario: SchedulingScenario) { generation++; failed = false; state = { ...state, scenario, contextRevision: state.contextRevision + 1 }; publish(); }
  // 기능 : 명시적 Reset만 저장 데이터를 비우고 계정·작업공간 왕복에서는 보존한다.
  function onScope() { const next = runtime.getSnapshot(); if (next.resetGeneration !== previous.resetGeneration) { connections.clear(); eventTypes.clear(); eventCompanyNames.clear(); eventIntents.clear(); savedEdits.clear(); targets.clear(); completed.clear(); sequence = 0; } previous = next; setScenario("normal"); }
  // 기능 : 앱 수명에 실행 문맥 구독을 연결한다.
  function connect() { return runtime.subscribe(onScope); }
  // 기능 : 외부 구독에 안정된 버전 참조를 제공한다.
  function getSnapshot() { return state; }
  // 기능 : 구독자를 등록하고 해제한다.
  function subscribe(listener: () => void) { listeners.add(listener); return function cleanup() { listeners.delete(listener); }; }
  return { connect, getSnapshot, subscribe, setScenario, read, linkCalendar, selectCalendar, newDraft, current, createType, saveType, readPublic, readPublicMonth, now };
}
export type SchedulingStore = ReturnType<typeof createSchedulingStore>;
