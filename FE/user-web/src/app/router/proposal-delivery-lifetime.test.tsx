import { act } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
import * as proposals from "@/features/proposals";
import { router } from "./router";
const factory=proposals.createProposalStore;
let store:ReturnType<typeof factory>, runtime:Parameters<typeof factory>[0];
// 기능 : 실제 저장소와 실행 범위를 관찰해 이전 이벤트의 저장 부작용을 확인한다.
beforeEach(function observe(){vi.spyOn(proposals,'createProposalStore').mockImplementation((...args)=>{const instance=factory(...args);const read=instance.read;vi.spyOn(instance,"read").mockImplementation((...input)=>{runtime=args[0];store=instance;return read(...input);});return instance;});});
const app=setupPreviewApp('/app/proposals',true);
// 기능 : 이전 렌더가 가진 콜백을 실제 이력 변경 직후 재호출한다.
function handler(node:HTMLElement,name='onClick'){const key=Object.keys(node).find(key=>key.startsWith('__reactProps'))!;return (node as unknown as Record<string,Record<string,(event?:unknown)=>void>>)[key]![name]!;}
// 기능 : 현재 표시 문구의 제어를 찾는다.
function button(text:string){const found=Array.from(document.querySelectorAll<HTMLButtonElement>('button')).find(row=>row.textContent?.trim()===text);if(!found)throw new Error(text);return found;}
// 기능 : 같은 사용자·작업공간의 읽기 범위를 구성한다.
function scope(){const s=runtime.getSnapshot();return {actorId:s.session!.id,workspaceId:s.workspaceId!,revision:s.revision};}
// 기능 : 관찰된 지원 템플릿으로 입력 단계에 진입한다.
async function open(){await app.settle();await act(async()=>button('Create a Proposal').click());await app.waitFor(()=>expect(document.querySelector('.proposal-catalog')).not.toBeNull());await app.click('[aria-label="Preview Creative Design Brief"]');await act(async()=>button('Use Template').click());}
// 기능 : 현재 생성 경로로 같은 Drafted 문서 편집기를 준비한다.
async function create(){await open();await app.choose('[aria-label="Proposal Client"]','studio-a:client-doe');await app.choose('[aria-label="Proposal Project"]','studio-a:team-project-2');await act(async()=>button('Create Proposal').click());await app.waitFor(()=>expect(document.querySelector('.proposal-style-editor')).not.toBeNull());}
// 기능 : 발송 확인을 연 뒤 현재 확인의 실제 제출을 실행한다.
async function confirmDelivery(){await act(async()=>button('Review delivery').click());await app.click('.proposal-send form button[type="submit"]');}
// 기능 : 만료 입력·월 연속 이동·이전 달력과 재열기 이벤트의 저장 경계를 검사한다.
it('G38 isolates expiration openings and advances every month intent',async()=>{
 await create();await app.click('[data-proposal-open="expiration"]');const oldClose=handler(button('Cancel Expiration'));await app.input('[aria-label="Proposal expiration date"]','2028-01-31');await app.click('[aria-label="Open expiration calendar"]');const day=handler(app.element('[aria-label="2028-01-01"]')),next=handler(app.element('[aria-label="Next expiration month"]'));await act(async()=>{next();next();day();});expect(document.querySelector('.proposal-calendar strong')?.textContent).toBe('March 2028');expect(app.element<HTMLInputElement>('[aria-label="Proposal expiration date"]').value).toBe('2028-01-31');
 await act(async()=>oldClose());await app.click('[data-proposal-open="expiration"]');await act(async()=>{oldClose();next();day();});expect(document.querySelector('.proposal-expiration')).not.toBeNull();const input=handler(app.element('[aria-label="Proposal expiration date"]'),'onChange'),submit=handler(app.element('.proposal-expiration form'),'onSubmit');await act(async()=>{input({target:{value:'2028-02-29'}});submit({preventDefault(){}});submit({preventDefault(){}});});await app.settle();const row=store.current(scope(),app.element('.proposal-editor-screen').dataset.proposalId!)!;expect(row.expirationDate).toBe('2028-02-29');expect(row.revision).toBe(1);
});
// 기능 : 잘못된 날짜·지원 월 범위·조합 종료와 229 확정은 저장으로 통과하지 않는다.
it('G38 validates expiration and blocks composition confirmation',async()=>{
 await create();await app.click('[data-proposal-open="expiration"]');await app.input('[aria-label="Proposal expiration date"]','2027-02-29');await act(async()=>button('Confirm Expiration Date').click());expect(document.activeElement).toBe(app.element('[aria-label="Proposal expiration date"]'));expect(document.querySelector('[aria-invalid="true"]')).not.toBeNull();await app.input('[aria-label="Proposal expiration date"]','9998-12-31');await app.click('[aria-label="Open expiration calendar"]');const next=handler(app.element('[aria-label="Next expiration month"]'));await act(async()=>next());expect(document.querySelector('.proposal-calendar strong')?.textContent).toBe('December 9998');
 const form=app.element('.proposal-expiration form'),submit=handler(form,'onSubmit');await act(async()=>{handler(form,'onCompositionStart')();handler(form,'onCompositionEnd')();submit({preventDefault(){}});});await act(async()=>{handler(form,'onKeyDown')({key:'Enter',keyCode:229,nativeEvent:{},preventDefault(){}});submit({preventDefault(){}});});expect(store.current(scope(),app.element('.proposal-editor-screen').dataset.proposalId!)!.revision).toBe(0);
});
// 기능 : 연속 메일 입력과 최초 제출 snapshot을 보존하고 이전 Done·Close로 새 Reminder를 닫지 않는다.
it('G38 snapshots consecutive send input and separates new reminder',async()=>{
 await create();await app.click('[data-proposal-open="send"]');const subject=handler(app.element('[aria-label="Proposal email Subject"]'),'onChange'),body=handler(app.element('[aria-label="Proposal email body"]'),'onChange'),period=handler(app.element('[aria-label="Send expiration period"]'),'onChange'),submit=handler(app.element('.proposal-send form'),'onSubmit');const oldClose=handler(button('Cancel Send'));
 await act(async()=>{subject({target:{value:'첫 제목'}});body({target:{value:'첫 본문'}});period({target:{value:'7'}});submit({preventDefault(){}});});
 expect(document.querySelector('.proposal-delivery-review')?.textContent).toContain('첫 본문');
 expect(store.current(scope(),app.element('.proposal-editor-screen').dataset.proposalId!)!.deliveries).toHaveLength(0);
 const confirm=handler(app.element('.proposal-send form'),'onSubmit');
 await act(async()=>{confirm({preventDefault(){}});body({target:{value:'pending overwrite'}});confirm({preventDefault(){}});});await app.waitFor(()=>expect(document.querySelector('[data-send-result]')).not.toBeNull());let row=store.current(scope(),app.element('.proposal-editor-screen').dataset.proposalId!)!;expect(row.deliveries).toHaveLength(1);expect(row.deliveries[0]).toMatchObject({subject:'첫 제목',body:'첫 본문'});const done=handler(button('Done'));await act(async()=>done());await app.waitFor(()=>expect(app.element<HTMLButtonElement>('[data-proposal-open="send"]').disabled).toBe(false));await app.click('[data-proposal-open="send"]');await act(async()=>{done();oldClose();submit({preventDefault(){}});});expect(document.querySelector('.proposal-send form')).not.toBeNull();await confirmDelivery();await app.waitFor(()=>expect(document.querySelector('[data-send-result]')).not.toBeNull());row=store.current(scope(),row.id)!;expect(row.deliveries).toHaveLength(2);expect(row.deliveries[0]!.id).not.toBe(row.deliveries[1]!.id);
});
// 기능 : 확정 발송 후 ID 조회 실패는 같은 delivery를 유지한 조회 재시도로만 복구한다.
it('G38 retries only lookup after committed send and preserves external focus',async()=>{
 await create();await app.click('[data-proposal-open="send"]');const original=store.current;let failed=false;vi.spyOn(store,'current').mockImplementation((scope,id)=>{const row=original(scope,id);if(row?.deliveries.length&&!failed){failed=true;throw new Error('lookup unavailable');}return row;});const send=vi.spyOn(store,'send');await confirmDelivery();await app.waitFor(()=>expect(document.body.textContent).toContain('The delivery was recorded. Reload the proposal to see its status.'));expect(send).toHaveBeenCalledTimes(1);const retry=handler(button('Retry proposal lookup'));const external=app.element('[aria-label="Workspace proposals"]');await act(async()=>{external.focus();retry();retry();});await app.waitFor(()=>expect(document.querySelector('[data-send-result]')).not.toBeNull());expect(document.activeElement).toBe(external);expect(send).toHaveBeenCalledTimes(1);expect(original(scope(),app.element('.proposal-editor-screen').dataset.proposalId!)!.deliveries).toHaveLength(1);
});
// 기능 : 정상 발송 뒤 목록 재조회 오류가 성공 모달과 같은 발송 ID를 지우지 않는다.
it('G38 retains committed result through publication read failure',async()=>{
 await create();await app.click('[data-proposal-open="send"]');vi.mocked(store.read).mockRejectedValueOnce(new Error('post-send read unavailable'));await confirmDelivery();await app.waitFor(()=>expect(document.body.textContent).toContain('Unable to load proposals.'));expect(document.querySelector('[data-send-result]')).not.toBeNull();const id=app.element('.proposal-editor-screen').dataset.proposalId!;await act(async()=>button('Retry loading proposals').click());await app.waitFor(()=>expect(document.body.textContent).not.toContain('Unable to load proposals.'));expect(store.current(scope(),id)!.deliveries).toHaveLength(1);
});
// 기능 : 발송 실패의 동일 의도 재시도와 즉시 이력 이탈·취소를 구분한다.
it('G38 preserves retry intent and rejects departed send callbacks',async()=>{
 await create();await app.choose('[aria-label="Proposal scenario"]','write-error');await app.waitFor(()=>expect(app.element<HTMLButtonElement>('[data-proposal-open="send"]').disabled).toBe(false));await app.click('[data-proposal-open="send"]');const send=vi.spyOn(store,'send');await confirmDelivery();await app.waitFor(()=>expect(document.querySelector('.proposal-send [role="alert"]')).not.toBeNull());await act(async () => button("Retry saving delivery").click());await app.waitFor(()=>expect(document.querySelector('[data-send-result]')).not.toBeNull());expect(send.mock.calls[0]![4]).toBe(send.mock.calls[1]![4]);await act(async()=>button('Done').click());await app.waitFor(()=>expect(app.element<HTMLButtonElement>('[data-proposal-open="send"]').disabled).toBe(false));await app.click('[data-proposal-open="send"]');const submit=handler(app.element('.proposal-send form'),'onSubmit'),close=handler(button('Cancel Send'));await act(async()=>{void router.navigate('/app/proposals?keep=value#after');submit({preventDefault(){}});close();});await app.settle();expect(send).toHaveBeenCalledTimes(2);expect(router.state.location.hash).toBe('#after');
});
// 기능 : 조합 확정·취소된 발송은 일회 실패를 소비하지 않고 새 발송의 오류 초점과 입력을 보존한다.
it('G38 blocks IME submit and cancels before consuming the one-shot failure',async()=>{
 await create();await app.choose('[aria-label="Proposal scenario"]','write-error');await app.waitFor(()=>expect(app.element<HTMLButtonElement>('[data-proposal-open="send"]').disabled).toBe(false));await app.click('[data-proposal-open="send"]');const form=app.element('.proposal-send form'),submit=handler(form,'onSubmit'),send=vi.spyOn(store,'send');await act(async()=>{handler(form,'onCompositionStart')();handler(form,'onCompositionEnd')();submit({preventDefault(){}});});await act(async()=>{handler(form,'onKeyDown')({key:'Enter',keyCode:229,nativeEvent:{},preventDefault(){}});submit({preventDefault(){}});});expect(send).not.toHaveBeenCalled();await act(async()=>{submit({preventDefault(){}});button('Cancel Send').click();});await app.settle();await app.click('[data-proposal-open="send"]');await app.input('[aria-label="Proposal email Subject"]','');await act(async()=>button('Review delivery').click());await app.settle();expect(document.activeElement).toBe(app.element('[aria-label="Proposal email Subject"]'));await app.input('[aria-label="Proposal email Subject"]','new valid intent');await confirmDelivery();await app.waitFor(()=>expect(document.querySelector('.proposal-send [role="alert"]')).not.toBeNull());expect(document.querySelector('[data-send-result]')).toBeNull();expect(send).toHaveBeenCalledTimes(1);
});
// 기능 : 이전 성공 안내 닫기와 중첩 미리보기 닫기는 다음 안내·미리보기의 초점을 빼앗지 않는다.
it('G38 separates notice and nested preview lifetimes',async()=>{
 await create();await app.click('[data-proposal-open="expiration"]');await act(async()=>button('Confirm Expiration Date').click());await app.waitFor(()=>expect(document.querySelector('[aria-label="Dismiss proposal notice"]')).not.toBeNull());const dismiss=handler(app.element('[aria-label="Dismiss proposal notice"]'));await app.waitFor(()=>expect(app.element<HTMLButtonElement>('[data-proposal-open="send"]').disabled).toBe(false));await app.click('[data-proposal-open="send"]');await act(async()=>button('Show Email Preview').click());await act(async()=>button('View Proposal').click());const close=handler(app.element('.proposal-preview-dialog .dialog__close'));await act(async()=>close());await act(async()=>button('View Proposal').click());await act(async()=>close());expect(document.querySelector('.proposal-preview-dialog')).not.toBeNull();await app.click('.proposal-preview-dialog .dialog__close');await confirmDelivery();await app.waitFor(()=>expect(document.querySelector('[data-send-result]')).not.toBeNull());await act(async()=>dismiss());expect(document.querySelector('.proposal-toast')?.textContent).toContain('Proposal delivery recorded');
});
// 기능 : 정상 publish 뒤 조회 중·오류에서도 문서 미리보기만 닫고 재열기와 외부 초점을 보존한다.
it.each(['loading','error'])('extra review G38 closes its nested preview during %s',async(phase)=>{
 await create();const id=app.element('.proposal-editor-screen').dataset.proposalId!;await app.click('[data-proposal-open="send"]');await act(async()=>button('Show Email Preview').click());await act(async()=>button('View Proposal').click());const close=handler(app.element('.proposal-preview-dialog .dialog__close'));
 if(phase==='error')vi.mocked(store.read).mockRejectedValueOnce(new Error('preview publication read unavailable'));
 await act(async()=>{await store.create(scope(),{templateId:'proposal-template:creative-design',clientId:'studio-a:client-doe',clientName:'',clientEmail:'',projectId:'studio-a:team-project-2',projectName:''},crypto.randomUUID(),new AbortController().signal);});
 if(phase==='error')await app.waitFor(()=>expect(document.body.textContent).toContain('Unable to load proposals.'));
 expect(app.element<HTMLFieldSetElement>('.proposal-send fieldset').disabled).toBe(true);const external=app.element('[aria-label="Workspace proposals"]');await act(async()=>{external.focus();close();});expect(document.querySelector('.proposal-preview-dialog')).toBeNull();expect(document.querySelector('.proposal-send')).not.toBeNull();expect(document.activeElement).toBe(external);
 if(phase==='error')await act(async()=>button('Retry loading proposals').click());await app.waitFor(()=>expect(app.element<HTMLFieldSetElement>('.proposal-send fieldset').disabled).toBe(false));await act(async()=>button('View Proposal').click());await act(async()=>close());expect(document.querySelector('.proposal-preview-dialog')).not.toBeNull();await app.click('.proposal-preview-dialog .dialog__close');expect(store.current(scope(),id)!.deliveries).toHaveLength(0);
});
// 기능 : 실제 새 이력이 시작되면 이전 메일 미리보기의 브랜드 링크가 목적지와 복귀 문맥을 덮지 않는다.
it('extra review G38 rejects a departed preview brand link',async()=>{
 await create();await app.click('[data-proposal-open="send"]');await act(async()=>button('Show Email Preview').click());const link=app.element<HTMLAnchorElement>('.proposal-preview-links a');await act(async()=>{void router.navigate('/app/proposals?extra=keep#destination',{state:{sentinel:'keep'}});link.click();});expect(router.state.location.pathname+router.state.location.search+router.state.location.hash).toBe('/app/proposals?extra=keep#destination');expect(router.state.location.state).toEqual({sentinel:'keep'});
});
// 기능 : 미리보기 닫기의 소유 초점은 조회 대기 중 제목을 거쳐 복귀하되 중간에 옮긴 외부 초점을 보존한다.
it('extra review G38 restores an owned preview focus after publication',async()=>{
 await create();const original=store.current(scope(),app.element('.proposal-editor-screen').dataset.proposalId!)!;await app.click('[data-proposal-open="send"]');await act(async()=>button('Show Email Preview').click());
 for(const leave of [false,true]){
  await act(async()=>{button('View Proposal').focus();button('View Proposal').click();});await act(async()=>{await store.create(scope(),{templateId:original.templateId,clientId:original.clientId,projectId:original.projectId,clientName:'',clientEmail:'',projectName:''},crypto.randomUUID(),new AbortController().signal);});expect(app.element<HTMLFieldSetElement>('.proposal-send fieldset').disabled).toBe(true);await app.click('.proposal-preview-dialog .dialog__close');expect(document.activeElement===app.element('.proposal-send > .dialog__surface > .dialog__content > h2')).toBe(true);
  const external=app.element('[aria-label="Workspace proposals"]');if(leave)await act(async()=>external.focus());await app.waitFor(()=>expect(app.element<HTMLFieldSetElement>('.proposal-send fieldset').disabled).toBe(false));expect(document.activeElement).toBe(leave?external:button('View Proposal'));
 }
 expect(store.current(scope(),original.id)).toEqual(original);
});

