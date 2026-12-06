import { act } from 'react';
import { beforeEach, expect, it, vi } from 'vitest';
import { setupPreviewApp } from '@/test/preview-app';
import * as invoices from '@/features/invoices';
import { router } from './router';
const factory = invoices.createInvoiceStore;
let store: ReturnType<typeof factory>;
// 기능 : 실제 StrictMode 앱이 소비한 저장소의 호출과 저장 결과를 관찰한다.
beforeEach(() => { vi.spyOn(invoices, 'createInvoiceStore').mockImplementation((...args) => { const value = factory(...args), read = value.read; vi.spyOn(value, 'read').mockImplementation((...input) => { store = value; return read(...input); }); return value; }); });
const app = setupPreviewApp('/app/invoices?create=invoice&outside=keep#delivery', true);
// 기능 : 렌더 전 연속 입력과 정리 전 이전 이벤트를 재현한다.
function handler(node: HTMLElement, name = 'onClick') { const key = Object.keys(node).find(key => key.startsWith('__reactProps'))!; return (node as unknown as Record<string, Record<string, (event?: unknown) => void>>)[key]![name]!; }
// 기능 : 현재 표시된 사용자 제어를 선택한다.
function button(text: string) { const node = [...document.querySelectorAll<HTMLButtonElement>('button')].find(node => node.textContent?.trim() === text); if (!node) throw new Error(`Missing ${text}`); return node; }
// 기능 : 저장된 양수 단일 문서와 수신자 입력을 준비한다.
async function ready() { await app.waitFor(() => expect(document.querySelector('.invoice-create-dialog form')).not.toBeNull()); await act(async () => button('Create Invoice').click()); await app.waitFor(() => expect(document.querySelector('.invoice-document')).not.toBeNull()); await act(async () => button('+ Add New Row').click()); await app.input('[aria-label="Item 1 name"]', 'Work'); await app.input('[aria-label="Item 1 price"]', '50'); await act(async () => button('Save Changes').click()); await app.waitFor(() => expect(button('Send Now').disabled).toBe(false)); await act(async () => button('Send Now').click()); await app.waitFor(() => expect(document.querySelector('[aria-label="Invoice recipient"]')).not.toBeNull()); }
// 기능 : 현재 발송 단계의 제출 의도를 호출한다.
function submit() { return handler(app.element('.invoice-delivery-dialog form'), 'onSubmit'); }
// 기능 : 최신 입력을 확인 단계에 고정하고 같은 렌더의 두 번째 제출은 저장으로 진행하지 않는다.
it('G61 preserves consecutive compose inputs and consumes each stage once', async () => {
  await ready(); const deliver = vi.spyOn(store, 'deliver'), send = submit(); const subject = handler(app.element('[aria-label="Invoice email subject"]'), 'onChange'), message = handler(app.element('[aria-label="Invoice email message"]'), 'onChange');
  await act(async () => { subject({ target: { value: 'Latest subject' } }); message({ target: { value: '한글\nLatest message' } }); send({ preventDefault() {} }); send({ preventDefault() {} }); });
  expect(document.querySelector('.invoice-delivery-dialog')?.textContent).toContain('Latest subject'); expect(document.querySelector('.invoice-delivery-dialog')?.textContent).toContain('Latest message'); expect(deliver).not.toHaveBeenCalled();
  const confirm = submit(); await act(async () => { confirm({ preventDefault() {} }); confirm({ preventDefault() {} }); }); expect(deliver).toHaveBeenCalledTimes(1); expect(deliver.mock.calls[0]![3]).toMatchObject({ subject: 'Latest subject', message: '한글\nLatest message' });
});
// 기능 : 이전 모달/실제 이력의 제출과 닫기는 새 모달을 변경하지 않는다.
it('G61 rejects callbacks after close, reopen and actual router change', async () => {
  await ready(); const old = submit(), close = handler(app.element('.invoice-delivery-dialog [aria-label="Close dialog"]')), deliver = vi.spyOn(store, 'deliver');
  await act(async () => { close(); old({ preventDefault() {} }); }); expect(document.querySelector('.invoice-delivery-dialog')).toBeNull();
  await act(async () => button('Send Now').click()); await app.waitFor(() => expect(document.querySelector('[aria-label="Invoice recipient"]')).not.toBeNull()); await act(async () => close()); expect(document.querySelector('.invoice-delivery-dialog')).not.toBeNull();
  const stale = submit(); await act(async () => { void router.navigate(router.state.location.pathname + '?outside=new#next'); stale({ preventDefault() {} }); }); expect(deliver).not.toHaveBeenCalled();
});
// 기능 : IME 종료/229 제출은 확인이나 저장으로 진행하지 않는다.
it('G61 guards composition end and keyCode229', async () => {
  await ready(); const form = app.element('.invoice-delivery-dialog form'); await act(async () => { handler(form, 'onCompositionStart')(); handler(form, 'onCompositionEnd')(); submit()({ preventDefault() {} }); }); expect(document.querySelector('[aria-label="Invoice recipient"]')).not.toBeNull();
  await act(async () => { handler(form, 'onKeyDown')({ key: 'Enter', keyCode: 229, nativeEvent: {}, preventDefault() {} }); submit()({ preventDefault() {} }); }); expect(document.querySelector('[aria-label="Invoice recipient"]')).not.toBeNull();
});
// 기능 : 명시 해제는 기본 연락처로 대체하지 않고 입력 단계에서 오류와 초점을 연결한다.
it('G61 preserves an empty recipient selection and focuses the invalid input', async () => {
  await ready(); await act(async () => handler(app.element('[aria-label="Invoice recipient"]'), 'onChange')({ target: { value: '' } })); await act(async () => submit()({ preventDefault() {} }));
  const field = app.element<HTMLSelectElement>('[aria-label="Invoice recipient"]'); expect(field.value).toBe(''); expect(field.getAttribute('aria-invalid')).toBe('true'); expect(document.activeElement).toBe(field);
});
// 기능 : 실패 후 Back/같은 연락처 재선택은 최초 입력·revision·의도를 유지한다.
it('G61 retries the first delivery intent after Back and unchanged contact', async () => {
  await ready(); const original = store.deliver; const deliver = vi.spyOn(store, 'deliver').mockRejectedValueOnce(new Error('delivery failed')).mockImplementation(original);
  await act(async () => submit()({ preventDefault() {} })); await act(async () => submit()({ preventDefault() {} })); await app.waitFor(() => expect(document.body.textContent).toContain('delivery failed'));
  await act(async () => button('Back').click()); const field = app.element<HTMLSelectElement>('[aria-label="Invoice recipient"]'); await app.choose('[aria-label="Invoice recipient"]', field.value);
  await act(async () => submit()({ preventDefault() {} })); await act(async () => submit()({ preventDefault() {} })); await app.waitFor(() => expect(document.querySelector('.invoice-delivery-dialog')).toBeNull());
  expect(deliver).toHaveBeenCalledTimes(2); expect(deliver.mock.calls[1]!.slice(1,5)).toEqual(deliver.mock.calls[0]!.slice(1,5)); await app.waitFor(() => expect(document.querySelectorAll('[data-delivery-id]')).toHaveLength(1));
});
// 기능 : 실패한 연락처 조회만 재시도하고 늦은 결과는 외부 초점을 유지한다.
it('G61 retries only current failed choices and preserves external focus', async () => {
  await ready(); await app.click('.invoice-delivery-dialog [aria-label="Close dialog"]'); const original = store.choices, choices = vi.spyOn(store, 'choices').mockRejectedValue(new Error('contacts unavailable'));
  await act(async () => button('Send Now').click()); await app.waitFor(() => expect(document.body.textContent).toContain('contacts unavailable')); const retry = handler(button('Retry recipients')); choices.mockImplementation(original);
  button('Retry recipients').focus(); await act(async () => { retry(); retry(); }); const outside = app.element<HTMLAnchorElement>('a[href="/app/tasks"]'); outside.focus(); await app.waitFor(() => expect(document.querySelector('[aria-label="Invoice recipient"]')).not.toBeNull()); expect(document.activeElement).toBe(outside);
  const count = choices.mock.calls.length; await act(async () => retry()); expect(choices).toHaveBeenCalledTimes(count);
});
// 기능 : 확정 발송 뒤 조회 장애는 문서 재조회로만 복구하며 delivery를 다시 만들지 않는다.
it('G61 retains committed delivery through a following read failure', async () => {
  await ready(); const originalRead = vi.mocked(store.read).getMockImplementation()!, original = store.deliver;
  const deliver = vi.spyOn(store, 'deliver').mockImplementation(async (...args) => { vi.mocked(store.read).mockRejectedValue(new Error('saved delivery read unavailable')); return original(...args); });
  await act(async () => submit()({ preventDefault() {} })); await act(async () => submit()({ preventDefault() {} })); await app.waitFor(() => expect(document.body.textContent).toContain('saved delivery read unavailable'));
  const saved = await deliver.mock.results[0]!.value; vi.mocked(store.read).mockImplementation(originalRead); await act(async () => button('Retry invoice').click()); await app.waitFor(() => expect(document.querySelector('[data-delivery-id]')?.getAttribute('data-delivery-id')).toBe(saved.deliveries[0].id)); expect(deliver).toHaveBeenCalledTimes(1);
});
// 기능 : 조회 시작·범위 변경 직후 이전 진입/저장과 비동기 오류의 초점 탈취를 차단한다.
it('G61 blocks old controls during refetch and preserves external save-error focus', async () => {
  await ready(); await act(async () => submit()({ preventDefault() {} })); let reject!: (reason: Error) => void; vi.spyOn(store, 'deliver').mockImplementation(() => new Promise((_, no) => { reject = no; }));
  const confirm = submit(); await act(async () => { confirm({ preventDefault() {} }); }); const outside = app.element<HTMLAnchorElement>('a[href="/app/tasks"]'); outside.focus(); await act(async () => reject(new Error('late failure'))); expect(document.activeElement).toBe(outside);
  const old = submit(); await act(async () => { store.setScenario('normal'); old({ preventDefault() {} }); }); expect(store.deliver).toHaveBeenCalledTimes(1); expect(document.querySelector('.invoice-delivery-dialog')).toBeNull();
});
// 기능 : Back의 직접 실행도 모달 밖으로 옮긴 초점을 빼앗지 않는다.
it('G61 preserves already external focus on confirmation Back', async () => {
  await ready(); await act(async () => submit()({ preventDefault() {} })); const outside = app.element<HTMLAnchorElement>('a[href="/app/tasks"]'); outside.focus(); await act(async () => button('Back').click()); expect(document.activeElement).toBe(outside);
});
// 기능 : 확정 발송 후 재조회 중 사라진 확인 초점을 같은 방문의 실제 진입점으로 복구한다.
it('G61 restores delivery focus after committed readback', async () => {
  await ready(); await app.click('.invoice-delivery-dialog [aria-label="Close dialog"]'); await act(async () => { button('Send Now').focus(); button('Send Now').click(); }); await app.waitFor(() => expect(document.querySelector('[aria-label="Invoice recipient"]')).not.toBeNull()); await act(async () => button('Review delivery').click());
  const originalRead = vi.mocked(store.read).getMockImplementation()!; let release!: () => void; const hold = new Promise<void>(resolve => { release = resolve; }); vi.mocked(store.read).mockImplementation(async (...args) => { await hold; return originalRead(...args); });
  await act(async () => { button('Confirm local send').focus(); button('Confirm local send').click(); }); await app.waitFor(() => expect(document.querySelector('.invoice-delivery-dialog')).toBeNull()); await act(async () => release()); await app.waitFor(() => expect(button('Send Again').disabled).toBe(false)); expect(document.activeElement === button('Send Again')).toBe(true);
});

