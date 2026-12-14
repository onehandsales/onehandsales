import { act } from "react";
import { expect, it } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "./router";
const app = setupPreviewApp("/app/tasks");
// 기능 : 언어 전환 중에도 범위를 벗어난 시간 입력과 오류가 같은 필드를 가리키는지 확인한다.
it("keeps the manual validation issue attached to seconds after a language change", async () => {
  await app.navigate("/app/tasks?task=studio-a%3Atask-initial-chat-2");
  await app.click('[aria-label="Recorded task time"]');
  await app.click('[aria-label="Add time entry"]');
  const duration = '.manual-time-dialog [name="seconds"]';
  await app.input(duration, "60");
  await app.click('.manual-time-dialog [type="submit"]');
  await app.waitFor(() => {
    expect(app.element(".manual-time-error").textContent).toContain("Enter SEC");
    expect(document.activeElement).toBe(app.element(duration));
  });
  await app.choose(".manual-time-dialog .language-selector select", "ja");
  const seconds = app.element<HTMLInputElement>(duration);
  expect(seconds.value).toBe("60");
  expect(seconds.getAttribute("aria-label")).toBe("秒");
  expect(seconds.getAttribute("aria-invalid")).toBe("true");
  expect(app.element(".manual-time-error").textContent).toContain("秒は0〜59");
});