// 기능 : 실패한 발송에서 초안을 수정하면 이전 오류가 지워지고 다음 확인이 독립 의도가 되는지 검사한다.
it('TG18 clears a failed delivery after changing its draft', async () => {
  await create();
  await app.choose('[aria-label="Proposal scenario"]', 'write-error');
  await app.waitFor(() => expect(app.element<HTMLButtonElement>('[data-proposal-open="send"]').disabled).toBe(false));
  await app.click('[data-proposal-open="send"]');
  const send = vi.spyOn(store, 'send');
  await confirmDelivery();
  await app.waitFor(() => expect(document.querySelector('.proposal-send [role="alert"]')).not.toBeNull());

  await act(async () => button('Back to email').click());
  await app.input('[aria-label="Proposal email Subject"]', 'Updated delivery subject');
  expect(document.querySelector('.proposal-send [role="alert"]')).toBeNull();
  await confirmDelivery();
  await app.waitFor(() => expect(document.querySelector('[data-send-result]')).not.toBeNull());

  const id = app.element('.proposal-editor-screen').dataset.proposalId!;
  expect(send).toHaveBeenCalledTimes(2);
  expect(send.mock.calls[0]![4]).not.toBe(send.mock.calls[1]![4]);
  expect(store.current(scope(), id)?.deliveries).toMatchObject([{ subject: 'Updated delivery subject' }]);
});
