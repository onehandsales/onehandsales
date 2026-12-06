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
async function ready() { await app.waitFor(() => expect(document.querySelector('.invoice-create-dialog form')).not.toBeNull()); await act(async () => button('Create Invoice').click()); await app.waitFor(() => expect(document.querySelector('.invoice-document')).not.toBeNull()); await act(async () => button('+ Add New Row').click()); await app.input('[aria-label="Item 1 name"]', 'Work'); await app.input('[aria-label="Item 1 price"]', '50'); await act(async () => button('Save Changes').click()); await app.waitFor(() => expect(button('Send Now').disabled).toBe(false)); await open(); }
// 기능 : 현재 더보기 메뉴에서 수동 입금 폼을 연다.
async function open() { await app.click('[aria-label="Invoice actions"]'); await act(async () => button('Record Payment').click()); await app.waitFor(() => expect(document.querySelector('[aria-label="Payment amount"]')).not.toBeNull()); }
// 기능 : 현재 입금 단계의 제출 의도를 호출한다.
function submit() { return handler(app.element('.invoice-receipt-dialog form'), 'onSubmit'); }
// 기능 : 같은 렌더의 입력은 확인에 누적되고 첫 확인만 하나의 입금을 생성한다.
it('G62 preserves latest payment inputs and locks the confirm stage', async () => {
  await ready(); const record = vi.spyOn(store, 'recordPayment'); const partial = handler(app.element('input[name="payment-size"]:not(:checked)'), 'onChange'), amount = handler(app.element('[aria-label="Payment amount"]'), 'onChange'), note = handler(app.element('[aria-label="Payment note"]'), 'onChange'), review = submit();
  await act(async () => { partial(); amount({ target: { value: '20.00' } }); note({ target: { value: '한글\nLatest note' } }); review({ preventDefault() {} }); review({ preventDefault() {} }); });
  expect(document.querySelector('.invoice-receipt-dialog')?.textContent).toContain('20.00 USD'); expect(document.querySelector('.invoice-receipt-dialog')?.textContent).toContain('Latest note'); expect(record).not.toHaveBeenCalled();
  const confirm = submit(); await act(async () => { confirm({ preventDefault() {} }); partial(); amount({ target: { value: '40' } }); confirm({ preventDefault() {} }); }); expect(record).toHaveBeenCalledTimes(1); expect(record.mock.calls[0]![3]).toMatchObject({ amount: '20.00', note: '한글\nLatest note' });
});
// 기능 : 닫기 직후 이전 제출과 재열기 뒤 이전 Close는 새 입금에 영향을 주지 않는다.
it('G62 rejects closed and replaced receipt callbacks', async () => {
  await ready(); const close = handler(app.element('.invoice-receipt-dialog [aria-label="Close dialog"]')), old = submit(), record = vi.spyOn(store, 'recordPayment');
  await act(async () => { close(); old({ preventDefault() {} }); }); expect(record).not.toHaveBeenCalled(); await open(); await act(async () => close()); expect(document.querySelector('.invoice-receipt-dialog')).not.toBeNull();
  const stale = submit(); await act(async () => { void router.navigate(router.state.location.pathname + '?outside=new'); stale({ preventDefault() {} }); }); expect(record).not.toHaveBeenCalled();
});
// 기능 : 입금의 조합 종료/229 Enter는 확인과 저장을 모두 차단한다.
it('G62 blocks composition completion and keyCode229', async () => {
  await ready(); const form = app.element('.invoice-receipt-dialog form'); await act(async () => { handler(form, 'onCompositionStart')(); handler(form, 'onCompositionEnd')(); submit()({ preventDefault() {} }); }); expect(document.querySelector('[aria-label="Payment amount"]')).not.toBeNull();
  await act(async () => { handler(form, 'onKeyDown')({ key: 'Enter', keyCode: 229, nativeEvent: {}, preventDefault() {} }); submit()({ preventDefault() {} }); }); expect(document.querySelector('[aria-label="Payment amount"]')).not.toBeNull();
});
// 기능 : 잔액 초과/0 오류는 금액 입력과 설명을 연결하고 실제 저장을 막는다.
it('G62 focuses the invalid amount and preserves external close focus', async () => {
  await ready(); await app.click('input[name="payment-size"]:not(:checked)'); await app.input('[aria-label="Payment amount"]', '0'); await act(async () => submit()({ preventDefault() {} }));
  const amount = app.element('[aria-label="Payment amount"]'); expect(document.activeElement).toBe(amount); expect(amount.getAttribute('aria-invalid')).toBe('true'); expect(amount.getAttribute('aria-describedby')).toBeTruthy();
  const outside = app.element<HTMLAnchorElement>('a[href="/app/tasks"]'); outside.focus(); await app.click('.invoice-receipt-dialog [aria-label="Close dialog"]'); expect(document.activeElement).toBe(outside);
});
// 기능 : 실패 후 Back/동일 입력은 첫 의도를 유지하고 숨긴 알림 문구는 저장하지 않는다.
it('G62 retries the first receipt input and excludes hidden notification text', async () => {
  await ready(); await app.click('input[name="payment-size"]:not(:checked)'); await app.input('[aria-label="Payment amount"]', '20');
  const notify = app.element<HTMLInputElement>('.invoice-receipt-dialog input[type="checkbox"]'); await act(async () => notify.click()); await act(async () => handler(app.element('[aria-label="Payment notification message"]'), 'onChange')({ target: { value: 'Hidden draft' } })); await act(async () => notify.click());
  const original = store.recordPayment; const record = vi.spyOn(store, 'recordPayment').mockRejectedValueOnce(new Error('receipt failed')).mockImplementation(original);
  await act(async () => submit()({ preventDefault() {} })); await act(async () => submit()({ preventDefault() {} })); await app.waitFor(() => expect(document.body.textContent).toContain('receipt failed'));
  await act(async () => button('Back').click()); await app.input('[aria-label="Payment amount"]', '20'); await act(async () => submit()({ preventDefault() {} })); await act(async () => submit()({ preventDefault() {} }));
  await app.waitFor(() => expect(document.querySelectorAll('[data-payment-record-id]')).toHaveLength(1)); expect(record.mock.calls[1]!.slice(1,5)).toEqual(record.mock.calls[0]!.slice(1,5)); const saved = await record.mock.results[1]!.value; expect(saved.receipts[0]).toMatchObject({ amountMinor: 2000, notify: false, message: '' });
});
// 기능 : 확정된 receipt는 뒤이은 조회 실패 후 같은 ID로 복구하며 추가 입금을 만들지 않는다.
it('G62 preserves committed receipts across a read failure', async () => {
  await ready(); const originalRead = vi.mocked(store.read).getMockImplementation()!, original = store.recordPayment;
  const record = vi.spyOn(store, 'recordPayment').mockImplementation(async (...args) => { vi.mocked(store.read).mockRejectedValue(new Error('committed receipt read unavailable')); return original(...args); });
  await act(async () => submit()({ preventDefault() {} })); await act(async () => submit()({ preventDefault() {} })); await app.waitFor(() => expect(document.body.textContent).toContain('committed receipt read unavailable'));
  const saved = await record.mock.results[0]!.value; vi.mocked(store.read).mockImplementation(originalRead); await act(async () => button('Retry invoice').click()); await app.waitFor(() => expect(document.querySelector('[data-payment-record-id]')?.getAttribute('data-payment-record-id')).toBe(saved.receipts[0].id)); expect(record).toHaveBeenCalledTimes(1); expect(document.body.textContent).toContain('● Paid');
});
// 기능 : 늦은 입금 오류는 외부 초점을 보존하고 범위 변경 직후 이전 확인을 차단한다.
it('G62 preserves external error focus and rejects replaced scope callbacks', async () => {
  await ready(); await act(async () => submit()({ preventDefault() {} })); let reject!: (reason: Error) => void; const record = vi.spyOn(store, 'recordPayment').mockImplementation(() => new Promise((_, no) => { reject = no; }));
  await act(async () => { submit()({ preventDefault() {} }); }); const outside = app.element<HTMLAnchorElement>('a[href="/app/tasks"]'); outside.focus(); await act(async () => reject(new Error('late receipt error'))); expect(document.activeElement).toBe(outside);
  const stale = submit(); await act(async () => { store.setScenario('normal'); stale({ preventDefault() {} }); }); expect(record).toHaveBeenCalledTimes(1); expect(document.querySelector('.invoice-receipt-dialog')).toBeNull();
});
// 기능 : 이전 메뉴 항목과 확인 Back은 새 열기/단계에 적용되지 않는다.
it('G62 rejects earlier menu and Back callbacks after reopening', async () => {
  await ready(); await app.click('.invoice-receipt-dialog [aria-label="Close dialog"]'); await app.click('[aria-label="Invoice actions"]'); const old = handler(button('Record Payment')); await app.click('[aria-label="Invoice actions"]'); await app.click('[aria-label="Invoice actions"]'); await act(async () => old()); expect(document.querySelector('.invoice-receipt-dialog')).toBeNull();
  await act(async () => button('Record Payment').click()); await act(async () => submit()({ preventDefault() {} })); const back = handler(button('Back')); await act(async () => back()); await act(async () => submit()({ preventDefault() {} })); await act(async () => back()); expect(document.querySelector('[data-receipt-confirm]')).not.toBeNull();
});
// 기능 : 정상 publish 직후 조회 중인 문서에서 이전 메뉴의 입금 진입을 차단한다.
it('G62 blocks a retained menu entry immediately after normal publish', async () => {
  await ready(); await app.click('.invoice-receipt-dialog [aria-label="Close dialog"]'); const scope = vi.mocked(store.read).mock.calls.at(-1)![0]; let data!: Awaited<ReturnType<typeof store.read>>; await act(async () => { data = await store.read(scope, new AbortController().signal); });
  await app.click('[aria-label="Invoice actions"]'); const old = handler(button('Record Payment')); const original = vi.mocked(store.read).getMockImplementation()!; let release!: () => void; const hold = new Promise<void>(resolve => { release = resolve; }); vi.mocked(store.read).mockImplementation(async (...args) => { await hold; return original(...args); });
  await act(async () => { await store.savePresentation(scope, data.presentation, 'publish', new AbortController().signal); old(); }); expect(document.querySelector('.invoice-receipt-dialog')).toBeNull(); expect(button('Record Payment').disabled).toBe(true);
  await act(async () => release()); await app.waitFor(() => expect(button('Record Payment').disabled).toBe(false)); await act(async () => old()); expect(document.querySelector('.invoice-receipt-dialog')).toBeNull(); await act(async () => button('Record Payment').click()); expect(document.querySelector('.invoice-receipt-dialog')).not.toBeNull();
});
// 기능 : 확정 입금 뒤 재조회가 끝나면 실제 메뉴 진입점으로 소유 초점을 돌린다.
it('G62 restores receipt focus after committed readback', async () => {
  await ready(); await act(async () => button('Review payment').click()); const originalRead = vi.mocked(store.read).getMockImplementation()!; let release!: () => void; const hold = new Promise<void>(resolve => { release = resolve; }); vi.mocked(store.read).mockImplementation(async (...args) => { await hold; return originalRead(...args); });
  await act(async () => { button('Confirm local payment').focus(); button('Confirm local payment').click(); }); await app.waitFor(() => expect(document.querySelector('.invoice-receipt-dialog')).toBeNull()); await act(async () => release()); await app.waitFor(() => expect(app.element<HTMLButtonElement>('[aria-label="Invoice actions"]').disabled).toBe(false)); expect(document.activeElement === app.element('[aria-label="Invoice actions"]')).toBe(true);
});

