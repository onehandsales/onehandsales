import { act } from 'react';
import { beforeEach, expect, it, vi } from 'vitest';
import { setupPreviewApp } from '@/test/preview-app';
import * as invoices from '@/features/invoices';
import { router } from './router';
const factory = invoices.createInvoiceStore;
let store: ReturnType<typeof factory>;
// 기능 : StrictMode에서 실제 조회에 사용한 저장소의 생성 호출을 관찰한다.
beforeEach(() => { vi.spyOn(invoices, 'createInvoiceStore').mockImplementation((...args) => { const value = factory(...args); const read = value.read; vi.spyOn(value, 'read').mockImplementation((...input) => { store = value; return read(...input); }); return value; }); });
const app = setupPreviewApp('/app/invoices?create=invoice&external=keep#origin', true);
// 기능 : 정리 전 이전 렌더 제어와 렌더 전 연속 입력을 호출한다.
function handler(node: HTMLElement, name = 'onClick') { const key = Object.keys(node).find(key => key.startsWith('__reactProps'))!; return (node as unknown as Record<string, Record<string, (event?: unknown) => void>>)[key]![name]!; }
// 기능 : 생성 선택지의 실제 준비를 기다린다.
async function ready() { await app.waitFor(() => expect(document.querySelector('.invoice-create-dialog form')).not.toBeNull()); }
// 기능 : 현재 폼의 제출을 호출한다.
function submit() { return handler(app.element('.invoice-create-dialog form'), 'onSubmit'); }
// 기능 : 같은 렌더의 연속 입력과 제출이 최신 전체 입력을 한 번 저장하는지 검사한다.
it('G57 keeps consecutive inputs and locks edits before pending render', async () => {
  await ready(); const create = vi.spyOn(store, 'create'); const issued = handler(app.element('[aria-label="Invoice issue date"]'), 'onChange'); const due = handler(app.element('[aria-label="Invoice due date"]'), 'onChange'); const save = submit();
  await act(async () => { issued({ target: { value: '2027-01-02' } }); due({ target: { value: '2027-02-03' } }); save({ preventDefault() {} }); issued({ target: { value: '2028-01-02' } }); save({ preventDefault() {} }); });
  expect(create).toHaveBeenCalledTimes(1); expect(create.mock.calls[0]![1]).toMatchObject({ issued: '2027-01-02', due: '2027-02-03' });
  await app.waitFor(() => expect(document.querySelector('.invoice-document')).not.toBeNull()); expect(router.state.location.search).toContain('external=keep'); expect(router.state.location.hash).toBe('#origin');
});
// 기능 : 조합 종료 직후·229 제출을 막고 새로운 조합은 이전 예약과 분리한다.
it('G57 blocks composition completion and keyCode229 submission', async () => {
  await ready(); const form = app.element('.invoice-create-dialog form'), create = vi.spyOn(store, 'create');
  await act(async () => { handler(form, 'onCompositionStart')(); handler(form, 'onCompositionEnd')(); submit()({ preventDefault() {} }); }); expect(create).not.toHaveBeenCalled();
  await act(async () => { handler(form, 'onKeyDown')({ key: 'Enter', keyCode: 229, nativeEvent: {}, preventDefault() {} }); submit()({ preventDefault() {} }); }); expect(create).not.toHaveBeenCalled();
});
// 기능 : 닫기 직후 제출과 재열기/이력/Reset 뒤 이전 제어는 생성이나 URL 변경을 하지 않는다.
it('G57 rejects closed and replaced creation callbacks immediately', async () => {
  await ready(); const close = handler(app.element('[aria-label="Close dialog"]')), save = submit(), create = vi.spyOn(store, 'create');
  await act(async () => { close(); save({ preventDefault() {} }); }); expect(create).not.toHaveBeenCalled();
  await app.navigate('/app/invoices?create=invoice&external=new#next'); await ready(); await act(async () => close()); expect(document.querySelector('.invoice-create-dialog')).not.toBeNull();
  const older = submit(); await act(async () => { store.setScenario('normal'); older({ preventDefault() {} }); }); await ready(); expect(create).not.toHaveBeenCalled();
  const stale = submit(); await act(async () => { void router.navigate('/app/invoices?create=invoice&external=third'); stale({ preventDefault() {} }); }); await ready(); expect(create).not.toHaveBeenCalled();
});
// 기능 : 잘못된 날짜는 첫 입력과 오류 설명을 연결하며 저장 호출 전에 차단한다.
it('G57 focuses and describes the first invalid date', async () => {
  await ready(); const create = vi.spyOn(store, 'create'); await app.input('[aria-label="Invoice issue date"]', '2027-02-30'); await act(async () => submit()({ preventDefault() {} }));
  const field = app.element('[aria-label="Invoice issue date"]'); expect(document.activeElement).toBe(field); expect(field.getAttribute('aria-invalid')).toBe('true'); expect(field.getAttribute('aria-describedby')).toBeTruthy(); expect(create).not.toHaveBeenCalled();
});

