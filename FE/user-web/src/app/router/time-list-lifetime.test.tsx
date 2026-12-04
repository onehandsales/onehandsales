import { act } from 'react';
import { expect, it } from 'vitest';
import { setupPreviewApp } from '@/test/preview-app';
import { router } from './router';

const app = setupPreviewApp('/app/time-tracking?context=keep#rows', true);
// 기능 : 제거된 제어의 실제 React 이벤트를 보관해 정리 전후의 수명을 검사한다.
function props(node: HTMLElement): Record<string, (event?: unknown) => void> { const key = Object.keys(node).find(value => value.startsWith('__reactProps$'))!; return (node as unknown as Record<string, Record<string, (event?: unknown) => void>>)[key]!; }
// 기능 : 라우터 변경 직후 이전 검색이 새 주소를 덮지 못한다.
it('rejects stale search before navigation cleanup', async () => {
  const change = props(app.element('[aria-label="Search time entries"]')).onChange!;
  await act(async () => { const move = router.navigate('/app/time-tracking?context=next#new'); change({target:{value:'stale'}}); await move; });
  expect(router.state.location.search).toBe('?context=next'); expect(router.state.location.hash).toBe('#new');
});
// 기능 : 이전 필터 취소와 적용은 재열린 창과 주소에 영향을 주지 않는다.
it('isolates closed filter callbacks from the reopened dialog', async () => {
  await app.click('.time-list-toolbar>button:first-of-type'); await app.input('[aria-label="From date"]','2024-02-07');
  const cancel = props(app.element('.time-filters-dialog footer button:first-child')).onClick!;
  const apply = props(app.element('.time-filters-dialog form')).onSubmit!;
  await app.click('.time-filters-dialog footer button:first-child'); await app.click('.time-list-toolbar>button:first-of-type');
  await act(async () => { cancel(); apply({preventDefault(){}}); });
  expect(document.querySelector('.time-filters-dialog')).not.toBeNull(); expect(router.state.location.search).toBe('?context=keep');
});
// 기능 : 연속 조합은 이전 종료를 무효화하며 마지막 확정 검색만 주소에 반영한다.
it('keeps a new composition active after the previous composition ends', async () => {
  const input = app.element<HTMLInputElement>('[aria-label="Search time entries"]');
  await act(async () => { input.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true})); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(input,'한'); input.dispatchEvent(new Event('input',{bubbles:true})); input.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true})); input.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true})); });
  expect(new URLSearchParams(router.state.location.search).has('q')).toBe(false);
  await app.input('[aria-label="Search time entries"]','한글'); expect(new URLSearchParams(router.state.location.search).has('q')).toBe(false);
  await act(async () => input.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true})));
  expect(new URLSearchParams(router.state.location.search).get('q')).toBe('한글');
});
// 기능 : 복구 후 이전 Retry가 정상 조회를 다시 시작하거나 외부 초점을 빼앗지 않는다.
it('rejects recovered retry and preserves deliberately moved focus', async () => {
  await app.choose('.app-local-tools>.preview-tools:last-child select','read-error'); await app.settle();
  const retry = props(app.element('.time-empty button')).onClick!;
  await app.click('.time-empty button'); const outside = app.element('.app-track'); await act(async () => outside.focus()); await app.settle();
  expect(document.activeElement).toBe(outside);
  await act(async () => { retry(); retry(); }); expect(app.element('.time-workspace').textContent).not.toContain('Refreshing');
});
// 기능 : 필터의 같은 구간 편집을 병합하고 조합 종료 직후 적용은 차단한다.
it('merges filter edits and blocks composition-end submission', async () => {
  await app.click('.time-list-toolbar>button:first-of-type');
  const from = props(app.element('[aria-label="From date"]')).onChange!; const to = props(app.element('[aria-label="To date"]')).onChange!;
  await act(async () => { from({target:{value:'2024-02-06'}}); to({target:{value:'2024-02-06'}}); const form=app.element('.time-filters-dialog form'); form.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true})); form.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true})); form.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})); });
  expect(document.querySelector('.time-filters-dialog')).not.toBeNull(); expect(router.state.location.search).not.toContain('from=');
  await app.click('.time-filters-dialog [type=submit]'); expect(router.state.location.search).toContain('from=2024-02-06'); expect(router.state.location.search).toContain('to=2024-02-06'); expect(router.state.location.hash).toBe('#rows');
});
// 기능 : 닫힌 행 안내의 이전 닫기와 이전 방문의 행 버튼을 거부한다.
it('isolates row detail reopen and navigation callbacks', async () => {
  const open=props(app.element('.time-entry-table td:last-child button')).onClick!;
  await app.click('.time-entry-table td:last-child button'); const close=props(app.element('[aria-label="Close dialog"]')).onClick!;
  await app.click('[aria-label="Close dialog"]'); await app.click('.time-entry-table td:last-child button');
  await act(async () => close()); expect(document.querySelector('dialog[open]')).not.toBeNull();
  await app.click('[aria-label="Close dialog"]');
  await act(async () => { const move=router.navigate('/app/time-tracking?context=next'); open(); await move; }); expect(document.querySelector('dialog[open]')).toBeNull();
});
// 기능 : 범위가 바뀐 직후의 검색과 Retry는 새 범위에 주소 변경이나 조회를 만들지 않는다.
it('rejects search and retry immediately after a scenario change', async () => {
  await app.choose('.app-local-tools>.preview-tools:last-child select','read-error'); await app.settle();
  const retry=props(app.element('.time-empty button')).onClick!; const change=props(app.element('[aria-label="Search time entries"]')).onChange!;
  await act(async () => { const field=app.element<HTMLSelectElement>('.app-local-tools>.preview-tools:last-child select');field.value='denied';field.dispatchEvent(new Event('change',{bubbles:true})); retry();change({target:{value:'old'}}); });
  expect(router.state.location.search).toBe('?context=keep');expect(app.element('.time-empty').textContent).toContain('restricted');
});