// 기능 : 같은 프로젝트 재선택 후에도 작업·멤버·요율을 보존하고 저장된 ID와 금액을 재조회한다.
it("G33 preserves manual fields and saved task identity when reselecting the current project", async () => {
  await app.navigate('/app/tasks?task=studio-a%3Atask-initial-chat-2'); await app.settle();
  await app.click('[aria-label="Recorded task time"]'); await app.click('[aria-label="Add time entry"]'); await app.settle();
  await app.input('[aria-label="HR"]', '1'); await app.input('[aria-label="Hourly Rate"]', '50');
  const projectInput = '.manual-time-fields>.time-picker input';
  const member = app.element<HTMLInputElement>('.manual-time-columns .time-picker:nth-child(2) input').value;
  await app.click(projectInput); await app.click('.manual-time-fields>.time-picker [aria-selected="true"]');
  expect(app.element<HTMLInputElement>('.manual-time-columns .time-picker:first-child input').value).toBe('Initial Chat');
  expect(app.element<HTMLInputElement>('.manual-time-columns .time-picker:nth-child(2) input').value).toBe(member);
  expect(app.element<HTMLInputElement>('[aria-label="Hourly Rate"]').value).toBe('50');
  expect(app.element(projectInput).getAttribute('aria-expanded')).toBe('false'); expect(document.activeElement).toBe(app.element(projectInput));
  await app.click('.manual-time-dialog [type="submit"]'); await app.settle();
  await app.navigate('/app/time-tracking'); await app.settle();
  const row = app.element('[data-time-entry-id*="time-manual"]'); const id = row.dataset.timeEntryId;
  expect(row.dataset.projectId).toBe('studio-a:team-project-2'); expect(row.dataset.taskId).toBe('studio-a:task-initial-chat-2');
  expect(row.querySelector('td:nth-child(3)')?.textContent).toBe('$50.00'); expect(row.querySelector('td:nth-child(5)')?.textContent).toBe('01:00:00');
  await app.click('[data-time-entry-id*="time-manual"] td:first-child a'); await app.settle(); await app.click('[aria-label="Recorded task time"]');
  expect(app.element(`.task-time-records [data-time-entry-id="${id}"]`).textContent).toContain('01:00:00');
});
// 기능 : 다른 프로젝트를 선택할 때만 종속 작업·요율을 초기화하고 이전 작업으로 저장하지 않는다.
it("G33 resets dependent fields when choosing a different project", async () => {
  await app.navigate('/app/tasks?task=studio-a%3Atask-initial-chat-2'); await app.settle();
  await app.click('[aria-label="Recorded task time"]'); await app.click('[aria-label="Add time entry"]'); await app.settle();
  await app.input('[aria-label="Hourly Rate"]', '50'); await app.click('.manual-time-fields>.time-picker input');
  await app.click('.manual-time-fields>.time-picker [role="option"]:first-child');
  expect(app.element<HTMLInputElement>('.manual-time-fields>.time-picker input').value).toBe('Consulting Project');
  expect(app.element<HTMLInputElement>('.manual-time-columns .time-picker:first-child input').value).toBe('');
  expect(app.element<HTMLInputElement>('[aria-label="Hourly Rate"]').value).toBe('');
});
// 기능 : 작업 진입부터 실패·재시도·중복 제출·프로젝트 및 작업별 실제 ID 조회까지 확인한다.
it("G33 saves a manual entry to exactly the selected same-name task", async () => {
  await app.navigate("/app/tasks?task=studio-a%3Atask-initial-chat-2&context=keep#time"); await app.settle(); await app.click('[aria-label="Recorded task time"]'); await app.click('[aria-label="Add time entry"]');
  await app.waitFor(() => expect(document.querySelector('.manual-time-fields')).not.toBeNull()); await app.input('[aria-label="HR"]', '1'); await app.input('[aria-label="Hourly Rate"]', '20'); await app.choose('.app-local-tools>.preview-tools:last-child select', 'write-error');
  await app.click('.manual-time-dialog [type="submit"]'); await app.settle(); expect(app.element('.manual-time-error').textContent).toContain('preserved'); expect(document.activeElement).toBe(app.element('.manual-time-error')); expect(app.element<HTMLInputElement>('[aria-label="HR"]').value).toBe('1');
  await app.click('.manual-time-dialog [type="submit"]'); await app.click('.manual-time-dialog [type="submit"]'); await app.settle(); expect(document.querySelector('.manual-time-dialog')).toBeNull(); expect(router.state.location.search).toContain('context=keep'); expect(router.state.location.hash).toBe('#time'); expect(app.element('.time-feedback').textContent).toContain('created');
  await app.navigate('/app/projects/studio-a%3Ateam-project-2?tab=Time+Tracking'); await app.settle(); const record = app.element('[data-time-entry-id*="time-manual"]'); const id = record.dataset.timeEntryId; expect(record.querySelector(".project-member-avatar")?.textContent).toBe("A"); expect(id).toBeTruthy(); expect(document.querySelectorAll('[data-time-entry-id*="time-manual"]')).toHaveLength(1);
  await app.navigate('/app/tasks?task=studio-a%3Atask-initial-chat-2'); await app.settle(); await app.click('[aria-label="Recorded task time"]'); expect(app.element('.task-time-records').querySelector(`[data-time-entry-id="${id}"]`)).not.toBeNull();
  await app.navigate('/app/tasks?task=studio-a%3Atask-initial-chat-1'); await app.settle(); await app.click('[aria-label="Recorded task time"]'); expect(app.element('.task-time-records').querySelector(`[data-time-entry-id="${id}"]`)).toBeNull();
});
// 기능 : 빈 작업에서 취소·재진입과 저장 중 뒤로가기·조합 입력을 검증한다.
it("G33 discards cancelled drafts, blocks IME submit and aborts save on back", async () => {
  await app.navigate('/app/tasks?task=studio-a%3Atask-untitled'); await app.settle(); await app.click('[aria-label="Add time entry"]'); await app.settle(); await app.input('[aria-label="SEC"]', '7'); await app.click('.manual-cancel'); await app.waitFor(() => expect(document.querySelector('.task-dialog')).not.toBeNull()); await app.click('[aria-label="Add time entry"]'); await app.settle(); expect(app.element<HTMLInputElement>('[aria-label="SEC"]').value).toBe('00');
  await app.input('[aria-label="SEC"]', '7'); const field = app.element('[aria-label="SEC"]'); await act(async () => field.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }))); await app.click('.manual-time-dialog [type="submit"]'); await app.settle(); expect(document.querySelector('.manual-time-dialog')).not.toBeNull(); await act(async () => field.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true })));
  await app.choose('.app-local-tools>.preview-tools:last-child select', 'slow'); await app.click('.manual-time-dialog [type="submit"]'); await act(async () => router.navigate(-1)); await app.settle(1650); expect(app.element('[aria-label="Add time entry"]').textContent).toContain('No hours');
  await app.navigate('/app/projects/studio-a%3Ateam-project-2?tab=Time+Tracking'); await app.settle(); expect(document.querySelector('[data-time-entry-id*="time-manual"]')).toBeNull();
});
// 기능 : 원본 요율 예시·작업 선택 해제와 닫힌 선택기의 첫/마지막 방향키 진입을 검증한다.
it("G33 preserves empty rate and task placeholders and opens keyboard options at the correct boundary", async () => {
  await app.navigate('/app/tasks?task=studio-a%3Atask-initial-chat-2'); await app.settle(); await app.click('[aria-label="Recorded task time"]'); await app.click('[aria-label="Add time entry"]'); await app.settle(); expect(app.element<HTMLInputElement>('[aria-label="Hourly Rate"]').value).toBe(''); expect(app.element<HTMLInputElement>('[aria-label="Hourly Rate"]').placeholder).toBe('100.0'); await app.click('[aria-label="Clear task"]'); const task = app.element<HTMLInputElement>('.manual-time-columns .time-picker:first-child input'); expect(task.value).toBe(''); expect(task.placeholder).toBe('Select a task'); expect(document.activeElement).toBe(task);
  const project = app.element<HTMLInputElement>('.manual-time-fields>.time-picker input'); await act(async () => project.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true}))); expect(app.element('.manual-time-fields>.time-picker .is-active')).toBe(app.element('.manual-time-fields>.time-picker [role="option"]:first-child')); await act(async () => project.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))); expect(document.querySelector('.manual-time-dialog')).not.toBeNull(); await act(async () => project.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowUp',bubbles:true}))); expect(app.element('.manual-time-fields>.time-picker .is-active')).toBe(app.element('.manual-time-fields>.time-picker [role="option"]:last-child'));
});