// 기능 : 같은 관계 재선택 후 실패 Retry는 최초 입력/의도를 유지하고 정상 publish를 견딘다.
it('G57 retries the first intent after an unchanged selection', async () => {
  await ready(); await act(async () => store.setScenario('write-error')); await ready(); const create = vi.spyOn(store, 'create');
  await act(async () => submit()({ preventDefault() {} })); await app.waitFor(() => expect(document.body.textContent).toContain('Your inputs are preserved'));
  const client = app.element<HTMLSelectElement>('[aria-label="Invoice client"]'); await app.choose('[aria-label="Invoice client"]', client.value);
  await act(async () => submit()({ preventDefault() {} })); await app.waitFor(() => expect(document.querySelector('.invoice-document')).not.toBeNull());
  expect(create).toHaveBeenCalledTimes(2); expect(create.mock.calls[1]![2]).toBe(create.mock.calls[0]![2]); expect(create.mock.calls[1]![1]).toEqual(create.mock.calls[0]![1]);
});
// 기능 : 실패한 선택지 Retry만 허용하고 복구 뒤 이전 Retry와 늦은 초점 이동을 차단한다.
it('G57 owns choices retry without stealing external focus', async () => {
  await ready(); await app.click('[aria-label="Close dialog"]'); const originalChoices = store.choices; const choices = vi.spyOn(store, 'choices').mockRejectedValue(new Error('choices unavailable'));
  await app.navigate('/app/invoices?create=invoice'); await app.waitFor(() => expect(document.body.textContent).toContain('choices unavailable'));
  const retryButton = [...document.querySelectorAll<HTMLButtonElement>('button')].find(node => node.textContent === 'Retry invoice choices')!; const retry = handler(retryButton);
  choices.mockImplementation(originalChoices); retryButton.focus(); await act(async () => { retry(); retry(); }); const external = app.element<HTMLAnchorElement>('a[href="/app/tasks"]'); external.focus();
  await ready(); expect(document.activeElement).toBe(external); const calls = choices.mock.calls.length; await act(async () => retry()); expect(choices).toHaveBeenCalledTimes(calls);
});
// 기능 : 생성 확정 뒤 목록 조회 장애는 같은 저장 ID 재조회로만 복구하며 재생성하지 않는다.
it('G57 keeps committed creation through a following read failure', async () => {
  await ready(); const originalRead = vi.mocked(store.read).getMockImplementation()!; const original = store.create; const create = vi.spyOn(store, 'create').mockImplementation(async (...args) => { vi.mocked(store.read).mockRejectedValue(new Error('committed read unavailable')); return original(...args); });
  await act(async () => submit()({ preventDefault() {} })); await app.waitFor(() => expect(document.body.textContent).toContain('committed read unavailable'));
  const saved = await create.mock.results[0]!.value; expect(router.state.location.pathname).toContain(encodeURIComponent(saved.id));
  vi.mocked(store.read).mockImplementation(originalRead); const retry = [...document.querySelectorAll<HTMLButtonElement>('button')].find(node => node.textContent === 'Retry invoice')!; await act(async () => retry.click()); await app.waitFor(() => expect(document.querySelector('.invoice-document')).not.toBeNull());
  expect(app.element('.invoice-document').dataset.invoiceId).toBe(saved.id); expect(create).toHaveBeenCalledTimes(1);
});