// 기능 : 확정 뒤 조회가 진행되어도 외부 초점과 새 이력은 이전 복귀 예약보다 우선한다.
it.each(['external', 'new-history'])('G61 discards pending return focus for %s', async boundary => {
  await ready(); await act(async () => button('Review delivery').click()); const originalRead = vi.mocked(store.read).getMockImplementation()!; let release!: () => void; const hold = new Promise<void>(resolve => { release = resolve; }); vi.mocked(store.read).mockImplementation(async (...args) => { await hold; return originalRead(...args); });
  await act(async () => { button('Confirm local send').focus(); button('Confirm local send').click(); }); await app.waitFor(() => expect(document.querySelector('.invoice-delivery-dialog')).toBeNull());
  if (boundary === 'new-history') await act(async () => { await router.navigate(router.state.location.pathname + router.state.location.search + router.state.location.hash); });
  const outside = app.element<HTMLAnchorElement>('a[href="/app/tasks"]'); outside.focus(); await act(async () => release()); await app.waitFor(() => expect(app.element<HTMLButtonElement>('[aria-label="Invoice actions"]').disabled).toBe(false)); expect(document.activeElement === outside).toBe(true);
});

// 기능 : 정상 재조회 중 오류 닫기도 실제 달력 진입점의 복귀 초점을 보존한다.
it('G61 restores dismissed calendar error focus across a normal refetch', async () => {
  await ready(); await app.click('.invoice-delivery-dialog [aria-label="Close dialog"]'); await app.click('[aria-label="Schedule to send automatically"]'); const scope = vi.mocked(store.read).mock.calls.at(-1)![0]; let data!: Awaited<ReturnType<typeof store.read>>; await act(async () => { data = await store.read(scope, new AbortController().signal); });
  app.element<HTMLButtonElement>('[aria-label="Dismiss delivery error"]').focus(); const original = vi.mocked(store.read).getMockImplementation()!; let release!: () => void; const hold = new Promise<void>(resolve => { release = resolve; }); vi.mocked(store.read).mockImplementation(async (...args) => { await hold; return original(...args); });
  await act(async () => { await store.savePresentation(scope, data.presentation, 'error-publish', new AbortController().signal); }); await app.click('[aria-label="Dismiss delivery error"]'); await act(async () => release()); await app.waitFor(() => expect(app.element<HTMLButtonElement>('[aria-label="Schedule to send automatically"]').disabled).toBe(false)); expect(document.activeElement?.getAttribute('aria-label')).toBe('Schedule to send automatically');
});
