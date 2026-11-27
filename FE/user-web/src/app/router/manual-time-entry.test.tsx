import { act } from "react";
import { expect, it } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "./router";
const app = setupPreviewApp("/app/tasks");
// 기능 : 작업 진입부터 실패·재시도·중복 제출·프로젝트 및 작업별 실제 ID 조회까지 확인한다.
it("G33 saves a manual entry to exactly the selected same-name task", async () => {
  await app.navigate("/app/tasks?task=studio-a%3Atask-initial-chat-2&context=keep#time"); await app.settle(); await app.click('[aria-label="Recorded task time"]'); await app.click('[aria-label="Add time entry"]');
  await app.waitFor(() => expect(document.querySelector('.manual-time-fields')).not.toBeNull()); await app.input('[aria-label="HR"]', '1'); await app.input('[aria-label="Hourly Rate"]', '20'); await app.choose('.app-local-tools>.preview-tools:last-child select', 'write-error');
  await app.click('.manual-time-dialog [type="submit"]'); await app.settle(); expect(app.element('.manual-time-error').textContent).toContain('preserved'); expect(document.activeElement).toBe(app.element('.manual-time-error')); expect(app.element<HTMLInputElement>('[aria-label="HR"]').value).toBe('1');
  await app.click('.manual-time-dialog [type="submit"]'); await app.click('.manual-time-dialog [type="submit"]'); await app.settle(); expect(document.querySelector('.manual-time-dialog')).toBeNull(); expect(router.state.location.search).toContain('context=keep'); expect(router.state.location.hash).toBe('#time'); expect(app.element('.time-feedback').textContent).toContain('created');
  await app.navigate('/app/projects/studio-a%3Ateam-project-2?tab=Time+Tracking'); await app.settle(); const record = app.element('[data-time-entry-id*="time-manual"]'); const id = record.dataset.timeEntryId; expect(id).toBeTruthy(); expect(document.querySelectorAll('[data-time-entry-id*="time-manual"]')).toHaveLength(1);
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
