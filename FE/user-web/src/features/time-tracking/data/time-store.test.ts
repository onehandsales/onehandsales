import { expect, it } from "vitest";
import { createPreviewRuntime } from "@/mocks/create-preview-runtime";
import { createClientStore } from "@/features/clients";
import { createProjectStore } from "@/features/projects";
import { createTeamStore } from "@/features/team";
import { createTaskStore } from "@/features/tasks";
import { createTimeStore } from "./create-time-store";
import { timerSeconds, manualSeconds, type ManualTimeDraft } from "../model/time-types";
import { projectWeekSummary } from "@/features/projects/model/project-settings";
import { createTemplateStore } from "@/features/task-template/data/create-template-store";
import { applyTaskTemplate } from "@/features/task-template/data/apply-task-template";
import { filterTime, timeFilters, timeTotals } from "../model/time-report";
const taskId = "studio-a:task-initial-chat-2"; const projectId = "studio-a:team-project-2";
// 기능 : 제어 가능한 단조 시계와 실제 도메인 저장소로 시간 연결을 검증한다.
export function setupTime() {
  const runtime = createPreviewRuntime(); const clients = createClientStore(runtime); const team = createTeamStore(runtime); const projects = createProjectStore(runtime, clients, team); const tasks = createTaskStore(runtime, projects, team); let clock = 1000; const time = createTimeStore(runtime, projects, tasks, team, () => clock);
  clients.connect(); team.connect(); projects.connect(); team.connectProjects(projects); tasks.connect(); time.connect(); runtime.setSession("preview-a");
  // 기능 : 현재 세션의 문맥으로만 직접 저장소를 호출한다.
  function scope() { const state = runtime.getSnapshot(); return { actorId: state.session!.id, workspaceId: state.workspaceId!, revision: state.revision }; }
  return { runtime, clients, projects, tasks, time, team, scope, advance: (ms: number) => { clock += ms; } };
}
// 기능 : 각 변경 검증에 독립적인 취소 신호를 제공한다.
function signal() { return new AbortController().signal; }
// 기능 : G76 재진입의 권한 축소는 보관 실행을 노출하지 않고 권한 복구 때 원시 실행을 복원한다.
it.each(["project", "membership"])("G76 keeps a preserved timer hidden when the same actor changes %s access", async restriction => {
  const c = setupTime(); const owner = c.runtime.getSnapshot().session!;
  const invitation = await c.team.invite(c.scope(), { email: "timer-scope@example.test", role: "Collaborator", projectIds: [projectId] }, signal());
  const member = c.team.accept(invitation, "Restricted timer member");
  const actor = { ...owner, role: "member" as const, memberships: { "studio-a": { role: "member" as const, invitation: { teamRowId: member.id, role: "Collaborator" as const, projectIds: [projectId], allProjects: false } } } };
  c.runtime.openSession(actor);
  c.time.start(c.scope(), taskId); c.advance(7000); const original = structuredClone(c.time.getSnapshot().timer!);
  c.runtime.setSession(null, "account-confirmation");
  c.runtime.openSession(restriction === "membership" ? owner : { ...actor, memberships: { "studio-a": { role: "member", invitation: { ...actor.memberships["studio-a"].invitation, projectIds: ["studio-a:team-project-1"] } } } });
  if (restriction === "project") expect(c.tasks.current(c.scope(), taskId)).toBeNull();
  expect(c.time.getSnapshot().timer).toBeNull();
  c.runtime.openSession(actor);
  expect(c.time.getSnapshot().timer).toEqual({ ...original, scope: c.scope() });
  expect(timerSeconds(c.time.getSnapshot().timer, c.time.now())).toBe(7);
});
// 기능 : 복원 권한 검증이 미완성 프로젝트·날짜·요율 초안을 저장 검증으로 잘못 폐기하지 않는다.
it.each(["", taskId])("G76 preserves incomplete timer fields on authorized re-entry (%s)", selectedTask => {
  const c = setupTime(); c.time.start(c.scope(), selectedTask);
  c.time.update(c.scope(), { ...c.time.getSnapshot().timer!.fields, day: "2024-02-30", rate: "invalid draft", note: "미저장 메모" });
  const original = structuredClone(c.time.getSnapshot().timer!);
  c.runtime.setSession(null, "account-confirmation"); c.runtime.setSession("preview-a");
  expect(c.time.getSnapshot().timer).toEqual({ ...original, scope: c.scope() });
});
// 기능 : 기존 기록과 실행 시간을 분리하고 정지 구간을 제외한 초·금액·ID를 확인한다.
it("G32 preserves existing IDs and adds seven seconds once across pause/resume/Done", async () => {
  const { time, projects, scope, advance } = setupTime(); const s = scope(); const original = projects.current(s, projectId)!;
  time.start(s, taskId); const id = time.getSnapshot().timer!.id; advance(2500); time.pause(s); advance(10000); expect(timerSeconds(time.getSnapshot().timer, time.now())).toBe(2); time.resume(s); advance(4500); time.pause(s);
  expect(projects.current(s, projectId)!.timeEntries).toEqual(original.timeEntries);
  const saved = await time.done(s, id, signal()); const retry = await time.done(s, id, signal()); expect(saved).toEqual(retry); expect(saved).toMatchObject({ seconds: 7, amountMinor: 4, taskId, memberId: "studio-a:member-owner", billingStatus: "unbilled" });
  const rows = projects.current(s, projectId)!.timeEntries; expect(rows.slice(1)).toEqual(original.timeEntries); expect(rows.filter(row => row.taskId === taskId).reduce((n, row) => n + row.seconds, 0)).toBe(3607); expect(rows.reduce((n, row) => n + row.seconds, 0)).toBe(3614); expect(new Set(rows.map(row => row.id)).size).toBe(3); expect(projects.current(s, projectId)!.money).toEqual(original.money);
  time.start(s, taskId); advance(7000); const second = await time.done(s, time.getSnapshot().timer!.id, signal()); expect(second.id).not.toBe(saved.id);
});
// 기능 : 중복 실행·저장 클릭·실패·재시도가 기존 기록이나 실행 ID를 늘리지 않게 확인한다.
it("G32 prevents competing timers and duplicate pending saves while preserving retry drafts", async () => {
  const { time, projects, scope, advance } = setupTime(); const s = scope(); time.start(s, taskId); const id = time.getSnapshot().timer!.id; time.start(s, taskId); expect(time.getSnapshot().timer!.id).toBe(id); expect(() => time.start(s, "studio-a:task-initial-chat-1")).toThrow("active timer"); advance(7000);
  time.setScenario("write-error"); await expect(time.done(s, id, signal())).rejects.toThrow("preserved"); expect(time.getSnapshot().timer!.fields.taskId).toBe(taskId); expect(projects.current(s, projectId)!.timeEntries).toHaveLength(2);
  const saving = time.done(s, id, signal()); await expect(time.done(s, id, signal())).rejects.toThrow("already"); await saving; expect(projects.current(s, projectId)!.timeEntries).toHaveLength(3);
});
// 기능 : 초안 검증과 빈 요율·0 요율을 구분하며 동명 다른 작업에 기록하지 않는다.
it("G32 validates project/date/rate/task/member without saving a draft", async () => {
  const { time, projects, scope, advance } = setupTime(); const s = scope(); time.start(s); advance(7000); const id = time.getSnapshot().timer!.id; await expect(time.done(s, id, signal())).rejects.toThrow("project");
  const fields = { ...time.getSnapshot().timer!.fields, projectId, taskId, rate: "", day: "2024-02-30" }; time.update(s, fields); await expect(time.done(s, id, signal())).rejects.toThrow("date");
  time.update(s, { ...fields, day: "2024-02-06", rate: "-2" }); await expect(time.done(s, id, signal())).rejects.toThrow("rate");
  time.update(s, { ...fields, day: "2024-02-06", taskId: "other:task" }); await expect(time.done(s, id, signal())).rejects.toThrow("task");
  time.update(s, { ...fields, day: "2024-02-06", memberId: "other:member" }); await expect(time.done(s, id, signal())).rejects.toThrow("membership");
  time.update(s, { ...fields, day: "2024-02-06", note: "메모\nsecond line" }); const saved = await time.done(s, id, signal()); expect(saved).toMatchObject({ rateMissing: true, taskId, note: "메모\nsecond line" }); expect(projects.current(s, projectId)!.timeEntries.filter(row => row.taskId.endsWith("-1"))).toHaveLength(1);
  time.start(s, taskId); time.update(s, { ...time.getSnapshot().timer!.fields, rate: "0", day: "2023-12-31" }); advance(1000); expect(await time.done(s, time.getSnapshot().timer!.id, signal())).toMatchObject({ rateMissing: false, rateMinor: 0 }); expect(projectWeekSummary(projects.current(s, projectId)!).seconds).toBe(3614);
});
// 기능 : 저장 취소·폐기·범위 이탈 뒤 늦은 행이 생성되지 않음을 확인한다.
it("G32 aborts leaving saves and invalidates discard/workspace/logout/reset", async () => {
  const { time, projects, runtime, scope, advance } = setupTime(); let s = scope(); time.start(s, taskId); advance(7000); let id = time.getSnapshot().timer!.id;
  const controller = new AbortController(); const saving = time.done(s, id, controller.signal); controller.abort(); await expect(saving).rejects.toMatchObject({ name: "AbortError" }); expect(time.getSnapshot().timer!.id).toBe(id);
  const discard = time.done(s, id, signal()); time.discard(s); await expect(discard).rejects.toMatchObject({ name: "AbortError" }); expect(projects.current(s, projectId)!.timeEntries).toHaveLength(2);
  time.start(s, taskId); advance(7000); id = time.getSnapshot().timer!.id; const crossing = time.done(s, id, signal()); runtime.setWorkspace("studio-a-two"); await expect(crossing).rejects.toMatchObject({ name: "AbortError" }); expect(time.getSnapshot().timer).toBeNull(); runtime.setSession(null); runtime.setSession("preview-a"); s = scope(); time.start(s, taskId); advance(7000); await time.done(s, time.getSnapshot().timer!.id, signal()); runtime.setSession(null); runtime.setSession("preview-a"); expect(projects.current(scope(), projectId)!.timeEntries).toHaveLength(3); runtime.reset(); runtime.setSession("preview-a"); expect(projects.current(scope(), projectId)!.timeEntries).toHaveLength(2);
});
// 기능 : 보관·삭제는 미저장 실행을 무효화하고 기존 시간과 금액은 그대로 유지한다.
it("G32 invalidates an archived active task while preserving historical time", async () => {
  const { time, tasks, projects, scope, advance } = setupTime(); const s = scope(); const original = projects.current(s, projectId)!.timeEntries; time.start(s, taskId); advance(7000); await tasks.remove(s, taskId, 0, "archive", signal()); expect(time.getSnapshot().timer).toBeNull(); expect(projects.current(s, projectId)!.timeEntries).toEqual(original); expect(() => time.start(s, taskId)).toThrow("unavailable");
});
// 기능 : 접근 제한과 교차 작업공간 ID를 화면 밖 호출에서도 차단한다.
it("G32 denies unauthorized timer mutations and cross-workspace relations", async () => {
  const { time, scope, runtime } = setupTime(); const s = scope(); time.setScenario("denied"); expect(() => time.start(s, taskId)).toThrow("unavailable"); time.setScenario("normal"); runtime.setWorkspace("studio-a-two"); expect(() => time.start(s, taskId)).toThrow("scope"); expect(() => time.start(scope(), taskId)).toThrow("unavailable");
});
// 기능 : 수동 입력의 정수 시간·분·초 경계를 검증한다.
it("G33 rejects invalid units without normalizing and accepts long and one-second entries", () => {
  expect(manualSeconds({ hours: "24", minutes: "59", seconds: "59" })).toBe(89999);
  expect(manualSeconds({ hours: "", minutes: "", seconds: "1" })).toBe(1);
  for (const fields of [{ hours: "0", minutes: "0", seconds: "0" }, { hours: "-1", minutes: "0", seconds: "0" }, { hours: "1.5", minutes: "0", seconds: "0" }, { hours: "1", minutes: "60", seconds: "0" }, { hours: "10000", minutes: "0", seconds: "0" }, { hours: "1", minutes: "0", seconds: "60" }]) expect(() => manualSeconds(fields)).toThrow();
});
// 기능 : 실제 프로젝트·작업 ID의 수동 입력 초안을 구성한다.
function manualDraft(): ManualTimeDraft { return { projectId, taskId, memberId: "studio-a:member-owner", day: "2024-02-06", rate: "20", note: "수동 메모", hours: "01", minutes: "00", seconds: "00", withoutTimer: true }; }
// 기능 : 실행 중 수동 기록의 멱등 저장·의도적 추가·동명 ID 분리와 금액 보존을 확인한다.
it("G33 adds independent manual entries once per intent without changing the running timer", async () => {
  const { time, projects, scope, advance } = setupTime(); const s = scope(); const original = projects.current(s, projectId)!; time.start(s, taskId); advance(7000); const running = structuredClone(time.getSnapshot().timer);
  const [first, duplicate] = await Promise.all([time.manual(s, manualDraft(), "one", signal()), time.manual(s, manualDraft(), "one", signal())]); expect(first).toEqual(duplicate); expect(first).toMatchObject({ seconds: 3600, amountMinor: 2000, note: "수동 메모", taskId, source: "manual" }); expect(time.getSnapshot().timer).toEqual(running);
  await expect(time.manual(s, { ...manualDraft(), hours: "2" }, "one", signal())).rejects.toThrow("already");
  const next = await time.manual(s, { ...manualDraft(), taskId: "studio-a:task-initial-chat-1", hours: "0", seconds: "7" }, "two", signal()); expect(first.id).not.toBe(next.id); const project = projects.current(s, projectId)!; expect(project.timeEntries.slice(2)).toEqual(original.timeEntries); expect(project.money).toEqual(original.money); expect(project.timeEntries.filter(row => row.taskId === taskId)).toHaveLength(2); expect(project.timeEntries.filter(row => row.taskId.endsWith("-1"))).toHaveLength(2);
});
// 기능 : 저장 실패·취소·화면 문맥 이탈은 행을 남기지 않고 재시도만 성공시키는지 확인한다.
it("G33 keeps failure drafts, cancels late saves and rejects out-of-scope IDs", async () => {
  const { time, projects, scope, runtime } = setupTime(); const s = scope(); time.setScenario("write-error"); await expect(time.manual(s, manualDraft(), "retry", signal())).rejects.toThrow("preserved"); expect(projects.current(s, projectId)!.timeEntries).toHaveLength(2); await time.manual(s, manualDraft(), "retry", signal()); expect(projects.current(s, projectId)!.timeEntries).toHaveLength(3);
  const controller = new AbortController(); const cancelled = time.manual(s, manualDraft(), "cancel", controller.signal); controller.abort(); await expect(cancelled).rejects.toMatchObject({ name: "AbortError" });
  for (const change of [{ projectId: "other:project" }, { taskId: "other:task" }, { memberId: "other:member" }, { day: "2024-02-30" }, { rate: "-20" }, { withoutTimer: false }]) await expect(time.manual(s, { ...manualDraft(), ...change }, "invalid", signal())).rejects.toThrow();
  const leaving = time.manual(s, manualDraft(), "leave", signal()); runtime.setWorkspace("studio-a-two"); await expect(leaving).rejects.toMatchObject({ name: "AbortError" }); expect(projects.current(scope(), projectId)).toBeNull(); runtime.setWorkspace("studio-a"); expect(projects.current(scope(), projectId)!.timeEntries).toHaveLength(3); time.setScenario("denied"); await expect(time.manual(scope(), manualDraft(), "denied", signal())).rejects.toThrow("unavailable");
});
// 기능 : 소유자의 가입 완료 프로젝트 멤버 대리 입력과 연결되지 않은 일반 계정 거부를 검증한다.
it("G33 accepts an owner delegate only for a joined project member", async () => {
  const { time, team, runtime, scope } = setupTime(); const s = scope(); const invite = await team.invite(s, { email: "time@example.test", role: "Collaborator", projectIds: [projectId] }, signal()); await expect(time.manual(s, { ...manualDraft(), memberId: invite.id }, "pending", signal())).rejects.toThrow("membership"); const member = team.accept(invite, "Time Member"); expect(await time.manual(s, { ...manualDraft(), memberId: member.id }, "delegate", signal())).toMatchObject({ memberId: member.id }); runtime.setSession("preview-b"); await expect(time.manual(scope(), { ...manualDraft(), projectId: "studio-b:team-project-2", taskId: "" }, "foreign", signal())).rejects.toThrow();
});
// 기능 : 타이머/수동 입력의 조회 ID·현재 제목·과거 시간 보존과 문맥 분리를 검증한다.
it("G34 reads canonical timer/manual IDs and preserves historical rows after task changes", async () => {
  const { time, tasks, projects, runtime, scope, advance } = setupTime(); const s = scope(); const original = projects.current(s, projectId)!; time.start(s, taskId); advance(7000); const timer = await time.done(s, time.getSnapshot().timer!.id, signal()); const manual = await time.manual(s, manualDraft(), "manual", signal());
  const task = tasks.current(s, taskId)!; await tasks.edit(s, taskId, task.revision, { ...task, title: "Renamed tracked task" }, signal()); let entries = (await time.read(s, signal())).entries; expect(entries.filter(row => row.id === timer.id || row.id === manual.id).map(row => row.taskTitle)).toEqual(["Renamed tracked task", "Renamed tracked task"]); expect(entries.filter(row => row.taskId.endsWith("-1"))).toHaveLength(1);
  await tasks.complete(s, taskId, 1, true, signal()); await tasks.remove(s, taskId, 2, "archive", signal()); entries = (await time.read(s, signal())).entries; expect(entries).toHaveLength(4); expect(entries.filter(row => row.taskId === taskId).every(row => !row.taskAvailable)).toBe(true); expect(projects.current(s, projectId)!.timeEntries.slice(2)).toEqual(original.timeEntries); expect(projects.current(s, projectId)!.money).toEqual(original.money);
  runtime.setWorkspace("studio-a-two"); expect((await time.read(scope(), signal())).entries.some(row => row.id === timer.id)).toBe(false); await expect(time.read(s, signal())).rejects.toMatchObject({ name: "AbortError" });
});
// 기능 : 목록 전체 빈 상태·조회 실패/재시도·권한 제한·취소를 독립 결과로 확인한다.
it("G34 distinguishes read errors, empty scenarios, denied access and cancellation", async () => {
  const { time, scope } = setupTime(); const s = scope(); time.setScenario("read-error"); await expect(time.read(s, signal())).rejects.toMatchObject({ kind: "read" }); expect((await time.read(s, signal())).entries).toHaveLength(2); time.setScenario("empty"); expect((await time.read(s, signal())).entries).toEqual([]); await expect(time.manual(s, manualDraft(), "empty", signal())).rejects.toThrow("Adding time is currently unavailable."); time.setScenario("denied"); await expect(time.read(s, signal())).rejects.toMatchObject({ kind: "denied" }); time.setScenario("slow"); const controller = new AbortController(); const pending = time.read(s, controller.signal); controller.abort(); await expect(pending).rejects.toMatchObject({ name: "AbortError" });
});
// 기능 : 템플릿 적용부터 시간·담당·하위·댓글·완료·보관/삭제까지 독립 ID와 기존 원본을 검증한다.
it("G32–G34 final journey preserves templates, other applications, client IDs and historical money", async () => {
  const c = setupTime(); const s = c.scope(); const templates = createTemplateStore(c.runtime); const disconnect = templates.connect(); const originalClients = await c.clients.read(s, signal()); const originalProject = c.projects.current(s, projectId)!; const originalTask = c.tasks.current(s, taskId)!;
  const template = await templates.create(s, "Time journey", "source", signal()); await templates.saveTask(s, template.id, null, 0, { title: "Initial Chat", description: "Template description", files: [{ id: "file", name: "local.png", file: new Blob(["local only"], { type: "image/png" }) }], subtasks: [{ id: "child", title: "Prepare", completed: false }] }, "item", signal()); const source = templates.current(s, template.id)!;
  const first = (await applyTaskTemplate(templates, c.projects, c.tasks, s, template.id, projectId, "first", signal()))[0]!; const second = (await applyTaskTemplate(templates, c.projects, c.tasks, s, template.id, projectId, "second", signal()))[0]!; const other = (await applyTaskTemplate(templates, c.projects, c.tasks, s, template.id, "studio-a:team-project-1", "other", signal()))[0]!;
  c.time.start(s, first.id); c.advance(2500); c.time.pause(s); c.advance(3000); c.time.resume(s); c.advance(4500); const timerId = c.time.getSnapshot().timer!.id; const tracked = await c.time.done(s, timerId, signal()); expect(await c.time.done(s, timerId, signal())).toEqual(tracked);
  c.time.setScenario("write-error"); const input = { ...manualDraft(), taskId: first.id }; await expect(c.time.manual(s, input, "manual-first", signal())).rejects.toThrow("preserved"); const manual = await c.time.manual(s, input, "manual-first", signal()); expect(await c.time.manual(s, input, "manual-first", signal())).toEqual(manual); const secondTime = await c.time.manual(s, { ...input, taskId: second.id, hours: "0", seconds: "7" }, "manual-second", signal());
  let record = c.tasks.current(s, first.id)!; await c.tasks.edit(s, first.id, record.revision, { ...record, title: "Tracked task changed", assigneeId: "studio-a:member-owner" }, signal()); await c.tasks.editSubtask(s, first.id, record.subtasks[0]!.id, 0, { completed: true, assigneeId: "studio-a:member-owner" }, signal()); await c.tasks.addComment(s, first.id, "Time complete", "comment", signal()); record = c.tasks.current(s, first.id)!; expect(record.activities.some(activity => activity.kind === "assignment")).toBe(true); expect(record.activities.some(activity => activity.kind === "comment")).toBe(true); await c.tasks.complete(s, first.id, record.revision, true, signal());
  const rows = (await c.time.read(s, signal())).entries; const firstRows = rows.filter(row => row.taskId === first.id); expect(new Set(firstRows.map(row => row.id))).toEqual(new Set([tracked.id, manual.id])); expect(timeTotals(firstRows)).toMatchObject({ seconds: 3607, amountMinor: 2004 }); expect(c.tasks.current(s, second.id)).toEqual(second); expect(c.tasks.current(s, other.id)).toEqual(other); expect(templates.current(s, template.id)).toEqual(source); expect(c.tasks.current(s, taskId)).toEqual(originalTask);
  record = c.tasks.current(s, first.id)!; await c.tasks.remove(s, first.id, record.revision, "archive", signal()); await c.tasks.remove(s, second.id, second.revision, "delete", signal()); const historical = (await c.time.read(s, signal())).entries; for (const id of [tracked.id, manual.id, secondTime.id]) expect(historical.find(row => row.id === id)).toMatchObject({ projectId, taskAvailable: false }); expect(templates.current(s, template.id)).toEqual(source); expect(c.tasks.current(s, other.id)).toEqual(other); expect(await c.clients.read(s, signal())).toEqual(originalClients);
  const project = c.projects.current(s, projectId)!; expect(project.clientId).toBe(originalProject.clientId); expect(project.money).toEqual(originalProject.money); expect(project.settings).toEqual(originalProject.settings); for (const entry of originalProject.timeEntries) expect(project.timeEntries.find(row => row.id === entry.id)).toEqual(entry); expect(timeTotals(filterTime(historical, timeFilters(new URLSearchParams("tab=insights"))))).toMatchObject({ seconds: 7214, amountMinor: 4008 }); disconnect();
}, 15000);
// 기능 : 초대 멤버의 기록·대리 입력·배정 밖 ID와 저장 도중 접근 해제를 검증한다.
it("G32–G34 final journey enforces joined invitation identity and aborts revoked access", async () => {
  const c = setupTime(); const owner = c.runtime.getSnapshot().session!; const invitation = await c.team.invite(c.scope(), { email: "member-time@example.test", role: "Collaborator", projectIds: [projectId] }, signal()); const member = c.team.accept(invitation, "Time Member"); c.runtime.openSession({ ...owner, role: "member", memberships: { "studio-a": { role: "member", invitation: { teamRowId: member.id, role: "Collaborator", projectIds: [projectId], allProjects: false } } } }); const s = c.scope();
  c.time.start(s, taskId); c.advance(7000); expect(await c.time.done(s, c.time.getSnapshot().timer!.id, signal())).toMatchObject({ memberId: member.id, seconds: 7 }); const draft = { ...manualDraft(), memberId: member.id }; await c.time.manual(s, draft, "own", signal()); await expect(c.time.manual(s, manualDraft(), "delegate", signal())).rejects.toThrow("membership"); await expect(c.time.manual(s, { ...draft, projectId: "studio-a:team-project-1", taskId: "" }, "outside", signal())).rejects.toThrow("project");
  expect((await c.time.read(s, signal())).entries.every(row => row.projectId === projectId)).toBe(true); c.time.setScenario("slow"); const pending = c.time.manual(s, draft, "revoked", signal()); c.runtime.openSession(owner); await expect(pending).rejects.toMatchObject({ name: "AbortError" }); expect(c.projects.current(c.scope(), projectId)!.timeEntries).toHaveLength(4);
});
