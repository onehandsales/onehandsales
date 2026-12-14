import { act } from 'react';
import { expect, it } from 'vitest';
import { setupPreviewApp } from '@/test/preview-app';
import { router } from './router';

const app = setupPreviewApp('/app/time-tracking', true);
// 기능 : 실제 검색 작업에서 수동 기록을 추가하고 같은 출발 정보·시간 ID로 목록과 프로젝트를 왕복한다.
it('preserves search origin and saved time through task, manual entry and project links', async () => {
  const origin='/app/time-tracking?context=clock#origin'; const state={nested:{selection:'kept'}};
  await act(async()=>router.navigate(origin,{state}));
  await app.click('.global-search-trigger'); await app.input('[aria-label="Search OneHand CRM"]','Initial Chat');
  const result='[data-search-kind="Task"][data-search-id="studio-a:task-initial-chat-2"]';
  await app.waitFor(()=>expect(app.element<HTMLButtonElement>(result).disabled).toBe(false)); await app.click(result); await app.settle();
  await app.click('[aria-label="Recorded task time"]'); await app.click('.task-add[aria-label="Add time entry"]'); await app.settle();
  await app.input('[aria-label="SEC"]','7'); await app.input('[aria-label="Hourly Rate"]','20'); await app.click('.manual-time-dialog [type=submit]');
  await app.waitFor(()=>expect(document.querySelector('.manual-time-dialog')).toBeNull());
  const searchReturn=router.state.location.state.searchReturn;
  expect(searchReturn).toMatchObject({pathname:'/app/time-tracking',search:'?context=clock',hash:'#origin',state});
  await app.click('.search-return'); await app.settle();
  expect(router.state.location).toMatchObject({pathname:'/app/time-tracking',search:'?context=clock',hash:'#origin',state});
  const row=app.element('[data-time-entry-id*="time-manual"]'); const id=row.dataset.timeEntryId!;
  expect(row.textContent).toContain('00:00:07'); expect(row.textContent).toContain('$0.04');
  // 기능 : 유효한 검색 복귀가 있는 목록 방문의 프로젝트 링크도 같은 복귀 객체만 인계한다.
  await act(async()=>router.navigate(origin,{state:{searchReturn,unrelatedCreation:'do not copy'}}));
  await app.click(`[data-time-entry-id="${id}"] .time-project-name`); await app.settle();
  expect(router.state.location.pathname).toBe('/app/projects/studio-a%3Ateam-project-2'); expect(router.state.location.state).toEqual({searchReturn});
  expect(app.element(`[data-time-entry-id="${id}"]`).textContent).toContain('00:00:07');
  await app.click('.search-return'); expect(router.state.location).toMatchObject({search:'?context=clock',hash:'#origin',state});
});
