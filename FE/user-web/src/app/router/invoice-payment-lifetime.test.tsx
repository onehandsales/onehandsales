import { act } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
import * as invoices from "@/features/invoices";
import { router } from "./router";
const factory = invoices.createInvoicePaymentStore;
let store: ReturnType<typeof factory>;
// 기능 : StrictMode의 실제 조회 저장소를 관찰하여 호출 수와 외부 범위를 제어한다.
beforeEach(() => { vi.spyOn(invoices, 'createInvoicePaymentStore').mockImplementation((...args) => { const value = factory(...args); const read = value.read; vi.spyOn(value, 'read').mockImplementation((...values) => { store = value; return read(...values); }); return value; }); });
const app = setupPreviewApp('/app/invoices?view=payments&external=keep#origin', true);
// 기능 : 정리 전 이전 렌더의 콜백을 보존해 즉시 차단을 검사한다.
function handler(node: HTMLElement, name = 'onClick') { const key = Object.keys(node).find(key => key.startsWith('__reactProps'))!; return (node as unknown as Record<string, Record<string, (event?: unknown) => void>>)[key]![name]!; }
// 기능 : 현재 표시 제어를 이름으로 찾는다.
function button(text: string) { const node = [...document.querySelectorAll<HTMLButtonElement>('button')].find(node => node.textContent?.trim() === text); if (!node) throw new Error(text); return node; }
// 기능 : 현재 단계에서 제공 데모 값만 선택하고 로컬 확인을 진행한다.
async function verify(label: string, value: string) { await app.choose(`[aria-label="${label}"]`, value); await act(async () => button('Verify demo code').click()); await app.settle(700); }
// 기능 : 전체 가상 확인만 진행하고 외부 요청은 실행하지 않는다.
async function connect() { await act(async () => button('Connect to Stripe').click()); await app.settle(); await verify('Bonsai demo code','123456'); await verify('Stripe demo code','654321'); }
// 기능 : 연속 선택과 같은 렌더 제출은 최신 값 하나로 실행하고 이전 단계 제어는 거부한다.
it('G56 captures consecutive selections and rejects old phase controls', async () => {
  await app.settle(); const begin = vi.spyOn(store, 'begin'), verifyCall = vi.spyOn(store, 'verify'); const select = handler(app.element('[aria-label="Fictional Stripe account"]'), 'onChange'), start = handler(button('Connect to Stripe'));
  await act(async () => { select({ currentTarget: { value: 'stripe-demo-b' } }); start(); select({ currentTarget: { value: 'stripe-demo-a' } }); start(); }); await app.settle(); expect(begin).toHaveBeenCalledTimes(1); expect(begin.mock.calls[0]![2]).toBe('stripe-demo-b');
  const oldClose = handler(app.element('[aria-label="Close dialog"]')); const form = app.element('.payment-bonsai-page form'); const submit = handler(form, 'onSubmit'); const code = handler(app.element('[aria-label="Bonsai demo code"]'), 'onChange');
  await act(async () => { code({ currentTarget: { value: '123456' } }); submit({ preventDefault() {} }); code({ currentTarget: { value: '000000' } }); submit({ preventDefault() {} }); }); await app.settle(650); expect(verifyCall).toHaveBeenCalledTimes(1); expect(verifyCall.mock.calls[0]![3]).toBe('123456');
  await act(async () => { oldClose(); submit({ preventDefault() {} }); }); expect(document.querySelector('[aria-label="Stripe demo code"]')).not.toBeNull(); expect(verifyCall).toHaveBeenCalledTimes(1);
});
// 기능 : 닫기·새 이력·같은 값 시나리오 전환 직후 이전 시작은 저장소에 도달하지 않는다.
it('G56 rejects stale close, start and immediate context controls', async () => {
  await app.settle(); const oldClose = handler(app.element('[aria-label="Close dialog"]')), oldStart = handler(button('Connect to Stripe')); const begin = vi.spyOn(store, 'begin');
  await act(async () => { oldClose(); oldStart(); }); await act(async () => button('Edit Payment Methods').click()); await app.settle(); await act(async () => oldClose()); expect(document.querySelector('dialog[open]')).not.toBeNull(); expect(begin).not.toHaveBeenCalled();
  const stale = handler(button('Connect to Stripe')); await act(async () => { store.setScenario('normal'); stale(); }); await app.settle(); expect(begin).not.toHaveBeenCalled();
  const previous = handler(app.element('[aria-label="Close dialog"]')); await act(async () => { void router.navigate('/app/invoices?view=payments&external=new#next'); previous(); }); await app.settle(); expect(router.state.location.search).toContain('external=new'); expect(router.state.location.search).toContain('view=payments'); expect(router.state.location.hash).toBe('#next');
});
// 기능 : 조합 종료와 229 뒤 제출 및 복구 후 이전 조회 Retry를 차단한다.
it('G56 guards IME completion and retires recovered Retry', async () => {
  await app.settle(); await app.choose('[aria-label="Payment scenario"]','read-error'); await app.settle(); const retry = handler(button('Retry loading payment methods')); await act(async () => retry()); await app.settle(); const read = vi.spyOn(store, 'read').mockClear(); await act(async () => retry()); await app.settle(); expect(read).not.toHaveBeenCalled();
  await act(async () => button('Connect to Stripe').click()); await app.settle(); await app.choose('[aria-label="Bonsai demo code"]','123456'); const form = app.element('.payment-bonsai-page form'); const verifyCall = vi.spyOn(store,'verify');
  await act(async () => { handler(form,'onCompositionStart')(); handler(form,'onCompositionEnd')(); handler(form,'onSubmit')({ preventDefault() {} }); }); expect(verifyCall).not.toHaveBeenCalled();
  await act(async () => { handler(form,'onKeyDown')({ key:'Enter', keyCode:229, nativeEvent:{}, preventDefault() {} }); handler(form,'onSubmit')({ preventDefault() {} }); }); expect(verifyCall).not.toHaveBeenCalled();
});
// 기능 : 확정된 연결 뒤 조회 실패는 재인증 없이 동일 ID를 복구하고 외부 초점을 유지한다.
it('G56 separates completed connection from failed read and external focus', async () => {
  await app.settle(); const complete = vi.spyOn(store,'complete'); await act(async () => button('Connect to Stripe').click()); await app.settle(); await verify('Bonsai demo code','123456');
  vi.mocked(store.read).mockRejectedValueOnce(new Error('Read after committed connection failed'));
  await app.choose('[aria-label="Stripe demo code"]','654321'); await act(async () => button('Verify demo code').click()); app.element('[aria-label="Search invoices"]').focus(); await app.settle(700);
  expect(app.element('.payment-methods-body [role="alert"]').textContent).toContain('committed'); expect(app.element('.payment-notice').textContent).toContain('successfully connected'); expect(document.activeElement).toBe(app.element('[aria-label="Search invoices"]'));
  await act(async () => button('Retry loading payment methods').click()); await app.settle(); expect(app.element('.payment-methods-body').dataset.connectionId).toBe('studio-a:stripe-connection'); expect(complete).toHaveBeenCalledTimes(1); expect(document.querySelector('[aria-label="Bonsai demo code"]')).toBeNull();
});
// 기능 : 이전 토글·안내 닫기는 새 저장을 실행하거나 외부 초점을 훔치지 않으며 재연결은 Off를 보존한다.
it('G56 keeps toggle intent and reconnection state independent of old notices', async () => {
  await app.settle(); await connect(); const oldClose = handler(app.element('[aria-label="Dismiss payment notification"]')), oldToggle = handler(app.element('[role="switch"]')); const toggle = vi.spyOn(store,'toggle');
  await act(async () => { oldToggle(); oldToggle(); }); await app.settle(); expect(toggle).toHaveBeenCalledTimes(1); expect(app.element('[role="switch"]').getAttribute('aria-checked')).toBe('false');
  app.element('[aria-label="Fictional Stripe account"]').focus(); await act(async () => { oldClose(); oldToggle(); }); expect(toggle).toHaveBeenCalledTimes(1); expect(document.querySelector('.payment-notice')).not.toBeNull(); expect(document.activeElement).toBe(app.element('[aria-label="Fictional Stripe account"]'));
  await act(async () => button('Reconnect demo account').click()); await app.settle(); await verify('Bonsai demo code','123456'); await verify('Stripe demo code','654321'); expect(app.element('[role="switch"]').getAttribute('aria-checked')).toBe('false');
});
// 기능 : 직접 닫기는 진입점으로 복귀하되 새 이력과 외부 초점을 이전 모달이 덮지 않는다.
it('G56 restores only the explicit close destination focus', async () => {
  await app.settle(); await app.click('[aria-label="Close dialog"]'); button('Edit Payment Methods').focus(); await act(async () => button('Edit Payment Methods').click()); await app.settle(); app.element('[aria-label="Close dialog"]').focus(); await app.click('[aria-label="Close dialog"]'); expect(document.activeElement?.textContent).toBe('Edit Payment Methods');
  await act(async () => button('Edit Payment Methods').click()); await app.settle(); app.element('[aria-label="Search invoices"]').focus(); await app.click('[aria-label="Close dialog"]'); expect(document.activeElement).toBe(app.element('[aria-label="Search invoices"]'));
  button('Edit Payment Methods').focus(); await act(async () => button('Edit Payment Methods').click()); await app.settle(); const close = handler(app.element('[aria-label="Close dialog"]'));
  await act(async () => { close(); void router.navigate('/app/invoices?view=payments&external=next'); }); await app.settle(); expect(document.querySelector('dialog[open]')).not.toBeNull(); expect(document.activeElement?.closest('dialog')).not.toBeNull();
});
// 기능 : 연결 확정 뒤 조회 오류는 현재 상태 영역에 초점을 두고 인증을 반복하지 않는다.
it('G56 follow-up focuses a failed read after confirmed connection', async () => {
  await app.settle(); const complete = vi.spyOn(store,'complete'); await act(async () => button('Connect to Stripe').click()); await app.settle(); await verify('Bonsai demo code','123456');
  vi.mocked(store.read).mockRejectedValueOnce(new Error('Read after committed connection failed'));
  await app.choose('[aria-label="Stripe demo code"]','654321'); button('Verify demo code').focus(); await act(async () => button('Verify demo code').click()); await app.settle(700);
  expect(document.activeElement?.hasAttribute('data-payment-query')).toBe(true); expect(complete).toHaveBeenCalledTimes(1);
  await act(async () => button('Retry loading payment methods').click()); await app.settle(); expect(app.element('.payment-methods-body').dataset.connectionId).toBe('studio-a:stripe-connection'); expect(complete).toHaveBeenCalledTimes(1);
});
// 기능 : 반환 재시도는 유지되는 상태 영역에 초점을 두고 재실패/성공의 현재 대상으로 이어준다.
it('G56 follow-up keeps owned focus during return retry and retry failure', async () => {
  await app.settle(); await app.choose('[aria-label="Payment scenario"]','callback-error'); await app.settle(); await connect();
  vi.spyOn(store,'complete').mockRejectedValueOnce(new Error('Return retry failed'));
  button('Retry local return').focus(); await act(async () => button('Retry local return').click()); await app.settle();
  expect(document.activeElement?.hasAttribute('data-payment-error')).toBe(true);
  button('Retry local return').focus(); await act(async () => button('Retry local return').click());
  expect(document.activeElement?.classList.contains('payment-returning')).toBe(true); await app.settle(700); expect(document.activeElement?.getAttribute('role')).toBe('switch');
});
// 기능 : 반환·조회 Retry 중 사용자가 옮긴 외부 초점은 완료나 이전 Retry가 되가져오지 않는다.
it('G56 follow-up preserves external focus during return and read retries', async () => {
  await app.settle(); await app.choose('[aria-label="Payment scenario"]','callback-error'); await app.settle(); await connect();
  button('Retry local return').focus(); await act(async () => button('Retry local return').click()); app.element('[aria-label="Search invoices"]').focus(); await app.settle(700);
  expect(document.activeElement?.getAttribute('aria-label')).toBe('Search invoices'); const id = app.element('.payment-methods-body').dataset.connectionId;
  await app.choose('[aria-label="Payment scenario"]','read-error'); await app.settle(); const retry = handler(button('Retry loading payment methods'));
  app.element('[aria-label="Search invoices"]').focus(); await act(async () => retry()); await app.settle(); expect(document.activeElement?.getAttribute('aria-label')).toBe('Search invoices'); expect(app.element('.payment-methods-body').dataset.connectionId).toBe(id);
});
