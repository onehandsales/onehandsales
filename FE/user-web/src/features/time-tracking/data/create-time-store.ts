import { TimeEntryError } from "../model/time-entry-error";
import { invitationAccess, PreviewError } from "@/features/preview";
import type { PreviewRuntime, PreviewScope, Scenario } from "@/features/preview";
import type { ProjectStore } from "@/features/projects";
import { projectDay, projectRate, type ProjectTimeEntry } from "@/features/projects/data-access";
import type { TaskStore } from "@/features/tasks";
import type { TeamStore } from "@/features/team";
import { abortableDelay } from "@/lib/abortable-delay";
import { timerSeconds, timeAmount, manualSeconds } from "../model/time-types";
import type { TimeFields, TimeState, TimeStore, ManualTimeDraft } from "../model/time-types";
// 기능 : 단일 실행 타이머와 저장 의도를 관리하고 확정 기록은 기존 프로젝트 원본에 추가한다.
export function createTimeStore(runtime: PreviewRuntime, projects: ProjectStore, tasks: TaskStore, team: TeamStore, now: () => number = () => performance.now()): TimeStore {
  let state: TimeState = { version: 0, contextRevision: 0, scenario: "normal", timer: null, pending: false, notice: "" };
  let sequence = 0; let generation = 0; let failed = false; let readFailed = false; let previous = runtime.getSnapshot();
  const listeners = new Set<() => void>(); const saved = new Map<string, ProjectTimeEntry>();
  const accountTimers = new Map<string, NonNullable<TimeState["timer"]>>();
  const manualSaved = new Map<string, { signature: string; entry: ProjectTimeEntry }>();
  // 기능 : 불변 실행 스냅샷으로 모든 타이머 소비자를 갱신한다.
  function publish(patch: Partial<TimeState> = {}) { state = { ...state, ...patch, version: state.version + 1 }; listeners.forEach(listener => listener()); }
  // 기능 : 현재 세션·작업공간·권한 시나리오를 직접 호출에서도 확인한다.
  function assertScope(scope: PreviewScope) { const current = runtime.getSnapshot(); if (current.revision !== scope.revision || current.session?.id !== scope.actorId || current.workspaceId !== scope.workspaceId) throw new DOMException("Time scope changed", "AbortError"); if (state.scenario === "denied") throw new PreviewError("denied", "Time tracking is unavailable for this account."); }
  // 기능 : 현재 가상 세션의 초대/소유자 신원을 작업공간의 팀 행으로 해석한다.
  function activeMemberId(workspaceId: string) { const current = runtime.getSnapshot(); return invitationAccess(current)?.teamRowId ?? (current.session?.role === "owner" ? team.joinedMembers(workspaceId).find(row => row.role === "Owner")?.id ?? "" : ""); }
  // 기능 : 직접 시간 조작에서는 실행 범위를 검증한 뒤 현재 팀 신원을 반환한다.
  function memberId(scope: PreviewScope) { assertScope(scope); return activeMemberId(scope.workspaceId); }
  // 기능 : 저장 직전 프로젝트·작업·멤버 관계와 업무일·요율을 검증한다.
  function validate(scope: PreviewScope, fields: TimeFields, delegated = false) {
    assertScope(scope); if (state.scenario === "empty") throw new Error("Adding time is currently unavailable."); const project = projects.current(scope, fields.projectId); if (!project) throw new TimeEntryError("project", "Select an available project.", "projectId");
    const task = fields.taskId ? tasks.current(scope, fields.taskId) : null;
    if (fields.taskId && (!task || task.projectId !== project.id)) throw new TimeEntryError("task", "Select an available task in this project.", "taskId");
    if (!fields.memberId || fields.memberId !== memberId(scope) && !(delegated && runtime.getSnapshot().session?.role === "owner") || !tasks.members(scope, project.id).some(row => row.id === fields.memberId)) throw new PreviewError("denied", "Choose an allowed joined project membership.");
    let day: string | null;
    try { day = projectDay(fields.day); }
    catch (reason) { if (!(reason instanceof Error)) throw reason; throw new TimeEntryError("date", reason.message, "day"); }
    if (!day) throw new TimeEntryError("dateRequired", "Choose a date.", "day");
    const rateMissing = !fields.rate.trim();
    let rateMinor = 0;
    if (!rateMissing) {
      try { rateMinor = projectRate(fields.rate); }
      catch (reason) { if (!(reason instanceof Error)) throw reason; throw new TimeEntryError("rate", reason.message, "rate"); }
    }
    if (fields.note.length > 4000) throw new TimeEntryError("notes", "Keep notes within 4,000 characters.", "note");
    return { taskName: task?.title ?? "", day, rateMissing, rateMinor };
  }
  // 기능 : 기존 실행이 있으면 덮지 않고 새 작업 실행을 명시적으로 거부한다.
  function start(scope: PreviewScope, taskId = "") {
    assertScope(scope); if (state.scenario === "empty") throw new Error("Starting the timer is currently unavailable."); if (!memberId(scope)) throw new PreviewError("denied", "Your account has no joined project membership for time tracking."); if (state.pending) throw new Error("Wait for the current save.");
    if (state.timer) { if (state.timer.fields.taskId !== taskId) throw new Error("Finish or discard the active timer before starting another task."); return; }
    const task = taskId ? tasks.current(scope, taskId) : null; if (taskId && !task) throw new Error("This task is unavailable.");
    const project = task ? projects.current(scope, task.projectId) : null;
    const fields = { projectId: project?.id ?? "", taskId, memberId: memberId(scope), day: "2024-02-07", rate: project ? String(project.settings.rateMinor / 100) : "", note: "" };
    if (task) validate(scope, fields);
    publish({ timer: { id: `${scope.workspaceId}:time-timer-${++sequence}`, scope: { ...scope }, fields, elapsedMs: 0, startedAt: now(), revision: 0 }, notice: "" });
  }
  // 기능 : 구간의 밀리초를 보존하여 여러 번 정지해도 소수 초를 잃지 않는다.
  function pause(scope: PreviewScope) { assertScope(scope); const timer = state.timer; if (!timer || timer.startedAt === null || state.pending) return; publish({ timer: { ...timer, elapsedMs: timer.elapsedMs + Math.max(0, now() - timer.startedAt), startedAt: null, revision: timer.revision + 1 } }); }
  // 기능 : 같은 실행 ID의 다음 구간만 시작하고 저장 기록을 변경하지 않는다.
  function resume(scope: PreviewScope) { assertScope(scope); const timer = state.timer; if (!timer || timer.startedAt !== null || state.pending) return; publish({ timer: { ...timer, startedAt: now(), revision: timer.revision + 1 } }); }
  // 기능 : 미저장 실행만 폐기하고 진행 중 저장도 무효화한다.
  function discard(scope: PreviewScope) { assertScope(scope); generation++; publish({ timer: null, pending: false, notice: "" }); }
  // 기능 : 폼 입력은 실행 초안만 갱신하며 Done 전에는 시간 행을 만들지 않는다.
  function update(scope: PreviewScope, fields: TimeFields) { assertScope(scope); if (!state.timer || state.pending) return; publish({ timer: { ...state.timer, fields: { ...fields }, revision: state.timer.revision + 1 } }); }
  // 기능 : 한 실행 의도를 재시도해도 동일 기록만 반환하고 실패·취소 때 초안을 보존한다.
  async function done(scope: PreviewScope, timerId: string, signal: AbortSignal) {
    assertScope(scope); signal.throwIfAborted(); const saveKey = `${scope.actorId}:${scope.workspaceId}:${timerId}`; const prior = saved.get(saveKey); if (prior) return structuredClone(prior);
    if (state.pending) throw new Error("This timer is already being saved.");
    if (!state.timer || state.timer.id !== timerId) throw new Error("This timer is no longer available.");
    pause(scope); const timer = state.timer!; const seconds = timerSeconds(timer, now());
    if (!seconds) throw new TimeEntryError("timerMinimum", "Track at least one second before saving."); validate(scope, timer.fields);
    const expected = generation; publish({ pending: true });
    try {
      await abortableDelay(state.scenario === "slow" ? 1500 : 150, signal); signal.throwIfAborted(); assertScope(scope);
      if (expected !== generation || state.timer?.id !== timerId || state.timer.revision !== timer.revision) throw new DOMException("Timer changed", "AbortError");
      const values = validate(scope, timer.fields);
      if (state.scenario === "write-error" && !failed) { failed = true; throw new TimeEntryError("timerSave", "Unable to save time. Your timer is preserved. Please try again."); }
      const entry: ProjectTimeEntry = { ...values, id: timerId, taskId: timer.fields.taskId, memberId: timer.fields.memberId, seconds, amountMinor: timeAmount(seconds, values.rateMinor), note: timer.fields.note, source: "timer", billable: true, billingStatus: "unbilled" };
      const result = projects.appendTime(scope, timer.fields.projectId, entry); saved.set(saveKey, result); publish({ timer: null, notice: "Time entry saved." }); return structuredClone(result);
    } finally { if (expected === generation) publish({ pending: false }); }
  }
  // 기능 : 보관 실행의 접근 관계만 재검증하고 미완성 날짜·요율 등 입력 초안은 보존한다.
  function restoreTimer(preserved: NonNullable<TimeState["timer"]>, scope: PreviewScope) {
    const fields = preserved.fields;
    try {
      if (!fields.memberId || fields.memberId !== activeMemberId(scope.workspaceId)) return null;
      if (fields.projectId && (!projects.current(scope, fields.projectId) || !tasks.members(scope, fields.projectId).some(member => member.id === fields.memberId))) return null;
      if (fields.taskId && tasks.current(scope, fields.taskId)?.projectId !== fields.projectId) return null;
      return { ...preserved, scope };
    } catch { return null; }
  }
  // 기능 : G76 보관 실행은 본인의 현재 접근이 허용될 때만 복원하고 제한 중에는 숨겨 유지한다.
  function onScope() {
    const next = runtime.getSnapshot(); generation++; failed = false; readFailed = false;
    if (next.resetGeneration !== previous.resetGeneration) { saved.clear(); manualSaved.clear(); accountTimers.clear(); sequence = 0; }
    else if (next.sessionExit === "account-confirmation" && previous.session && state.timer) accountTimers.set(`${state.timer.scope.actorId}/${state.timer.scope.workspaceId}`, structuredClone(state.timer));
    const key = `${next.session?.id}/${next.workspaceId}`;
    const preserved = next.session && next.workspaceId && next.scenario !== "denied" ? accountTimers.get(key) : undefined;
    const timer = preserved ? restoreTimer(preserved, { actorId: next.session!.id, workspaceId: next.workspaceId!, revision: next.revision }) : null;
    if (timer) accountTimers.delete(key);
    previous = next; publish({ timer, pending: false, notice: "", scenario: "normal", contextRevision: state.contextRevision + 1 });
  }
  // 기능 : 세션 전환은 onScope에 맡기고 같은 차수의 대상 보관·삭제만 실행에 반영한다.
  function onRelations() { const timer = state.timer; if (timer && runtime.getSnapshot().revision !== timer.scope.revision) return; if (timer?.fields.taskId) { try { if (!tasks.current(timer.scope, timer.fields.taskId)) { generation++; publish({ timer: null, pending: false, notice: "The timer was discarded because its task is unavailable." }); return; } } catch { generation++; publish({ timer: null, pending: false, notice: "The timer is no longer accessible." }); return; } } publish(); }
  // 기능 : 도메인 구독을 앱 수명에 연결하고 모두 해제한다.
  function connect() { previous = runtime.getSnapshot(); const stops = [runtime.subscribe(onScope), tasks.subscribe(onRelations), team.subscribe(onRelations), projects.subscribe(onRelations)]; return () => stops.forEach(stop => stop()); }
  // 기능 : 오류 시나리오는 저장된 시간이나 실행 초안을 삭제하지 않는다.
  function setScenario(scenario: Scenario) { generation++; failed = false; readFailed = false; publish({ scenario, pending: false, contextRevision: state.contextRevision + 1 }); }
  // 기능 : 안정된 스냅샷을 외부 구독에 제공한다.
  function getSnapshot() { return state; }
  // 기능 : 시간 도메인 변경 구독을 등록하고 해제한다.
  function subscribe(listener: () => void) { listeners.add(listener); return () => listeners.delete(listener); }
  // 기능 : 수동 입력 한 의도를 원자 저장하고 실행 타이머와 기존 행을 변경하지 않는다.
  async function manual(scope: PreviewScope, input: ManualTimeDraft, submissionId: string, signal: AbortSignal) {
    assertScope(scope); signal.throwIfAborted(); const draft = { ...input }; const seconds = manualSeconds(draft);
    if (!draft.withoutTimer) throw new TimeEntryError("manualMode", "Starting a timer from this form is not available. Select ‘Log these hours without starting a timer’ to add hours.", "withoutTimer");
    validate(scope, draft, true); const expected = generation; const key = `${scope.actorId}:${scope.workspaceId}:${submissionId}`; const signature = JSON.stringify(draft);
    await abortableDelay(state.scenario === "slow" ? 1500 : 150, signal); signal.throwIfAborted(); assertScope(scope);
    if (expected !== generation) throw new DOMException("Time entry scope changed", "AbortError");
    const values = validate(scope, draft, true); const prior = manualSaved.get(key);
    if (prior) { if (prior.signature !== signature) throw new Error("This submission already saved another time entry. Open a new entry."); return structuredClone(prior.entry); }
    if (state.scenario === "write-error" && !failed) { failed = true; throw new TimeEntryError("manualSave", "Unable to save time. Your inputs are preserved. Please try again."); }
    const entry: ProjectTimeEntry = { ...values, id: `${scope.workspaceId}:time-manual-${++sequence}`, taskId: draft.taskId, memberId: draft.memberId, seconds, amountMinor: timeAmount(seconds, values.rateMinor), note: draft.note, source: "manual", billable: true, billingStatus: "unbilled" };
    const result = projects.appendTime(scope, draft.projectId, entry); manualSaved.set(key, { signature, entry: result }); publish({ notice: "Your time entry has been created." }); return structuredClone(result);
  }
  // 기능 : 프로젝트의 확정 시간만 조회해 현재 관계 이름을 투영하며 역사 행과 저장 ID를 보존한다.
  async function read(scope: PreviewScope, signal: AbortSignal) {
    assertScope(scope); const expected = generation; await abortableDelay(state.scenario === "slow" ? 1500 : 0, signal); signal.throwIfAborted();
    const [projectRows, taskRows] = await Promise.all([projects.read(scope, signal), tasks.read(scope, signal)]); signal.throwIfAborted(); assertScope(scope); if (expected !== generation) throw new DOMException("Time query changed", "AbortError");
    if (state.scenario === "read-error" && !readFailed) { readFailed = true; throw new PreviewError("read", "Unable to load time entries. Please try again."); }
    if (state.scenario === "empty") return { entries: [], historicalSummary: false };
    const members = team.joinedMembers(scope.workspaceId);
    return { historicalSummary: projectRows.some(project => !!project.recordedOverview), entries: projectRows.flatMap(project => project.timeEntries.map(entry => { const task = taskRows.find(task => task.id === entry.taskId && task.projectId === project.id); return { ...entry, projectId: project.id, projectName: project.name, clientName: project.clientName, taskTitle: task?.title ?? entry.taskName, taskAvailable: !!task, memberName: members.find(member => member.id === entry.memberId)?.name ?? "Former member" }; })).sort((a, b) => b.day.localeCompare(a.day)) };
  }
  return { getSnapshot, subscribe, connect, setScenario, now, memberId, start, pause, resume, discard, update, done, manual, read };
}
