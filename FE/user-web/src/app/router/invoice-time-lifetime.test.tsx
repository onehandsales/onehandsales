import { act } from 'react';
import { beforeEach, expect, it, vi } from 'vitest';
import { setupPreviewApp } from '@/test/preview-app';
import * as invoices from '@/features/invoices';
import { router } from './router';
const factory = invoices.createInvoiceStore; let store: ReturnType<typeof factory>;
// 기능 : 실제 공급자의 시간 준비 호출을 관찰한다.
beforeEach(() => { vi.spyOn(invoices, 'createInvoiceStore').mockImplementation((...args) => { const value = factory(...args), read = value.read; vi.spyOn(value, 'read').mockImplementation((...input) => { store = value; return read(...input); }); return value; }); });
const app = setupPreviewApp('/app/invoices?create=invoice&outside=keep#origin', true);
// 기능 : 렌더 전 연속 입력과 이전 제어의 호출 경계를 검사한다.
function handler(node: HTMLElement, name = 'onClick') { const key = Object.keys(node).find(key => key.startsWith('__reactProps'))!; return (node as unknown as Record<string, Record<string, (event?: unknown) => void>>)[key]![name]!; }
// 기능 : 현재 영역의 이름이 같은 버튼을 찾는다.
function button(text: string, root = document.body) { const node = [...root.querySelectorAll<HTMLButtonElement>('button')].find(node => node.textContent?.trim() === text); if (!node) throw new Error(text); return node; }
// 기능 : 실제 저장 시간 두 개를 가진 프로젝트의 새 문서를 생성한다.
async function ready() { await app.waitFor(() => expect(document.querySelector('.invoice-create-dialog form')).not.toBeNull()); await app.choose('[aria-label="Invoice client"]', 'studio-a:client-doe'); await app.choose('[aria-label="Invoice project"]', 'studio-a:team-project-2'); await act(async () => button('Create Invoice').click()); await app.waitFor(() => expect(document.querySelector('.invoice-document form')).not.toBeNull()); await app.waitFor(() => expect(button('Save Changes').disabled).toBe(false)); await act(async () => button('Add Unbilled Time').click()); await app.waitFor(() => expect(button('Add My Hours').disabled).toBe(false)); }
// 기능 : 현재 확인을 거쳐 시간 선택 단계로 이동한다.
async function select() { await ready(); await act(async () => button('Add My Hours').click()); }
// 기능 : 연속 선택과 날짜 입력은 마지막 전체 초안을 사용한다.
it('G59 preserves consecutive selection and range edits', async () => {
  await select(); const one = handler(app.element('[data-source-time-id="studio-a:project-time-1"] input'), 'onChange'), two = handler(app.element('[data-source-time-id="studio-a:project-time-2"] input'), 'onChange');
  await act(async () => { one(); two(); }); expect(document.querySelectorAll('.invoice-time-option input:checked')).toHaveLength(0);
  const from = handler(app.element('[aria-label="Time from"]'), 'onChange'), to = handler(app.element('[aria-label="Time to"]'), 'onChange'); await act(async () => { from({ target: { value: '2024-02-01' } }); to({ target: { value: '2024-02-29' } }); }); expect(app.element<HTMLInputElement>('[aria-label="Time from"]').value).toBe('2024-02-01');
});
// 기능 : 종료 직후 조합/229는 준비와 상위 저장을 실행하지 않는다.
it('G59 blocks composition completion and isolates parent form', async () => {
  await select(); const box = app.element('.invoice-time-dialog .invoice-local-note').parentElement!; const prepare = handler(button('Add Unbilled Time', app.element('.invoice-time-dialog'))), write = vi.spyOn(store, 'prepareTime'), save = vi.spyOn(store, 'updateDocument');
  await act(async () => { handler(box, 'onCompositionEnd')({ stopPropagation() {} }); prepare(); }); expect(write).not.toHaveBeenCalled();
  await act(async () => { handler(box, 'onKeyDown')({ key: 'Enter', keyCode: 229, nativeEvent: {}, preventDefault() {}, stopPropagation() {} }); prepare(); }); expect(write).not.toHaveBeenCalled(); expect(save).not.toHaveBeenCalled();
});
// 기능 : 닫힌 확인의 제어는 재열린 선택과 새 이력에 영향을 주지 않는다.
it('G59 rejects old close and navigation controls without stealing focus', async () => {
  await ready(); const close = handler(button('Skip Adding Hours')); await act(async () => close()); await act(async () => button('Add Unbilled Time').click()); await app.waitFor(() => expect(button('Add My Hours').disabled).toBe(false)); await act(async () => close()); expect(document.querySelector('.invoice-time-dialog')).not.toBeNull();
  const next = handler(button('Add My Hours')); await act(async () => { void router.navigate(router.state.location.pathname+'?new=visit'); next(); }); await app.waitFor(() => expect(document.querySelector('.invoice-time-dialog')).toBeNull());
});

