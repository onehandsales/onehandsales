import { act } from "react";
import { expect, it } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "./router";
const app = setupPreviewApp("/app/time-tracking");
// 기능 : 뒤로·앞으로 이동은 필터 초안을 폐기하고 재진입한 창에는 현재 URL 조건만 제공한다.
it("G34 discards open filter drafts across back and forward navigation", async () => {
  await app.navigate('/app/time-tracking?from=2024-02-06&to=2024-02-06&context=keep#rows');
  await app.navigate('/app/time-tracking?from=2024-02-07&to=2024-02-07&context=keep#rows');
  await app.click('.time-list-toolbar>button:first-of-type'); await app.input('[aria-label="From date"]', '2024-02-01');
  await act(async () => router.navigate(-1)); await app.settle();
  expect(document.querySelector('.time-filters-dialog')).toBeNull();
  expect(new URLSearchParams(router.state.location.search).get('from')).toBe('2024-02-06');
  await act(async () => router.navigate(1)); await app.settle(); expect(document.querySelector('.time-filters-dialog')).toBeNull();
  await app.click('.time-list-toolbar>button:first-of-type');
  expect(app.element<HTMLInputElement>('[aria-label="From date"]').value).toBe('2024-02-07');
  await act(async () => router.navigate(-1)); await app.settle(); await app.click('.time-list-toolbar>button:first-of-type');
  expect(app.element<HTMLInputElement>('[aria-label="From date"]').value).toBe('2024-02-06');
  expect(app.element<HTMLInputElement>('[aria-label="To date"]').value).toBe('2024-02-06');
  await app.click('.time-filters-dialog [type="submit"]'); await app.settle();
  expect(app.element('.time-day').textContent).toContain('01:00:07');
  expect(router.state.location.search).toContain('context=keep'); expect(router.state.location.hash).toBe('#rows');
});
// 기능 : 잘못된 시간 탭은 필터 초기화로 복구하되 유효한 Insights 탭과 외부 query·hash는 보존한다.
it("G34 recovers invalid tabs without clearing valid tabs or unrelated URL context", async () => {
  await app.navigate('/app/time-tracking?tab=invalid&q=no-match&context=keep#rows'); await app.settle();
  expect(app.element('.time-empty').textContent).toContain('Choose Time Entries or Insights');
  await app.click('.time-empty button'); await app.settle();
  expect(new URLSearchParams(router.state.location.search).has('tab')).toBe(false);
  expect(new URLSearchParams(router.state.location.search).has('q')).toBe(false);
  expect(document.querySelector('.time-empty[role="alert"]')).toBeNull(); expect(document.querySelectorAll('[data-time-entry-id]')).toHaveLength(2);
  expect(router.state.location.search).toBe('?context=keep'); expect(router.state.location.hash).toBe('#rows');
  await app.navigate('/app/time-tracking?tab=insights&q=no-match&context=keep#rows'); await app.settle();
  await app.click('.time-empty button'); await app.settle();
  expect(new URLSearchParams(router.state.location.search).get('tab')).toBe('insights'); expect(app.element('.time-metrics').textContent).toContain('$20.04');
  expect(router.state.location.search).toContain('context=keep'); expect(router.state.location.hash).toBe('#rows');
});
// 기능 : 같은 제목의 시간 행을 ID로 분리하고 작업 상세에서 돌아올 때 필터/해시를 유지한다.
it("G34 preserves filtered record identity and context through task detail navigation", async () => {
  expect(document.querySelectorAll('.time-entry-table [data-time-entry-id]')).toHaveLength(2); expect(app.element('.time-day').textContent).toContain('01:00:07'); expect(app.element('.time-member').textContent).toBe('A');
  await app.navigate('/app/time-tracking?timeTaskFilter=studio-a%3Atask-initial-chat-1&from=2024-02-06&to=2024-02-06&context=keep#rows'); await app.settle(); expect(document.querySelectorAll('.time-entry-table [data-time-entry-id]')).toHaveLength(1); const id = app.element('[data-time-entry-id]').dataset.timeEntryId;
  await app.click('.time-entry-table td:first-child a'); await app.settle(); expect(router.state.location.search).toContain('task=studio-a%3Atask-initial-chat-1'); await app.click('[aria-label="Recorded task time"]'); expect(app.element('.task-time-records [data-time-entry-id]').dataset.timeEntryId).toBe(id); await app.click('.task-dialog [aria-label="Close dialog"]'); await app.settle(); expect(router.state.location.search).toContain('context=keep'); expect(router.state.location.search).not.toContain('&task='); expect(router.state.location.hash).toBe('#rows'); expect(app.element('[data-time-entry-id]').dataset.timeEntryId).toBe(id);
});
// 기능 : 전체 목록에서 생성한 수동 기록의 ID와 보고서 기간 밖 제외/포함을 확인한다.
it("G34 joins manual entry IDs while excluding February 7 from the source report period", async () => {
  await app.click('.time-toolbar-right .client-primary'); await app.settle(); await app.click('.manual-time-fields>.time-picker input'); await app.click('.manual-time-fields>.time-picker [role="option"]:nth-child(2)'); await app.input('[aria-label="SEC"]','7'); await app.input('[aria-label="Hourly Rate"]','20'); await app.click('.manual-time-dialog [type="submit"]'); await app.settle(700);
  const id = app.element('[data-time-entry-id*="time-manual"]').dataset.timeEntryId; expect(document.querySelectorAll('.time-entry-table [data-time-entry-id]')).toHaveLength(3); await app.click('.time-workspace nav a:last-child'); await app.settle(); expect(app.element('.time-metrics').textContent).toContain('$20.04'); expect(app.element('.time-metrics').textContent).toContain('01:00:07'); expect(document.querySelector(`[data-time-entry-id="${id}"]`)).toBeNull();
  await app.click('.time-list-toolbar>button:first-of-type'); await app.input('[aria-label="To date"]','2024-02-07'); await app.click('.time-filters-dialog [type="submit"]'); await app.settle(); expect(app.element('.time-metrics').textContent).toContain('$20.08'); expect(app.element('.time-metrics').textContent).toContain('01:00:14'); expect(app.element(`[data-time-entry-id="${id}"]`)).toBeTruthy();
});
// 기능 : 조회 오류/재시도 초점·필터 무결과·전체 빈 상태·권한 상태·잘못된 URL을 구분한다.
it("G34 distinguishes empty, no results, read failure, denied and invalid period", async () => {
  await app.input('[aria-label="Search time entries"]','no match'); expect(app.element('.time-empty').textContent).toContain('No matching'); await app.navigate('/app/time-tracking?from=2024-02-07&to=2024-02-06'); expect(app.element('[role="alert"]').textContent).toContain('Start date'); await app.navigate('/app/time-tracking'); await app.choose('.app-local-tools>.preview-tools:last-child select','read-error'); await app.settle(); expect(app.element('.time-empty').textContent).toContain('Unable'); await app.click('.time-empty button'); await app.settle(); expect(document.activeElement).toBe(app.element('.time-workspace h1')); expect(document.querySelectorAll('.time-entry-table [data-time-entry-id]')).toHaveLength(2);
  await app.choose('.app-local-tools>.preview-tools:last-child select','empty'); await app.settle(); expect(app.element('.time-empty').textContent).toContain('No time entries yet'); await app.choose('.app-local-tools>.preview-tools:last-child select','denied'); expect(app.element('.time-empty').textContent).toContain('access restricted'); expect(document.querySelector('[data-time-entry-id]')).toBeNull();
});
// 기능 : 미완성 한글 검색을 확정하지 않고 필터 취소와 이전 준비 URL의 복귀 문맥을 유지한다.
it("G34 defers IME search and preserves cancelled filters and legacy URL context", async () => {
  await app.navigate('/app/pending/time-tracking?context=keep#time'); await app.settle(); expect(router.state.location.pathname).toBe('/app/time-tracking'); expect(router.state.location.hash).toBe('#time'); const field = app.element('[aria-label="Search time entries"]'); await act(async () => field.dispatchEvent(new CompositionEvent('compositionstart',{ bubbles:true }))); await app.input('[aria-label="Search time entries"]','한글'); expect(router.state.location.search).not.toContain('q='); await act(async () => field.dispatchEvent(new CompositionEvent('compositionend',{ bubbles:true }))); expect(new URLSearchParams(router.state.location.search).get('q')).toBe('한글');
  await app.click('.time-list-toolbar>button:first-of-type'); await app.input('[aria-label="From date"]','2024-02-06'); await app.click('.time-filters-dialog footer button:first-child'); await app.settle(); expect(router.state.location.search).not.toContain('from=');
});

// 기능 : 기간 오류를 날짜 입력 둘에 연결하고 오류를 고쳐도 입력 초점을 유지한다.
it("associates a reversed time filter period with both date inputs", async () => {
  await app.click(".time-list-toolbar > button:first-of-type");
  const from = '[aria-label="From date"]';
  const to = '[aria-label="To date"]';
  await app.input(from, "2024-02-08");
  await app.input(to, "2024-02-07");
  await app.click('.time-filters-dialog [type="submit"]');
  const error = app.element(".time-filters-dialog [role=alert]");
  expect(app.element(from).getAttribute("aria-describedby")).toBe(error.id);
  expect(app.element(to).getAttribute("aria-describedby")).toBe(error.id);
  await act(async () => { app.element(from).focus(); });
  await app.input(from, "2024-02-06");
  expect(document.querySelector(".time-filters-dialog [role=alert]")).toBeNull();
  expect(app.element(from).hasAttribute("aria-invalid")).toBe(false);
  expect(document.activeElement).toBe(app.element(from));
});