// 기능 : 확정 뒤 조회가 진행되어도 외부 초점과 새 이력은 이전 복귀 예약보다 우선한다.
it.each(['external', 'new-history'])('G62 discards pending return focus for %s', async boundary => {
  await ready(); await act(async () => button('Review payment').click()); const originalRead = vi.mocked(store.read).getMockImplementation()!; let release!: () => void; const hold = new Promise<void>(resolve => { release = resolve; }); vi.mocked(store.read).mockImplementation(async (...args) => { await hold; return originalRead(...args); });
  await act(async () => { button('Confirm local payment').focus(); button('Confirm local payment').click(); }); await app.waitFor(() => expect(document.querySelector('.invoice-receipt-dialog')).toBeNull());
  if (boundary === 'new-history') await act(async () => { await router.navigate(router.state.location.pathname + router.state.location.search + router.state.location.hash); });
  const outside = app.element<HTMLAnchorElement>('a[href="/app/tasks"]'); outside.focus(); await act(async () => release()); await app.waitFor(() => expect(app.element<HTMLButtonElement>('[aria-label="Invoice actions"]').disabled).toBe(false)); expect(document.activeElement === outside).toBe(true);
});

// 기능 : 정상 재조회 중 메뉴 Escape는 유실된 초점을 조회 완료 뒤 현재 진입점으로 복귀한다.
it('G62 restores menu Escape focus across a normal refetch', async () => {
  await ready(); await app.click('.invoice-receipt-dialog [aria-label="Close dialog"]'); const scope = vi.mocked(store.read).mock.calls.at(-1)![0]; let data!: Awaited<ReturnType<typeof store.read>>; await act(async () => { data = await store.read(scope, new AbortController().signal); }); await app.click('[aria-label="Invoice actions"]');
  const original = vi.mocked(store.read).getMockImplementation()!; let release!: () => void; const hold = new Promise<void>(resolve => { release = resolve; }); vi.mocked(store.read).mockImplementation(async (...args) => { await hold; return original(...args); });
  await act(async () => { await store.savePresentation(scope, data.presentation, 'menu-publish', new AbortController().signal); }); await act(async () => handler(app.element('.invoice-actions'), 'onKeyDown')({ key: 'Escape', stopPropagation() {} }));
  expect(document.querySelector('[role="menu"][aria-label="Invoice actions"]')).toBeNull(); await act(async () => release()); await app.waitFor(() => expect(app.element<HTMLButtonElement>('[aria-label="Invoice actions"]').disabled).toBe(false)); expect(document.activeElement?.getAttribute('aria-label')).toBe('Invoice actions');
});

