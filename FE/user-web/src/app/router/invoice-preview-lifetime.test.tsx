import { act } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { setupPreviewApp } from '@/test/preview-app';
import * as invoices from '@/features/invoices';
import { router } from './router';
const factory = invoices.createInvoiceStore; let store: ReturnType<typeof factory>;
const paymentFactory = invoices.createInvoicePaymentStore; let payments: ReturnType<typeof paymentFactory>;
const clipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
// 기능 : OS 클립보드를 호출하지 않고 현재 문서 저장소와 메모리 대역만 사용한다.
beforeEach(() => { vi.spyOn(invoices, 'createInvoicePaymentStore').mockImplementation((...args) => { const value = paymentFactory(...args), read = value.read; vi.spyOn(value, 'read').mockImplementation((...input) => { payments = value; return read(...input); }); return value; }); Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: vi.fn().mockResolvedValue(undefined) } }); vi.spyOn(invoices, 'createInvoiceStore').mockImplementation((...args) => { const value = factory(...args), read = value.read; vi.spyOn(value, 'read').mockImplementation((...input) => { store = value; return read(...input); }); return value; }); });
afterEach(() => { if (clipboard) Object.defineProperty(navigator, 'clipboard', clipboard); else Reflect.deleteProperty(navigator, 'clipboard'); });
const app = setupPreviewApp('/app/invoices?create=invoice&outside=keep#origin', true);
// 기능 : 이전 이벤트와 렌더 전 조작을 검사한다.
function handler(node: HTMLElement, name = 'onClick') { const key = Object.keys(node).find(key => key.startsWith('__reactProps'))!; return (node as unknown as Record<string, Record<string, (event?: unknown) => void>>)[key]![name]!; }
// 기능 : 현재 버튼의 텍스트를 찾는다.
function button(text: string) { const node = [...document.querySelectorAll<HTMLButtonElement>('button')].find(node => node.textContent?.trim() === text); if (!node) throw new Error(text); return node; }
// 기능 : 현재 생성 ID의 저장본 편집 화면을 준비한다.
async function ready() { await app.waitFor(() => expect(document.querySelector('.invoice-create-dialog form')).not.toBeNull()); await act(async () => button('Create Invoice').click()); await app.waitFor(() => expect(document.querySelector('.invoice-document form')).not.toBeNull()); await app.waitFor(() => expect(button('Save Changes').disabled).toBe(false)); }
// 기능 : 저장본 미리보기를 연다.
async function preview() { await ready(); await act(async () => button('Preview').click()); await app.waitFor(() => expect(document.querySelector('.invoice-customer-preview')).not.toBeNull()); }
// 기능 : 이전 확인창의 취소/계속은 새 창의 편집을 폐기하지 않는다.
it('G60 separates unsaved preview confirmation openings', async () => {
  await ready(); await act(async () => handler(app.element('[aria-label="Invoice notes"]'), 'onChange')({ target: { value: 'draft' } })); await act(async () => button('Preview').click()); const close = handler(button('Keep editing')), proceed = handler(button('Preview saved version'));
  await act(async () => close()); await act(async () => button('Preview').click()); await act(async () => close()); expect(document.querySelector('.invoice-preview-confirm')).not.toBeNull(); await act(async () => proceed()); expect(document.querySelector('.invoice-document')).not.toBeNull();
});
// 기능 : 실제 라우터 변경 직후 이전 복사 요청은 메모리 transport도 호출하지 않는다.
it('G60 blocks a previous share command before React cleanup', async () => {
  await preview(); await act(async () => button('Share Invoice').click()); const copy = handler(button('Copy preview link')), write = vi.spyOn(navigator.clipboard, 'writeText');
  await act(async () => { void router.navigate(router.state.location.pathname+'?view=preview&new=visit'); copy(); }); expect(write).not.toHaveBeenCalled();
});
// 기능 : 패널 닫기/브라우저 이력 복귀는 외부 초점을 보존한다.
it('G60 preserves external focus when closing a preview panel', async () => {
  await preview(); await act(async () => button('Share Invoice').click()); const external = app.element<HTMLAnchorElement>('a[href="/app/tasks"]'); external.focus(); await act(async () => button('Close').click()); expect(document.activeElement).toBe(external);
});
// 기능 : 공유 링크는 보호된 현재 문서와 기존 URL 문맥을 보존한다.
it('G60 preserves preview query and hash without saving the document', async () => {
  await preview(); const save = vi.spyOn(store, 'updateDocument'); await act(async () => button('Share Invoice').click()); const url = new URL(app.element<HTMLInputElement>('[aria-label="Local invoice preview link"]').value); expect(url.searchParams.get('outside')).toBe('keep'); expect(url.hash).toBe('#origin'); expect(url.searchParams.has('panel')).toBe(false); expect(save).not.toHaveBeenCalled();
});