// 기능 : 준비 중 선택/중복 제출은 첫 snapshot을 바꾸지 않으며 외부 초점을 보존한다.
it('G59 locks the first preparation and preserves external focus', async () => {
  await select(); const prepare = handler(button('Add Unbilled Time', app.element('.invoice-time-dialog'))), toggle = handler(app.element('[data-source-time-id="studio-a:project-time-1"] input'), 'onChange'); const write = vi.spyOn(store, 'prepareTime');
  await act(async () => { prepare(); toggle(); prepare(); }); expect(write).toHaveBeenCalledTimes(1); expect(write.mock.calls[0]![2].ids).toHaveLength(2); const external = app.element<HTMLAnchorElement>('a[href="/app/tasks"]'); external.focus();
  await app.waitFor(() => expect(document.querySelector('.invoice-time-dialog')).toBeNull()); expect(document.activeElement).toBe(external); expect(document.querySelectorAll('[data-time-id]')).toHaveLength(2);
});
// 기능 : 실패 조회의 Retry는 한 번만 진행하고 복구 후 이전 Retry를 무시한다.
it('G59 owns retry focus and rejects the recovered retry', async () => {
  await ready(); await act(async () => button('Skip Adding Hours').click()); const original = store.timeOptions; const read = vi.spyOn(store, 'timeOptions').mockRejectedValue(new Error('time unavailable'));
  await act(async () => button('Add Unbilled Time').click()); await app.waitFor(() => expect(document.body.textContent).toContain('time unavailable')); const retry = handler(button('Retry time')); button('Retry time').focus(); read.mockImplementation(original);
  await act(async () => { retry(); retry(); }); await app.waitFor(() => expect(button('Add My Hours').disabled).toBe(false)); const count = read.mock.calls.length; await act(async () => retry()); expect(read).toHaveBeenCalledTimes(count); expect(document.activeElement).toBe(button('Add My Hours'));
});

// 기능 : 실패 후 Retry는 같은 의도/선택을 사용하며 닫기는 새 열기와 분리된다.
it('G59 retries the original preparation snapshot', async () => {
  await select(); const original = store.prepareTime; const write = vi.spyOn(store, 'prepareTime').mockRejectedValueOnce(new Error('prepare failed')).mockImplementation(original);
  await act(async () => button('Add Unbilled Time', app.element('.invoice-time-dialog')).click()); await app.waitFor(() => expect(document.body.textContent).toContain('prepare failed'));
  await act(async () => button('Add Unbilled Time', app.element('.invoice-time-dialog')).click()); await app.waitFor(() => expect(document.querySelector('.invoice-time-dialog')).toBeNull()); expect(write).toHaveBeenCalledTimes(2); expect(write.mock.calls[1]![2]).toEqual(write.mock.calls[0]![2]); expect(write.mock.calls[1]![3]).toBe(write.mock.calls[0]![3]);
});

// 기능 : 일반 Enter의 버튼 활성화는 허용하고 날짜 입력의 부모 implicit submit만 차단한다.
it('G59 preserves ordinary button Enter while isolating input submission', async () => {
  await select(); const box = app.element('.invoice-time-dialog .invoice-local-note').parentElement!, preventDefault = vi.fn(), stopPropagation = vi.fn(); const key = handler(box, 'onKeyDown');
  await act(async () => key({ key: 'Enter', keyCode: 13, nativeEvent: {}, target: button('Add Unbilled Time', app.element('.invoice-time-dialog')), preventDefault, stopPropagation })); expect(preventDefault).not.toHaveBeenCalled(); expect(stopPropagation).toHaveBeenCalledTimes(1);
  await act(async () => key({ key: 'Enter', keyCode: 13, nativeEvent: {}, target: app.element('[aria-label="Time from"]'), preventDefault, stopPropagation })); expect(preventDefault).toHaveBeenCalledTimes(1);
});
