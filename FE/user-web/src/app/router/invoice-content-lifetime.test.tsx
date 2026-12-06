import { act } from 'react';
import { beforeEach, expect, it, vi } from 'vitest';
import { setupPreviewApp } from '@/test/preview-app';
import * as invoices from '@/features/invoices';
import { router } from './router';
const factory = invoices.createInvoiceStore; let store: ReturnType<typeof factory>;
// 기능 : 현재 공급자의 실제 문서 저장 호출을 관찰한다.
beforeEach(() => { vi.spyOn(invoices, 'createInvoiceStore').mockImplementation((...args) => { const value = factory(...args); const read = value.read; vi.spyOn(value, 'read').mockImplementation((...input) => { store = value; return read(...input); }); return value; }); });
const app = setupPreviewApp('/app/invoices?create=invoice&outside=keep#origin', true);
// 기능 : 렌더 전 연속 입력과 React 정리 전 이전 제어를 검사한다.
function handler(node: HTMLElement, name = 'onClick') { const key = Object.keys(node).find(key => key.startsWith('__reactProps'))!; return (node as unknown as Record<string, Record<string, (event?: unknown) => void>>)[key]![name]!; }
// 기능 : 표시된 버튼을 찾는다.
function button(text: string) { const node = [...document.querySelectorAll<HTMLButtonElement>('button')].find(node => node.textContent?.trim() === text); if (!node) throw new Error(text); return node; }
// 기능 : 명시 생성 뒤 현재 저장 문서 편집 준비를 기다린다.
async function ready() { await app.waitFor(() => expect(document.querySelector('.invoice-create-dialog form')).not.toBeNull()); await act(async () => button('Create Invoice').click()); await app.waitFor(() => expect(document.querySelector('.invoice-document form')).not.toBeNull()); await app.waitFor(() => expect(button('Save Changes').disabled).toBe(false)); }
// 기능 : 파일 선택창 없이 메모리 File을 현재 입력에 전달한다.
async function chooseFile(name: string, file: File) { await act(async () => handler(app.element(`[aria-label="${name}"]`), 'onChange')({ target: { files: [file], value: 'local' } })); }
// 기능 : 서로 다른 문서 필드·항목 필드 변경 직후 제출한 전체 snapshot을 검사한다.
it('G58 preserves consecutive document and item edits before submit', async () => {
  await ready(); await act(async () => button('+ Add New Row').click()); const write = vi.spyOn(store, 'updateDocument');
  const note = handler(app.element('[aria-label="Invoice notes"]'), 'onChange'), taxId = handler(app.element('[aria-label="Invoice Tax ID"]'), 'onChange');
  const name = handler(app.element('[aria-label="Item 1 name"]'), 'onChange'), price = handler(app.element('[aria-label="Item 1 price"]'), 'onChange'), submit = handler(app.element('.invoice-document form'), 'onSubmit');
  await act(async () => { note({ target: { value: '최근 메모' } }); taxId({ target: { value: 'TAX-test' } }); name({ target: { value: '최신 항목' } }); price({ target: { value: '50' } }); submit({ preventDefault() {} }); note({ target: { value: 'too late' } }); submit({ preventDefault() {} }); });
  expect(write).toHaveBeenCalledTimes(1); expect(write.mock.calls[0]![3]).toMatchObject({ note: '최근 메모', taxId: 'TAX-test', content: { items: [expect.objectContaining({ name: '최신 항목', price: '50' })] } });
  await app.waitFor(() => expect(document.body.textContent).toContain('Invoice changes saved locally.'));
});
// 기능 : 교체 전 파일 제어는 새 파일을 제거하거나 무관한 입력을 덮지 않는다.
it('G58 rejects an old file removal after replacement', async () => {
  await ready(); await chooseFile('Choose invoice header', new File(['old'], 'old.png', { type: 'image/png' })); const remove = handler(app.element('[aria-label="Remove invoice header"]'));
  await chooseFile('Choose invoice header', new File(['new'], 'new.png', { type: 'image/png' })); await act(async () => handler(app.element('[aria-label="Invoice notes"]'), 'onChange')({ target: { value: 'preserve' } }));
  await act(async () => remove()); expect(document.querySelector('.invoice-file-editor')?.textContent).toContain('new.png'); expect(app.element<HTMLInputElement>('[aria-label="Invoice notes"]').value).toBe('preserve');
});
// 기능 : 취소된 편집 세대·새 이력의 이전 입력/취소/저장은 새 초안을 건드리지 않는다.
it('G58 isolates cancelled draft controls and new visits', async () => {
  await ready(); const cancel = handler(button('Cancel changes')), note = handler(app.element('[aria-label="Invoice notes"]'), 'onChange'), save = handler(app.element('.invoice-document form'), 'onSubmit'), write = vi.spyOn(store, 'updateDocument');
  await act(async () => cancel()); await act(async () => handler(app.element('[aria-label="Invoice notes"]'), 'onChange')({ target: { value: 'new draft' } })); await act(async () => { cancel(); note({ target: { value: 'stale' } }); save({ preventDefault() {} }); }); expect(app.element<HTMLInputElement>('[aria-label="Invoice notes"]').value).toBe('new draft'); expect(write).not.toHaveBeenCalled();
  const path = router.state.location.pathname; await act(async () => { void router.navigate(path+'?new=visit'); save({ preventDefault() {} }); }); expect(write).not.toHaveBeenCalled();
});
// 기능 : 하위 조합 종료 직후와 229 Enter는 문서 전체 저장을 실행하지 않는다.
it('G58 blocks composition completion and 229 saves', async () => {
  await ready(); const form = app.element('.invoice-document form'), write = vi.spyOn(store, 'updateDocument');
  await act(async () => { handler(form, 'onCompositionEnd')(); handler(form, 'onSubmit')({ preventDefault() {} }); }); expect(write).not.toHaveBeenCalled();
  await act(async () => { handler(form, 'onKeyDown')({ key: 'Enter', keyCode: 229, nativeEvent: {}, preventDefault() {} }); handler(form, 'onSubmit')({ preventDefault() {} }); }); expect(write).not.toHaveBeenCalled();
});
// 기능 : 빈 항목 오류를 첫 입력과 연결하고 저장 전 표시한다.
it('G58 focuses and describes the first invalid item', async () => {
  await ready(); await act(async () => button('+ Add New Row').click()); const write = vi.spyOn(store, 'updateDocument'); await act(async () => button('Save Changes').click());
  const input = app.element('[aria-label="Item 1 name"]'); expect(document.activeElement).toBe(input); expect(input.getAttribute('aria-describedby')).toBeTruthy(); expect(write).not.toHaveBeenCalled();
});

