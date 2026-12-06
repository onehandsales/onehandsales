import { act } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
import * as invoices from "@/features/invoices";
import { router } from "./router";
const factory = invoices.createInvoiceStore;
let store: ReturnType<typeof factory>;
// 기능 : 실제 저장소의 호출과 즉시 범위 전환을 관찰한다.
beforeEach(() => { vi.spyOn(invoices, "createInvoiceStore").mockImplementation((...args) => { const value = factory(...args); const read = value.read; vi.spyOn(value, "read").mockImplementation((...readArgs) => { store = value; return read(...readArgs); }); return value; }); });
const app = setupPreviewApp("/app/invoices?tab=defaults&external=keep#origin", true);
// 기능 : 보존한 이전 렌더 콜백을 호출해 정리 전 차단을 검증한다.
function handler(node: HTMLElement, name = "onClick") { const key = Object.keys(node).find(key => key.startsWith("__reactProps"))!; return (node as unknown as Record<string, Record<string, (event?: unknown) => void>>)[key]![name]!; }
// 기능 : 현재 텍스트에 맞는 동작을 찾는다.
function button(text: string) { const node = [...document.querySelectorAll<HTMLButtonElement>('button')].find(node => node.textContent?.trim() === text); if (!node) throw new Error(text); return node; }
// 기능 : 여러 입력 뒤 같은 렌더의 제출도 마지막 전체 값을 저장한다.
it("G55 preserves consecutive values and locks pending input before render", async () => {
  const save = vi.spyOn(store, "saveDefaults"); const tax = handler(app.element('#invoice-taxRate'), 'onChange'), note = handler(app.element('#invoice-note'), 'onChange'), submit = handler(app.element('form.invoice-defaults'), 'onSubmit');
  await act(async () => { tax({ currentTarget: { name: 'taxRate', value: '7.5' } }); note({ currentTarget: { name: 'note', value: '한글\n메모' } }); submit({ preventDefault() {} }); tax({ currentTarget: { name: 'taxRate', value: '99' } }); submit({ preventDefault() {} }); });
  await app.settle(); expect(save).toHaveBeenCalledTimes(1); expect(save.mock.calls[0]![1].values).toMatchObject({ taxRate: '7.5', note: '한글\n메모' }); expect(app.element<HTMLInputElement>('#invoice-taxRate').value).toBe('7.5');
});
// 기능 : 닫기와 새 이력 직후 남은 쓰기·복귀 이벤트는 새 방문을 변경하지 않는다.
it("G55 retires Cancel and submit immediately on close, navigation and reset", async () => {
  const cancel = handler(button('Cancel')), submit = handler(app.element('form.invoice-defaults'), 'onSubmit'); const save = vi.spyOn(store, 'saveDefaults');
  await act(async () => { cancel(); submit({ preventDefault() {} }); }); await act(async () => button('Default Values').click()); await act(async () => cancel()); expect(document.querySelector('.invoice-defaults')).not.toBeNull(); expect(save).not.toHaveBeenCalled();
  const older = handler(button('Cancel')); await act(async () => { void router.navigate('/app/invoices?tab=defaults&external=new#next'); older(); }); expect(router.state.location.search).toContain('external=new'); expect(router.state.location.hash).toBe('#next');
  const stale = handler(app.element('form.invoice-defaults'), 'onSubmit'); await act(async () => { store.setScenario('normal'); stale({ preventDefault() {} }); }); await app.settle(); expect(save).not.toHaveBeenCalled();
});
// 기능 : 조합 종료와 229 Enter의 기본 제출 및 첫 필드 오류 연결을 확인한다.
it("G55 guards IME completion and focuses the first invalid field", async () => {
  const form = app.element('form.invoice-defaults'), save = vi.spyOn(store, 'saveDefaults');
  await act(async () => { handler(form, 'onCompositionStart')(); handler(form, 'onCompositionEnd')(); handler(form, 'onSubmit')({ preventDefault() {} }); }); expect(save).not.toHaveBeenCalled();
  await act(async () => { handler(form, 'onKeyDown')({ key: 'Enter', keyCode: 229, nativeEvent: {}, preventDefault() {} }); handler(form, 'onSubmit')({ preventDefault() {} }); }); expect(save).not.toHaveBeenCalled();
  await app.input('#invoice-lateFee', '-1'); await act(async () => button('Save Changes').click()); expect(document.activeElement).toBe(app.element('#invoice-lateFee')); expect(app.element('#invoice-lateFee').getAttribute('aria-describedby')).toBe('invoice-lateFee-error'); expect(save).not.toHaveBeenCalled();
});
// 기능 : 재열린 필터의 초안과 실패 후 복구된 조회는 이전 제어로 바뀌지 않는다.
it("G55 isolates filter opens and successful query from stale Retry", async () => {
  await act(async () => button('Invoices').click()); await act(async () => button('Filters').click()); const apply = handler(button('Apply filters')), close = handler(button('Cancel')); await act(async () => close()); await act(async () => button('Filters').click()); await act(async () => { apply(); close(); }); expect(document.querySelector('dialog')).not.toBeNull(); await act(async () => button('Cancel').click());
  await app.choose('[aria-label="Invoice scenario"]', 'read-error'); await app.settle(); const retry = handler(button('Retry loading invoices')); await act(async () => retry()); await app.settle(); const read = vi.spyOn(store, 'read').mockClear(); await act(async () => retry()); await app.settle(); expect(read).not.toHaveBeenCalled();
});
// 기능 : 성공 안내의 이전 닫기는 새 저장 안내와 외부 초점을 소비하지 않는다.
it("G55 preserves the latest notice and external focus", async () => {
  await act(async () => button('Save Changes').click()); await app.settle(); const close = handler(app.element('[aria-label="Dismiss invoice notification"]'));
  await app.input('#invoice-taxRate', '4'); await act(async () => button('Save Changes').click()); await app.settle(); app.element('#invoice-note').focus(); await act(async () => close()); expect(document.querySelector('.invoice-toast')).not.toBeNull(); expect(document.activeElement).toBe(app.element('#invoice-note'));
});

