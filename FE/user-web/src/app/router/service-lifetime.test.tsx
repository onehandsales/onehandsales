import { act } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "./router";

import * as services from "@/features/services";
const factory = services.createServiceStore;
let store: ReturnType<typeof factory>, runtime: Parameters<typeof factory>[0], reads = 0;
let signals: AbortSignal[] = [];
// 기능 : 실제 저장소 조회와 요청을 관찰해 이전 UI 제어의 외부 효과를 검사한다.
beforeEach(function observeStore() { reads = 0; signals = []; vi.spyOn(services, 'createServiceStore').mockImplementation((source) => { const instance = factory(source); const read = instance.read; vi.spyOn(instance, 'read').mockImplementation((...args) => { store = instance; runtime = source; reads++; signals.push(args[1]); return read(...args); }); return instance; }); });
// 기능 : 현재 actor와 workspace의 저장 요청 범위를 읽는다.
function scope() { const state = runtime.getSnapshot(); return { actorId: state.session!.id, workspaceId: state.workspaceId!, revision: state.revision }; }
const app = setupPreviewApp("/app/services", true);
// 기능 : React가 보관했던 이벤트를 직접 재호출해 정리 전 경합을 검사한다.
function handler(node: HTMLElement, name = "onClick") {
  const key = Object.keys(node).find(key => key.startsWith("__reactProps"))!;
  return (node as unknown as Record<string, Record<string, (event?: unknown) => void>>)[key]![name]!;
}
// 기능 : 화면 문구로 현재 버튼을 찾는다.
function button(text: string) { const found = Array.from(app.element('.service-workspace').querySelectorAll('button')).find(node => node.textContent?.trim() === text); if (!found) throw new Error(text); return found; }
// 기능 : 동기 연속 입력 직후 제출한 전체 초안이 한 항목으로 저장되는지 검증한다.
it("G35 retains consecutive draft changes before the submit render", async () => {
  await app.navigate('/app/services?view=new'); await app.settle();
  const name = handler(app.element('[aria-label="Service Name"]'), 'onChange');
  const price = handler(app.element('[aria-label="Service Price"]'), 'onChange');
  const submit = handler(app.element('.service-editor form'), 'onSubmit');
  await act(async () => { name({target:{value:'연속 입력'}}); price({target:{value:'12.34'}}); submit({preventDefault(){}}); });
  await app.settle(); await app.settle();
  expect(app.element('.service-table').textContent).toContain('연속 입력');
  expect(app.element('.service-table tbody').children).toHaveLength(11);
});
// 기능 : 닫힌 폼의 Cancel이 새 방문의 폼을 닫지 않는지 검증한다.
it("G35 rejects a previous editor Cancel after reopening", async () => {
  await app.navigate('/app/services?view=new'); await app.settle(); const cancel = handler(button('Cancel'));
  await act(async () => cancel()); await app.navigate('/app/services?view=new'); await app.settle();
  const key = router.state.location.key; await act(async () => cancel());
  expect(router.state.location.key).toBe(key); expect(app.element('.service-editor')).toBeTruthy();
});
// 기능 : 성공한 요청의 예전 Retry가 의도적인 새 복사로 취급되지 않는지 검증한다.
it("G35 consumes failed template Retry exactly once", async () => {
  await app.choose('[aria-label="Service scenario"]','write-error'); await app.settle();
  await act(async () => button('View Templates').click()); await app.click('.service-add'); await app.settle();
  const retry = handler(button('Retry addition')); await act(async () => retry()); await app.settle();
  const id = app.element('.service-toast').dataset.serviceId;
  await act(async () => retry()); await app.settle(); expect(app.element('.service-toast').dataset.serviceId).toBe(id);
  await app.navigate('/app/services'); await app.settle(); expect(app.element('.service-table tbody').children).toHaveLength(11);
});
// 기능 : 조합 종료와 같은 처리 구간의 제출을 막고 다음 명시적 제출은 허용한다.
it("G35 blocks compositionend confirmation and keyCode229", async () => {
  await app.navigate('/app/services?view=new'); await app.settle(); await app.input('[aria-label="Service Name"]','한글'); await app.input('[aria-label="Service Price"]','0');
  const form = app.element('.service-editor form');
  await act(async () => { handler(form,'onCompositionStart')(); handler(form,'onCompositionEnd')(); handler(form,'onSubmit')({preventDefault(){}}); });
  await app.settle(); expect(router.state.location.search).toContain('view=new');
  await act(async () => { const event = new KeyboardEvent('keydown', {key:'Enter',keyCode:229,bubbles:true,cancelable:true}); form.dispatchEvent(event); expect(event.defaultPrevented).toBe(true); handler(form,'onSubmit')({preventDefault(){}}); });
  await app.settle(); expect(router.state.location.search).toContain('view=new');
  await act(async () => button('Save Service').click()); await app.settle(); await app.settle(); expect(app.element('.service-table tbody').children).toHaveLength(11);
});
// 기능 : 실제 이력·범위 변경 직후 React 정리 전에도 이전 저장·삭제·탐색을 차단한다.
it("G35 rejects controls immediately after history and scope changes", async () => {
  await app.navigate('/app/services?view=new&external=keep#origin'); await app.settle(); await app.input('[aria-label="Service Name"]','Stale'); await app.input('[aria-label="Service Price"]','1');
  const submit = handler(app.element('.service-editor form'),'onSubmit');
  await act(async () => { void router.navigate('/app/services?external=new#destination', {state:{from:'test'}}); submit({preventDefault(){}}); });
  await app.settle(); expect(router.state.location.hash).toBe('#destination'); expect(router.state.location.state).toEqual({from:'test'}); expect(app.element('.service-table tbody').children).toHaveLength(10);
  const remove = handler(app.element('.service-row-menu button:last-child'));
  await act(async () => { runtime.setWorkspace('studio-a-two'); remove(); }); await app.settle();
  expect(router.state.location.search).not.toContain('delete='); expect(app.element('.service-table tbody').children).toHaveLength(10);
});
// 기능 : 재열린 필터와 연속 검색 초안에 이전 제어가 덮어쓰지 못하게 한다.
it("G35 separates filter openings and commits only settled consecutive search", async () => {
  await act(async () => button('Filters').click()); const cancel = handler(button('Cancel')), apply = handler(button('Apply filters'));
  await act(async () => cancel()); await act(async () => button('Filters').click());
  await act(async () => { cancel(); apply(); }); expect(document.querySelector('[aria-label="Filter category"]')).not.toBeNull();
  await act(async () => button('Cancel').click());
  const input = app.element('[aria-label="Search services"]'), change = handler(input,'onChange');
  await act(async () => { change({target:{value:'Fly'}}); change({target:{value:'Flyer'}}); });
  expect(router.state.location.search).toContain('q=Flyer'); expect(app.element('.service-table tbody').children).toHaveLength(1);
  await act(async () => { handler(input,'onCompositionStart')(); handler(input,'onChange')({target:{value:'한글'}}); }); expect(router.state.location.search).toContain('q=Flyer');
  await act(async () => handler(input,'onCompositionEnd')()); expect(router.state.location.search).toContain(encodeURIComponent('한글'));
});
// 기능 : 복구된 조회 Retry는 다시 읽지 않으며 현재 Retry와 외부 초점을 구분한다.
it("G35 consumes only a current failed read and retains Retry focus", async () => {
  await app.choose('[aria-label="Service scenario"]','read-error'); await app.settle();
  const retryNode = button('Retry loading services'), retry = handler(retryNode);
  await act(async () => { retryNode.focus(); retry(); retry(); }); await app.settle();
  expect(document.activeElement?.getAttribute('aria-label')).toBe('Services query status'); const count = reads;
  await act(async () => { app.element('.app-track').focus(); retry(); }); await app.settle(); expect(reads).toBe(count); expect(document.activeElement).toBe(app.element('.app-track'));
});
// 기능 : 이전 안내의 닫기·편집은 연속 복사 후 새 생성 ID를 바꾸지 않는다.
it("G35 isolates success notices and preserves outside focus", async () => {
  await act(async () => button('View Templates').click()); await app.click('.service-add'); await app.settle();
  const oldClose = handler(app.element('[aria-label="Dismiss success"]')), oldEdit = handler(button('Click to edit'));
  await app.click('.service-add'); await act(async () => app.element('.app-track').focus()); await app.settle(); const id = app.element('.service-toast').dataset.serviceId;
  await act(async () => { oldClose(); oldEdit(); }); expect(app.element('.service-toast').dataset.serviceId).toBe(id); expect(router.state.location.search).toContain('templates'); expect(document.activeElement).toBe(app.element('.app-track'));
});
// 기능 : 진행 저장을 취소하면 일회 실패를 소비하지 않고 미저장 분류도 남기지 않는다.
it("G35 cancels a copy before failure consumption and rejects previous additions", async () => {
  await app.choose('[aria-label="Service scenario"]','write-error'); await app.settle(); await act(async () => button('View Templates').click());
  const add = handler(app.element('.service-add')); const close = handler(app.element('[aria-label="Close dialog"]'));
  await act(async () => { add(); close(); }); await app.settle(); await act(async () => button('View Templates').click());
  await act(async () => { add(); close(); }); await app.settle(); expect(document.querySelector('.service-toast')).toBeNull();
  await app.click('.service-add'); await app.settle(); expect(app.element('.service-templates [role="alert"]').textContent).toContain('preserved');
  const data = await store.read(scope(), new AbortController().signal); expect(data.services).toHaveLength(10); expect(data.categories).toHaveLength(4);
});
// 기능 : 저장 중 입력은 고정하고 정상 외부 publish는 초안을 지우지 않으며 오류를 첫 필드에 연결한다.
it("G35 validates fields, preserves drafts on publish and locks pending inputs", async () => {
  await app.navigate('/app/services?view=new'); await app.settle(); await act(async () => button('Save Service').click());
  const name = app.element('[aria-label="Service Name"]'); expect(document.activeElement).toBe(name); expect(name.getAttribute('aria-invalid')).toBe('true'); expect(document.getElementById(name.getAttribute('aria-describedby')!)?.textContent).toContain('name');
  await app.input('[aria-label="Service Name"]','Retained'); await app.input('[aria-label="Service Price"]','2');
  await act(async () => { await store.copy(scope(), 'service-template:backlog','external',new AbortController().signal); }); await app.settle(); expect(app.element<HTMLInputElement>('[aria-label="Service Name"]').value).toBe('Retained');
  const change = handler(app.element('[aria-label="Service Name"]'),'onChange'), submit = handler(app.element('.service-editor form'),'onSubmit');
  await act(async () => { submit({preventDefault(){}}); change({target:{value:'Overwritten'}}); submit({preventDefault(){}}); }); await app.settle(); await app.settle();
  expect(app.element('.service-table').textContent).toContain('Retained'); expect(app.element('.service-table').textContent).not.toContain('Overwritten'); expect(app.element('.service-table tbody').children).toHaveLength(12);
});
// 기능 : 이전 읽기의 AbortSignal과 이전 행 메뉴를 실제 이력 변경 순간에 차단한다.
it("G35 aborts the read before history cleanup and blocks a stale row action", async () => {
  const remove = handler(app.element('.service-row-menu button:last-child'));
  await app.choose('[aria-label="Service scenario"]','slow'); const signal = signals.at(-1)!;
  await act(async () => { void router.navigate('/app/services?external=next#origin'); expect(signal.aborted).toBe(true); remove(); });
  expect(router.state.location.search).toBe('?external=next'); await app.settle(1700);
  expect(app.element('.service-table tbody').children).toHaveLength(10);
});
// 기능 : 저장 뒤 ID 조회만 실패한 경우 재시도는 저장을 반복하지 않는다.
it("G35 retries saved ID lookup without creating another service", async () => {
  await app.navigate('/app/services?view=new'); await app.settle(); await app.input('[aria-label="Service Name"]','Committed'); await app.input('[aria-label="Service Price"]','1');
  const save = vi.spyOn(store,'save'); vi.spyOn(store,'current').mockImplementationOnce(() => { throw new Error('Lookup unavailable'); });
  await act(async () => button('Save Service').click()); await app.settle(); expect(app.element('.service-editor [role="alert"]').textContent).toContain('already saved');
  await act(async () => button('Save Service').click()); await app.settle(); await app.settle();
  expect(save).toHaveBeenCalledTimes(1); expect(app.element('.service-table tbody').children).toHaveLength(11);
});
// 기능 : 필터 밖 결과는 ID로 열 수 있고 저장 중 외부로 옮긴 초점은 유지한다.
it("G35 exposes a saved ID outside filters and keeps external focus", async () => {
  await app.navigate('/app/services?q=Flyer&view=new&external=keep#origin'); await app.settle(); await app.input('[aria-label="Service Name"]','Hidden result'); await app.input('[aria-label="Service Price"]','3');
  await act(async () => { button('Save Service').click(); app.element('.app-track').focus(); }); await app.settle(); await app.settle();
  expect(app.element('.service-saved').textContent).toContain('outside'); expect(document.activeElement).toBe(app.element('.app-track')); expect(router.state.location.search).toContain('q=Flyer'); expect(router.state.location.hash).toBe('#origin');
  await act(async () => button('View saved service').click()); await app.settle(); expect(app.element<HTMLInputElement>('[aria-label="Service Name"]').value).toBe('Hidden result');
});
// 기능 : 제한 역할 전환 뒤 이전 쓰기 제어를 거부하고 현재 member 읽기는 유지한다.
it("G35 preserves member reads while rejecting old owner writes", async () => {
  await act(async () => button('View Templates').click()); const add = handler(app.element('.service-add'));
  await act(async () => { const owner = runtime.getSnapshot().session!; runtime.openSession({...owner, role:'member',memberships:{'studio-a':{role:'member'}}}); add(); }); await app.settle();
  expect(app.element<HTMLButtonElement>('.service-add').disabled).toBe(true);
  await expect(store.copy(scope(),'service-template:backlog','member',new AbortController().signal)).rejects.toThrow('owner');
  const data = await store.read(scope(),new AbortController().signal); expect(data.services).toHaveLength(10); expect(data.categories).toHaveLength(4);
});
// 기능 : 재열린 삭제 확인창에 이전 Cancel을 적용하지 않고 다른 서비스는 보존한다.
it("G35 separates deletion targets and pending cancellation", async () => {
  await app.navigate('/app/services?delete=studio-a%3Aservice-seed-1'); await app.settle(); const cancel = handler(button('Cancel'));
  await act(async () => cancel()); await app.navigate('/app/services?delete=studio-a%3Aservice-seed-2'); await app.settle(); const key = router.state.location.key;
  await act(async () => cancel()); expect(router.state.location.key).toBe(key);
  await act(async () => button('Delete Service').click()); await app.settle(); await app.settle();
  expect(store.current(scope(),'studio-a:service-seed-1')).not.toBeNull(); expect(store.current(scope(),'studio-a:service-seed-2')).toBeNull(); expect(app.element('.service-table tbody').children).toHaveLength(9);
});
// 기능 : Retry 성공 시 사라진 버튼의 초점은 현재 안내로 옮기고 안내 Escape는 탐색기를 닫지 않는다.
it("G35 restores a removed Retry focus and dismisses only its tooltip", async () => {
  await app.choose('[aria-label="Service scenario"]','write-error'); await app.settle(); await act(async () => button('View Templates').click()); await app.click('.service-add'); await app.settle();
  await act(async () => { const retry = button('Retry addition'); retry.focus(); retry.click(); }); await app.settle();
  expect(document.activeElement).toBe(button('Click to edit'));
  const control = app.element('.service-add-control'), tooltip = control.querySelector<HTMLElement>('[role="tooltip"]')!;
  await act(async () => { control.querySelector<HTMLButtonElement>('button')!.focus(); control.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true})); });
  expect(tooltip.hidden).toBe(true); expect(document.querySelector('.service-templates')).not.toBeNull();
});
// 기능 : 저장 복귀의 예약 초점은 해당 목적지 이력에서만 현재 행으로 이동한다.
it("G35 restores a saved row focus and discards focus for a newer visit", async () => {
  await app.navigate('/app/services?view=new'); await app.settle(); await app.input('[aria-label="Service Name"]','Focus row'); await app.input('[aria-label="Service Price"]','5');
  await act(async () => { button('Save Service').focus(); button('Save Service').click(); }); await app.settle(); await app.settle();
  expect(document.activeElement?.textContent).toBe('Focus row');
  await app.navigate('/app/services?view=new'); await app.settle(); const cancel = handler(button('Cancel'));
  await act(async () => { cancel(); void router.navigate('/app/services?external=new'); app.element('.app-track').focus(); }); await app.settle();
  expect(document.activeElement).toBe(app.element('.app-track')); expect(router.state.location.search).toBe('?external=new');
});
// 기능 : 저장 후 연속 ID 조회 실패라도 이전 실패 회차의 Retry는 다음 회차를 실행하지 않는다.
it("G35 separates each failed lookup Retry while retaining the committed copy ID", async () => {
  await act(async () => button('View Templates').click()); const copy = vi.spyOn(store,'copy'); const current = vi.spyOn(store,'current');
  current.mockImplementationOnce(() => { throw new Error('First lookup failed'); }).mockImplementationOnce(() => { throw new Error('Second lookup failed'); });
  await app.click('.service-add'); await app.settle(); const oldRetry = handler(button('Retry addition'));
  await act(async () => oldRetry()); await app.settle(); expect(app.element('.service-templates [role="alert"]').textContent).toContain('already saved'); expect(current).toHaveBeenCalledTimes(2); const count = current.mock.calls.length;
  await act(async () => oldRetry()); await app.settle(); expect(current).toHaveBeenCalledTimes(count);
  await act(async () => button('Retry addition').click()); await app.settle(); expect(copy).toHaveBeenCalledTimes(1); expect(app.element('.service-toast').dataset.serviceId).toContain('service-created');
});
// 기능 : 새 편집 방문은 placeholder의 이전 가격/revision 대신 현재 ID 조회가 끝난 값으로 시작한다.
it("G35 initializes a new edit only from the current read revision", async () => {
  const row = store.current(scope(),'studio-a:service-seed-4')!;
  await act(async () => { await store.save(scope(),row.id,row.revision,{...row,price:'99'},'external-edit',new AbortController().signal); void router.navigate(`/app/services?edit=${encodeURIComponent(row.id)}`); });
  expect(document.querySelector('.service-editor')).toBeNull(); await app.settle();
  expect(app.element<HTMLInputElement>('[aria-label="Service Price"]').value).toBe('99.00'); await app.input('[aria-label="Service Name"]','Fresh edit'); await act(async () => button('Save Service').click()); await app.settle(); await app.settle(); expect(store.current(scope(),row.id)?.name).toBe('Fresh edit');
  await act(async () => { const copy = await store.copy(scope(),'service-template:backlog','new-target',new AbortController().signal); void router.navigate(`/app/services?edit=${encodeURIComponent(copy.id)}`); });
  expect(app.element('[role="status"]').textContent).toContain('Loading'); expect(document.body.textContent).not.toContain('This service view is unavailable'); await app.settle(); expect(app.element<HTMLInputElement>('[aria-label="Service Price"]').value).toBe('100.00');
});