// 기능 : 추천 재열기 뒤 이전 닫기는 무시하고 현재 닫기는 입력 초점을 유지한다.
it('G58 separates suggestion openings and restores owned input focus', async () => {
  await ready(); await act(async () => button('+ Add New Row').click()); await app.waitFor(() => expect(document.querySelector('.invoice-service-option')).not.toBeNull()); const oldClose = handler(button('Close suggestions'));
  button('Close suggestions').focus(); await act(async () => oldClose()); expect(document.querySelector('.invoice-service-options')).toBeNull(); expect(document.activeElement).toBe(app.element('[aria-label="Item 1 name"]'));
  await act(async () => handler(app.element('[aria-label="Item 1 name"]'), 'onFocus')()); await act(async () => oldClose()); expect(document.querySelector('.invoice-service-options')).not.toBeNull();
});
// 기능 : 저장 중 외부로 옮긴 초점은 실패 안내가 빼앗지 않고 Retry는 동일 snapshot을 사용한다.
it('G58 preserves external focus and first save intent on failure', async () => {
  await ready(); await act(async () => store.setScenario('write-error')); await app.waitFor(() => expect(document.querySelector('.invoice-document form')).not.toBeNull()); await app.waitFor(() => expect(button('Save Changes').disabled).toBe(false));
  await act(async () => handler(app.element('[aria-label="Invoice notes"]'), 'onChange')({ target: { value: 'saved note' } })); const write = vi.spyOn(store, 'updateDocument');
  await act(async () => button('Save Changes').click()); const external = app.element<HTMLAnchorElement>('a[href="/app/tasks"]'); external.focus(); await app.waitFor(() => expect(document.body.textContent).toContain('Your inputs are preserved')); expect(document.activeElement).toBe(external);
  await act(async () => button('Save Changes').click()); await app.waitFor(() => expect(document.body.textContent).toContain('Invoice changes saved locally.')); expect(write).toHaveBeenCalledTimes(2); expect(write.mock.calls[1]![4]).toBe(write.mock.calls[0]![4]); expect(write.mock.calls[1]![3]).toEqual(write.mock.calls[0]![3]);
});
// 기능 : 같은 렌더의 첨부 추가는 모두 보존하며 저장 메타데이터는 반환값과 독립적이다.
it('G58 atomically stores consecutive files and preserves copied metadata', async () => {
  await ready(); const choose = handler(app.element('[aria-label="Invoice attachment"]'), 'onChange'); const a = new File(['a'], 'a.txt', { type: 'text/plain' }), b = new File(['b'], 'b.txt', { type: 'text/plain' });
  await act(async () => { choose({ target: { files: [a], value: '' } }); choose({ target: { files: [b], value: '' } }); }); const write = vi.spyOn(store, 'updateDocument'); await act(async () => button('Save Changes').click()); await app.waitFor(() => expect(document.body.textContent).toContain('Invoice changes saved locally.'));
  const saved = await write.mock.results[0]!.value; expect(saved.content.attachments.map((file: {name: string}) => file.name)).toEqual(['a.txt', 'b.txt']); saved.content.attachments[0].name = 'mutated';
  const value = await act(async () => store.read(write.mock.calls[0]![0], new AbortController().signal)); const fresh = value.documents.find(row => row.id === saved.id)!; expect(fresh.content.attachments[0]!.name).toBe('a.txt'); expect(fresh.content.attachments[0]!.file).toBe(a);
});