// 기능 : 문서 입력 영역의 결제 버튼도 상위 fieldset 재조회 잠금이 풀린 뒤 초점을 받는다.
it('G62 payment followup preserves direct document entry across fieldset refetch', async () => {
  await ready(); await app.click('.invoice-receipt-dialog [aria-label="Close dialog"]'); const target = app.element<HTMLButtonElement>('.invoice-document-payment-entry button'); await act(async () => { target.focus(); target.click(); });
  const scope = vi.mocked(store.read).mock.calls.at(-1)![0]; let data!: Awaited<ReturnType<typeof store.read>>; await act(async () => { data = await store.read(scope, new AbortController().signal); });
  const original = vi.mocked(store.read).getMockImplementation()!; let release!: () => void; const hold = new Promise<void>(resolve => { release = resolve; }); vi.mocked(store.read).mockImplementation(async (...args) => { await hold; return original(...args); });
  await act(async () => { await store.savePresentation(scope, data.presentation, 'fieldset-publish', new AbortController().signal); }); expect(target.matches(':disabled')).toBe(true); await app.click('.payment-methods-dialog [aria-label="Close dialog"]'); await act(async () => release()); await app.waitFor(() => expect(target.matches(':disabled')).toBe(false)); expect(document.activeElement === target).toBe(true);
});