// 기능 : 조회 오류의 이전 설정 진입을 막고 Retry가 소유한 초점만 복구한다.
it('G55 restores Retry focus without overriding external focus or a new visit', async () => {
  await app.choose('[aria-label="Invoice scenario"]', 'read-error'); await app.settle();
  await act(async () => handler(button('Settings'))()); expect(router.state.location.search).not.toContain('view=settings');
  button('Retry loading invoices').focus(); await act(async () => button('Retry loading invoices').click()); await app.settle(); expect(document.activeElement?.hasAttribute('data-invoice-heading')).toBe(true);
  await app.choose('[aria-label="Invoice scenario"]', 'read-error'); await app.settle(); button('Retry loading invoices').focus(); await act(async () => button('Retry loading invoices').click()); button('Default Values').focus(); await app.settle(); expect(document.activeElement?.textContent).toBe('Default Values');
  await app.choose('[aria-label="Invoice scenario"]', 'read-error'); await app.settle(); button('Retry loading invoices').focus(); await act(async () => { button('Retry loading invoices').click(); void router.navigate('/app/invoices?external=next'); }); await app.settle(); expect(router.state.location.search).toBe('?external=next'); expect(document.activeElement?.hasAttribute('data-invoice-heading')).toBe(false);
});
// 기능 : 저장 후 재조회로 비활성화된 Settings 진입점의 초점을 조회 완료 뒤 복구한다.
it('G55 follow-up restores settings save focus after publish and preserves external focus', async () => {
  await act(async () => button('Invoices').click()); button('Settings').focus(); await act(async () => button('Settings').click());
  button('Save Changes').focus(); await act(async () => button('Save Changes').click()); await app.settle(700);
  expect(document.querySelector('.invoice-settings-dialog')).toBeNull(); expect(document.activeElement?.textContent).toBe('Settings');
  await act(async () => button('Settings').click()); button('Save Changes').focus(); await act(async () => button('Save Changes').click()); app.element('[aria-label="Search invoices"]').focus(); await app.settle(700);
  expect(document.activeElement?.getAttribute('aria-label')).toBe('Search invoices');
});