// 기능 : 성공 안내를 닫은 소유 초점은 현재 추가 제어로 돌아가며 숨겨진 행은 검색으로 복구한다.
it("G35 restores dismissed success focus without taking outside focus", async () => {
  await act(async () => button('View Templates').click()); await app.click('.service-add'); await app.settle();
  const saved = app.element('.service-toast').dataset.serviceId!; const templateId = store.current(scope(),saved)!.templateId;
  const add = Array.from(document.querySelectorAll<HTMLElement>('[data-template-id]')).find(node => node.dataset.templateId === templateId)!.querySelector('button');
  await act(async () => { const dismiss = app.element('[aria-label="Dismiss success"]'); dismiss.focus(); dismiss.click(); });
  expect(document.activeElement === add).toBe(true);
  await app.click('.service-add'); await app.settle(); await app.input('[aria-label="Search templates"]','no matching template');
  await act(async () => { const dismiss = app.element('[aria-label="Dismiss success"]'); dismiss.focus(); dismiss.click(); });
  expect(document.activeElement).toBe(app.element('[aria-label="Search templates"]'));
  await app.input('[aria-label="Search templates"]',''); await app.click('.service-add'); await app.settle(); const dismiss = handler(app.element('[aria-label="Dismiss success"]'));
  await act(async () => { app.element('.app-track').focus(); dismiss(); }); expect(document.activeElement).toBe(app.element('.app-track'));
});