// 기능 : 결제 조회 실패는 문서와 분리하며 Retry 진행/결과의 초점을 보존한다.
it('G60 keeps partial payment errors distinct and owns retry focus', async () => {
  await preview(); const original = vi.mocked(payments.read).getMockImplementation()!; vi.mocked(payments.read).mockRejectedValue(new Error('payment unavailable')); await act(async () => payments.setScenario('normal')); await app.waitFor(() => expect(document.body.textContent).toContain('Payment settings unavailable'));
  const retry = handler(button('Retry payment settings')); button('Retry payment settings').focus(); vi.mocked(payments.read).mockImplementation(original); await act(async () => retry()); expect(document.activeElement).toBe(app.element('.invoice-payment-status')); await app.waitFor(() => expect(document.body.textContent).toContain('Online payments are not connected')); expect(document.activeElement).toBe(app.element('.invoice-payment-status')); const count = vi.mocked(payments.read).mock.calls.length; await act(async () => retry()); expect(payments.read).toHaveBeenCalledTimes(count);
});
// 기능 : 상세 조회 Retry 뒤 같은 문서 제목으로 복귀하며 저장을 재실행하지 않는다.
it('G60 restores owned focus after retrying the same saved invoice', async () => {
  await preview(); const id = app.element('.invoice-customer-preview').dataset.invoiceId, write = vi.spyOn(store, 'updateDocument'); const original = vi.mocked(store.read).getMockImplementation()!; vi.mocked(store.read).mockRejectedValue(new Error('document unavailable')); await act(async () => store.setScenario('normal')); await app.waitFor(() => expect(document.body.textContent).toContain('document unavailable'));
  let release!: () => void; const held = new Promise<void>(resolve => { release = resolve; });
  button('Retry invoice').focus(); vi.mocked(store.read).mockImplementation(async (...args) => { await held; return original(...args); }); await act(async () => button('Retry invoice').click()); await app.waitFor(() => expect(document.querySelector('.invoice-detail-workspace [role="status"]')).not.toBeNull()); expect(document.activeElement).toBe(app.element('.invoice-detail-workspace [role="status"]'));
  await act(async () => release()); await app.waitFor(() => expect(document.querySelector('.invoice-customer-preview')).not.toBeNull()); expect(app.element('.invoice-customer-preview').dataset.invoiceId).toBe(id); expect(document.activeElement?.textContent).toBe('Invoice Preview'); expect(write).not.toHaveBeenCalled();
});
// 기능 : 이전 복사 완료는 재열린 창의 잠금/안내를 바꾸지 않는다.
it('G60 drops a late copy completion after reopen', async () => {
  await preview(); await act(async () => button('Share Invoice').click()); let release!: () => void; const held = new Promise<void>(resolve => { release = resolve; }); const copy = vi.mocked(navigator.clipboard.writeText).mockReturnValueOnce(held); const submit = handler(button('Copy preview link')); await act(async () => { submit(); submit(); }); expect(copy).toHaveBeenCalledTimes(1);
  await act(async () => button('Close').click()); await act(async () => button('Share Invoice').click()); await act(async () => release()); expect(document.body.textContent).not.toContain('Local preview link copied'); expect(button('Copy preview link').disabled).toBe(false); await act(async () => button('Copy preview link').click()); expect(document.body.textContent).toContain('Local preview link copied');
});

// 기능 : 패널을 닫은 뒤 새 URL 조회가 끝나면 현재 진입 버튼으로 소유 초점을 돌린다.
it('G60 restores panel trigger focus after the return query', async () => {
  await preview(); await act(async () => button('Share Invoice').click()); button('Close').focus(); await act(async () => button('Close').click());
  await app.waitFor(() => expect(button('Share Invoice').disabled).toBe(false)); expect(document.activeElement).toBe(button('Share Invoice'));
});

// 기능 : 정상 publish 재조회 중 닫힌 패널은 조회 복구 후 현재 버튼으로만 초점을 잇는다.
it.each(['owned', 'external', 'new-history'])('G60 retains panel return focus through refresh: %s', async mode => {
  await preview(); await act(async () => button('Share Invoice').click());
  const scope = vi.mocked(store.read).mock.calls.at(-1)![0], original = vi.mocked(store.read).getMockImplementation()!;
  const data = await act(async () => original(scope, new AbortController().signal)); let release!: () => void; const held = new Promise<void>(resolve => { release = resolve; });
  vi.mocked(store.read).mockImplementation(async (...args) => { await held; return original(...args); });
  await act(async () => store.saveDefaults(scope, data.defaults, 'preview-refresh', new AbortController().signal)); await app.waitFor(() => expect(document.body.textContent).toContain('Refreshing saved invoice'));
  button('Close').focus(); await act(async () => button('Close').click()); expect(document.activeElement?.textContent).toBe('Invoice Preview');
  const external = app.element<HTMLAnchorElement>('a[href="/app/tasks"]');
  if (mode === 'external') external.focus();
  if (mode === 'new-history') await act(async () => router.navigate(router.state.location.pathname+'?view=preview&next=visit'));
  await act(async () => release()); await app.waitFor(() => expect(button('Share Invoice').disabled).toBe(false));
  if (mode === 'external') expect(document.activeElement === external).toBe(true);
  else expect(document.activeElement === button('Share Invoice')).toBe(mode === 'owned');
});
