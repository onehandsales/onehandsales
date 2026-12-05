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
// 기능 : 렌더 전 세 입력과 제출을 연속 호출해 전체 생성 snapshot을 검증한다.
it('G36 retains consecutive client and project input before submission',async()=>{
 await open();await app.choose('[aria-label="Proposal Client"]','new');
 const name=handler(app.element('[aria-label="Proposal Client Name"]'),'onChange'),email=handler(app.element('[aria-label="Proposal Client Email"]'),'onChange'),project=handler(app.element('[aria-label="Proposal Project Name"]'),'onChange'),submit=handler(app.element('.proposal-create form'),'onSubmit');
 await act(async()=>{name({target:{value:'연속 고객'}});email({target:{value:'draft@example.test'}});project({target:{value:'연속 프로젝트'}});submit({preventDefault(){}});submit({preventDefault(){}});});
 await app.waitFor(()=>expect(document.querySelector('.proposal-editor-screen')).not.toBeNull());
 const id=app.element('.proposal-editor-screen').dataset.proposalId!;const saved=store.current(scope(),id)!;expect(saved.recipient.email).toBe('draft@example.test');expect(saved.recipient.name).toBe('연속 고객');expect((await store.read(scope(),new AbortController().signal)).proposals).toHaveLength(1);
});
// 기능 : 템플릿 전환 이전 Close와 재열기 이전 Cancel이 새 초안을 버리지 못하게 한다.
it('G36 isolates browser transitions and previous Cancel',async()=>{
 await open();const cancel=handler(button('Cancel'));await act(async()=>button('▦ Change Template').click());const close=handler(app.element('.proposal-template-browser .dialog__close'));await app.click('[aria-label="Preview Creative Design Brief"]');await act(async()=>close());expect(document.querySelector('.proposal-template-browser')).not.toBeNull();
 await act(async()=>button('Use Template').click());await act(async()=>cancel());expect(document.querySelector('.proposal-create')).not.toBeNull();await act(async()=>button('Cancel').click());await open();await act(async()=>cancel());expect(document.querySelector('.proposal-create')).not.toBeNull();
});
// 기능 : 조합 종료 확정과 229 키가 같은 처리 구간에서 제출로 이어지지 않게 한다.
it('G36 blocks compositionend and keyCode229 confirmation',async()=>{
 await open();await app.choose('[aria-label="Proposal Client"]','studio-a:client-doe');await app.choose('[aria-label="Proposal Project"]','studio-a:team-project-2');const form=app.element('.proposal-create form');
 await act(async()=>{handler(form,'onCompositionStart')();handler(form,'onCompositionEnd')();handler(form,'onSubmit')({preventDefault(){}});});await app.settle();expect(document.querySelector('.proposal-create')).not.toBeNull();
 await act(async()=>{form.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',keyCode:229,bubbles:true,cancelable:true}));handler(form,'onSubmit')({preventDefault(){}});});await app.settle();expect((await store.read(scope(),new AbortController().signal)).proposals).toHaveLength(0);
});
// 기능 : 실제 이력 변경과 같은 작업 구간의 이전 저장을 거부한다.
it('G36 rejects submit immediately after actual navigation',async()=>{
 await open();await app.choose('[aria-label="Proposal Client"]','studio-a:client-doe');await app.choose('[aria-label="Proposal Project"]','studio-a:team-project-2');const submit=handler(app.element('.proposal-create form'),'onSubmit');
 await act(async()=>{void router.navigate('/app/proposals?external=keep#destination',{state:{marker:'preserve'}});submit({preventDefault(){}});});await app.settle();expect(router.state.location.hash).toBe('#destination');expect(router.state.location.state).toEqual({marker:'preserve'});expect((await store.read(scope(),new AbortController().signal)).proposals).toHaveLength(0);
});
// 기능 : 복구된 조회의 예전 Retry는 새 조회를 시작하지 않는다.
it('G36 consumes only the failed query Retry',async()=>{
 await app.choose('[aria-label="Proposal scenario"]','read-error');await app.settle();const retry=handler(button('Retry loading proposals'));await act(async()=>retry());await app.settle();await app.settle();const read=vi.spyOn(store,'read');const before=read.mock.calls.length;await act(async()=>retry());await app.settle();expect(read.mock.calls.length).toBe(before);
});
// 기능 : 조합 중 검색과 연속 입력은 마지막 값만 적용하고 외부 URL 문맥을 보존한다.
it('G36 commits only settled search and preserves query hash state',async()=>{
 await app.navigate('/app/proposals?q=seed&external=keep#origin');await app.settle();const input=app.element('[aria-label="Search proposals"]');
 await act(async()=>{handler(input,'onCompositionStart')();handler(input,'onChange')({target:{value:'한'}});handler(input,'onChange')({target:{value:'한글'}});});expect(router.state.location.search).toContain('q=seed');
 await act(async()=>handler(input,'onCompositionEnd')());await app.settle();expect(new URLSearchParams(router.state.location.search).get('q')).toBe('한글');expect(router.state.location.search).toContain('external=keep');expect(router.state.location.hash).toBe('#origin');
});
// 기능 : 오류 초점과 생성 닫기 뒤 조회 대기 초점이 현재 소유 범위를 따르는지 확인한다.
it('G36 focuses the first invalid input and restores the current creation origin',async()=>{
 await open();await act(async()=>button('Create Proposal').click());expect(document.activeElement===app.element('[aria-label="Proposal Client"]')).toBe(true);
 await act(async()=>{button('Cancel').focus();button('Cancel').click();});await app.settle();await app.settle();expect(document.activeElement===button('Create a Proposal')).toBe(true);
});
// 기능 : 생성 확정 뒤 조회 오류에서는 입력·템플릿을 고정하고 같은 ID 조회 또는 닫기만 허용한다.
it.each(['retry','close'])('extra review G36 freezes a committed creation before %s',async(action)=>{
 await open();await app.choose('[aria-label="Proposal Client"]','studio-a:client-doe');await app.choose('[aria-label="Proposal Project"]','studio-a:team-project-2');
 const browse=handler(button('▦ Change Template')),change=handler(app.element('[aria-label="Proposal Client"]'),'onChange'),submit=handler(app.element('.proposal-create form'),'onSubmit');
 const original=store.current;let savedId='';vi.spyOn(store,'current').mockImplementation((scope,id)=>{const row=original(scope,id);if(row&&!savedId){savedId=id;throw new Error('created proposal lookup unavailable');}return row;});const create=vi.spyOn(store,'create');
 await act(async()=>submit({preventDefault(){}}));await app.waitFor(()=>expect(document.querySelector('.proposal-create [role="alert"]')?.textContent).toContain('created proposal lookup unavailable'));
 await act(async()=>{browse();change({target:{value:'new'}});submit({preventDefault(){}});});
 expect(document.querySelector('.proposal-create')).not.toBeNull();expect(document.querySelector('.proposal-template-browser')).toBeNull();expect(app.element<HTMLFieldSetElement>('.proposal-create fieldset').disabled).toBe(true);expect(app.element<HTMLSelectElement>('[aria-label="Proposal Client"]').value).toBe('studio-a:client-doe');expect(document.body.textContent).toContain('The proposal was created. Retry only the saved proposal lookup.');
 const saved=original(scope(),savedId)!;expect(saved.recipient.email).toBeTruthy();
 if(action==='retry'){const retry=handler(app.element('.proposal-create form'),'onSubmit');await act(async()=>{retry({preventDefault(){}});retry({preventDefault(){}});});await app.waitFor(()=>expect(document.querySelector('.proposal-editor-screen')?.getAttribute('data-proposal-id')).toBe(savedId));}
 else {await act(async()=>button('Cancel').click());await app.waitFor(()=>expect(document.querySelector('.proposal-create')).toBeNull());}
 expect(create).toHaveBeenCalledTimes(1);expect(original(scope(),savedId)).toEqual(saved);await act(async()=>expect((await store.read(scope(),new AbortController().signal)).proposals).toHaveLength(1));
});
