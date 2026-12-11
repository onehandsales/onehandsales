import { act } from "react";
import { expect, it } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
const app = setupPreviewApp("/app/tasks");
// 기능 : 키보드로 현재 프로젝트를 다시 선택해도 실행 작업·요율을 유지하며 같은 작업에 저장한다.
it("G32 preserves timer fields and saved task identity when reselecting the current project", async () => {
  await app.navigate('/app/tasks?task=studio-a%3Atask-initial-chat-2'); await app.settle();
  await app.click('[aria-label="Recorded task time"]'); await app.click('[aria-label="Start task timer"]');
  await app.navigate('/app'); await app.click('.app-track'); await app.settle(); await app.input('[aria-label="Rate"]', '50');
  const projectInput = '.time-fields .time-picker:first-of-type input';
  await app.click(projectInput); await app.input(projectInput, 'Design Project with Doe Studio');
  await act(async () => app.element(projectInput).dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })));
  expect(app.element<HTMLInputElement>('.time-fields .time-picker:nth-of-type(2) input').value).toBe('Initial Chat');
  expect(app.element<HTMLInputElement>('[aria-label="Rate"]').value).toBe('50');
  expect(app.element(projectInput).getAttribute('aria-expanded')).toBe('false'); expect(document.activeElement).toBe(app.element(projectInput));
  await app.settle(1100); await app.click('[aria-label="Pause timer"]'); await app.click('.time-done'); await app.settle();
  await app.navigate('/app/time-tracking'); await app.settle();
  const row = app.element('[data-time-entry-id*="time-timer"]'); const id = row.dataset.timeEntryId;
  expect(row.dataset.projectId).toBe('studio-a:team-project-2'); expect(row.dataset.taskId).toBe('studio-a:task-initial-chat-2');
  await app.navigate('/app/projects/studio-a%3Ateam-project-2?tab=Time+Tracking'); await app.settle();
  expect(app.element(`[data-time-entry-id="${id}"] [aria-label="Hourly rate: $50.00"]`)).toBeTruthy();
});
// 기능 : 전역 팝오버 닫기·경로 이동·작업 상세가 동일 실행을 유지하는지 앱 DOM에서 확인한다.
it("G32 shares a running task timer with the global popover across navigation", async () => {
  await app.navigate("/app/tasks?task=studio-a%3Atask-initial-chat-2"); await app.settle(); await app.click('[aria-label="Recorded task time"]'); await app.click('[aria-label="Start task timer"]'); await app.settle(1100);
  expect(app.element(".task-timer output").textContent).toMatch(/00:00:0[1-9]/); await app.navigate("/app"); await app.click(".app-track"); await app.settle(); expect(app.element(".time-clock").textContent).toContain("Active Timer"); await app.click(".app-track"); expect(document.querySelector(".time-popover")).toBeNull();
  await app.navigate("/app/tasks?task=studio-a%3Atask-initial-chat-2"); await app.settle(); await app.click('[aria-label="Recorded task time"]'); await app.click('[aria-label="Pause task timer"]'); const paused = app.element(".task-timer output").textContent; await app.settle(1100); expect(app.element(".task-timer output").textContent).toBe(paused); await app.click(".task-timer button:nth-of-type(2)");
  // 이유 : 타이머 저장과 작업 기록 재조회를 모두 마친 행 수를 검사한다.
  await app.waitFor(() => expect(app.element(".task-time-records").querySelectorAll("[data-time-entry-id]")).toHaveLength(2)); expect(app.element(".task-time-records").textContent).toContain("01:00:00");
});
// 기능 : Escape 초점 복귀와 IME 조합 종료 전 닫기 방지를 별도로 검증한다.
it("G32 returns popover focus on Escape and ignores composing Escape", async () => {
  await app.click(".app-track"); await app.settle(); const control = app.element('[aria-label="Start timer"]'); expect(document.activeElement).toBe(control);
  await act(async () => control.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, isComposing: true }))); expect(document.querySelector(".time-popover")).not.toBeNull();
  await act(async () => control.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))); expect(document.querySelector(".time-popover")).toBeNull(); expect(document.activeElement).toBe(app.element(".app-track"));
});
// 기능 : 전역 선택·요율·실패 재시도에서 입력과 저장 기록 ID를 실제 앱 조회로 확인한다.
it("G32 keeps global timer fields on failure and saves one project-only entry on retry", async () => {
  await app.choose('.app-local-tools>.preview-tools:last-child select', 'write-error'); await app.click('.app-track'); await app.click('[aria-label="Start timer"]'); await app.settle();
  await app.click('.time-picker:first-child input'); await app.click('.time-picker:first-child [role="option"]:nth-child(2)'); await app.input('[aria-label="Rate"]', '20'); await app.settle(1100); await app.click('[aria-label="Pause timer"]'); await app.click('.time-done'); await app.settle(); expect(app.element('.time-error').textContent).toContain('preserved'); expect(app.element<HTMLInputElement>('[aria-label="Rate"]').value).toBe('20');
  await app.click('.time-done'); await app.settle(); const ids = Array.from(app.element('.time-unbilled').querySelectorAll('[data-time-entry-id]')).map(row => row.getAttribute('data-time-entry-id')); expect(ids).toHaveLength(3); expect(new Set(ids).size).toBe(3); expect(ids.some(id => id?.includes('time-timer'))).toBe(true);
});

// 기능 : 기존 시간이 있는 작업으로 돌아와 기록을 열지 않아도 같은 실행을 제어한다.
it("shows a running task timer even when existing records are collapsed", async () => {
  const path = "/app/tasks?task=studio-a%3Atask-initial-chat-2";
  await app.navigate(path);
  await app.settle();
  await app.click('[aria-label="Recorded task time"]');
  await app.click('[aria-label="Start task timer"]');
  await app.navigate("/app");
  await app.navigate(path);
  await app.waitFor(() => expect(document.querySelector('[aria-label="Pause task timer"]')).not.toBeNull());
  expect(document.querySelector(".task-time-records")).toBeNull();
  await app.click('[aria-label="Pause task timer"]');
  expect(app.element('.task-timer [aria-label="Resume task timer"]')).toBeTruthy();
});