// 기능 : 재시도 중 사라진 버튼의 초점을 상태 영역에 유지하고 성공 후 실제 ID로 이동한다.
it("G35 keeps template Retry focus during its pending request", async () => {
  await app.choose('[aria-label="Service scenario"]','write-error'); await app.settle(); await act(async () => button('View Templates').click()); await app.click('.service-add'); await app.settle();
  const retry = button('Retry addition'); await act(async () => { retry.focus(); retry.click(); });
  expect(document.activeElement?.getAttribute('aria-label')).toBe('Template addition status'); expect(document.activeElement?.getAttribute('aria-busy')).toBe('true');
  await app.settle(); expect(document.activeElement).toBe(button('Click to edit'));
  vi.spyOn(store,'current').mockImplementationOnce(() => { throw new Error('Lookup unavailable'); });
  await app.click('.service-add'); await app.settle(); const currentRetry = button('Retry addition');
  await act(async () => { currentRetry.focus(); currentRetry.click(); app.element('.app-track').focus(); }); await app.settle(); expect(document.activeElement).toBe(app.element('.app-track'));
});

// 기능 : 저장 뒤 복귀 조회 실패는 확정 저장을 유지하고 현재 Retry로 소유 초점을 안내한다.
it("G35 restores close focus when the destination read fails", async () => {
  await app.navigate('/app/services?view=new&external=keep#origin'); await app.settle(); await app.input('[aria-label="Service Name"]','Saved before read failure'); await app.input('[aria-label="Service Price"]','4');
  const save = vi.spyOn(store,'save'); const read = vi.mocked(store.read).getMockImplementation()!; let failRead = true;
  vi.spyOn(store,'read').mockImplementation(async (...args) => { const data = await read(...args); if (failRead) throw new Error('Destination read failed'); return data; });
  await act(async () => { button('Save Service').focus(); button('Save Service').click(); }); await app.settle(); await app.settle();
  const retry = button('Retry loading services'); expect(document.activeElement === retry).toBe(true); expect(save).toHaveBeenCalledTimes(1);
  failRead = false; await act(async () => retry.click()); await app.settle();
  expect(document.activeElement?.getAttribute('aria-label')).toBe('Services query status'); expect(app.element('.service-table tbody').children).toHaveLength(11); expect(router.state.location.search).toContain('external=keep'); expect(router.state.location.hash).toBe('#origin'); expect(save).toHaveBeenCalledTimes(1);
});

// 기능 : 닫기 뒤 조회 실패가 외부 초점이나 같은 URL의 새 이력으로 소유권을 넘지 않는다.
it.each(['outside focus', 'new history'])("G35 abandons failed return focus after %s", async boundary => {
  await app.navigate('/app/services?view=new'); await app.settle();
  const read = vi.mocked(store.read).getMockImplementation()!;
  vi.spyOn(store,'read').mockImplementation(async (...args) => { await read(...args); throw new Error('Return read failed'); });
  await act(async () => { button('Cancel').focus(); button('Cancel').click(); });
  const destination = router.state.location.key;
  await act(async () => { if (boundary === 'new history') void router.navigate('/app/services'); app.element('.app-track').focus(); });
  await app.settle(); expect(button('Retry loading services')).toBeTruthy(); expect(document.activeElement).toBe(app.element('.app-track'));
  expect(router.state.location.key === destination).toBe(boundary === 'outside focus');
});
