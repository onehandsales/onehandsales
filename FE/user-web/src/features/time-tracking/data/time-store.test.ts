import { expect, it } from "vitest";
import { createPreviewRuntime } from "@/mocks/create-preview-runtime";
import { createClientStore } from "@/features/clients";
import { createProjectStore } from "@/features/projects";
import { createTeamStore } from "@/features/team";
import { createTaskStore } from "@/features/tasks";
import { createTimeStore } from "./create-time-store";
import { timerSeconds } from "../model/time-types";
import { projectWeekSummary } from "@/features/projects/model/project-settings";
const taskId = "studio-a:task-initial-chat-2"; const projectId = "studio-a:team-project-2";
// 기능 : 제어 가능한 단조 시계와 실제 도메인 저장소로 시간 연결을 검증한다.
export function setupTime() {
  const runtime = createPreviewRuntime(); const clients = createClientStore(runtime); const team = createTeamStore(runtime); const projects = createProjectStore(runtime, clients, team); const tasks = createTaskStore(runtime, projects, team); let clock = 1000; const time = createTimeStore(runtime, projects, tasks, team, () => clock);
  clients.connect(); team.connect(); projects.connect(); team.connectProjects(projects); tasks.connect(); time.connect(); runtime.setSession("preview-a");
  // 기능 : 현재 세션의 문맥으로만 직접 저장소를 호출한다.
  function scope() { const state = runtime.getSnapshot(); return { actorId: state.session!.id, workspaceId: state.workspaceId!, revision: state.revision }; }
  return { runtime, projects, tasks, time, team, scope, advance: (ms: number) => { clock += ms; } };
}
// 기능 : 각 변경 검증에 독립적인 취소 신호를 제공한다.
function signal() { return new AbortController().signal; }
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