// 기능 : 서비스 조회 실패 Retry는 현재 결과만 복구하고 이전 Retry/선택은 거부한다.
it('G58 retries only the failed service query and owns result focus', async () => {
  await ready(); const original = store.services; const reads = vi.spyOn(store, 'services').mockRejectedValue(new Error('services unavailable')); await act(async () => button('Cancel changes').click()); await act(async () => button('+ Add New Row').click());
  await app.waitFor(() => expect(document.body.textContent).toContain('Unable to load services')); const retry = handler(button('Retry services')); button('Retry services').focus(); reads.mockImplementation(original);
  await act(async () => { retry(); retry(); }); await app.waitFor(() => expect(document.querySelector('.invoice-service-option')).not.toBeNull()); const count = reads.mock.calls.length; await act(async () => retry()); expect(reads).toHaveBeenCalledTimes(count); expect(document.activeElement?.closest('.invoice-items')).not.toBeNull();
  const select = handler(app.element('.invoice-service-option')), copy = vi.spyOn(store, 'copyService'); await act(async () => { store.setScenario('normal'); select(); }); expect(copy).not.toHaveBeenCalled();
});

// 기능 : 제거 버튼이 사라져도 현재 파일 입력으로 초점을 돌리고 외부 초점은 보존한다.
it('G58 restores owned focus after removing a local file', async () => {
  await ready();
  for (const target of ['header', 'logo'] as const) {
    await chooseFile(`Choose invoice ${target}`, new File(['image'], `${target}.png`, { type: 'image/png' }));
    const remove = app.element<HTMLButtonElement>(`[aria-label="Remove invoice ${target}"]`); remove.focus(); await act(async () => remove.click()); expect(document.activeElement).toBe(app.element(`[aria-label="Choose invoice ${target}"]`));
  }
  await chooseFile('Invoice attachment', new File(['text'], 'local.txt', { type: 'text/plain' })); const remove = app.element<HTMLButtonElement>('[aria-label="Remove attachment local.txt"]'); remove.focus(); await act(async () => remove.click()); expect(document.activeElement).toBe(app.element('[aria-label="Invoice attachment"]'));
  await chooseFile('Invoice attachment', new File(['text'], 'external.txt', { type: 'text/plain' })); const external = app.element<HTMLAnchorElement>('a[href="/app/tasks"]'); external.focus(); await act(async () => app.element<HTMLButtonElement>('[aria-label="Remove attachment external.txt"]').click()); expect(document.activeElement).toBe(external);
});

// 기능 : 항목 제거는 다음/이전 항목이나 추가 버튼으로 소유 초점을 이어준다.
it('G58 preserves keyboard focus when removing invoice rows', async () => {
  await ready(); for (let i = 0; i < 3; i++) await act(async () => button('+ Add New Row').click());
  let remove = app.element<HTMLButtonElement>('[aria-label="Remove item 3"]'); remove.focus(); await act(async () => remove.click()); expect(document.activeElement === app.element('[aria-label="Item 2 name"]')).toBe(true);
  remove = app.element<HTMLButtonElement>('[aria-label="Remove item 1"]'); remove.focus(); await act(async () => remove.click()); expect(document.activeElement === app.element('[aria-label="Item 1 name"]')).toBe(true);
  remove = app.element<HTMLButtonElement>('[aria-label="Remove item 1"]'); remove.focus(); await act(async () => remove.click()); expect(document.activeElement === button('+ Add New Row')).toBe(true);
  await act(async () => button('+ Add New Row').click()); const external = app.element<HTMLAnchorElement>('a[href="/app/tasks"]'); external.focus(); await act(async () => app.element<HTMLButtonElement>('[aria-label="Remove item 1"]').click()); expect(document.activeElement === external).toBe(true);
});
