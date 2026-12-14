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
// 기능 : 렌더 전 RGB·알파·저장이 모든 입력과 한 번의 저장을 보존한다.
it('G37 snapshots consecutive channels and zero alpha once',async()=>{
 await create();await app.click('[aria-label="Title Color"]');const r=handler(app.element('[aria-label="Color R"]'),'onChange'),g=handler(app.element('[aria-label="Color G"]'),'onChange'),b=handler(app.element('[aria-label="Color B"]'),'onChange'),a=handler(app.element('[aria-label="Color A"]'),'onChange'),save=handler(button('Apply Color'));
 await act(async()=>{r({target:{value:'23'}});g({target:{value:'179'}});b({target:{value:'144'}});a({target:{value:'0'}});save();save();});await app.settle();const row=store.current(scope(),app.element('.proposal-editor-screen').dataset.proposalId!)!;expect(row.style.title).toEqual({hex:'17B390',alpha:0});expect(row.revision).toBe(1);
});
// 기능 : 이전 Apply·Close·Cancel과 조합 확정이 새 색 또는 잘못된 색을 저장하지 못한다.
it('G37 rejects invalid stale apply and previous picker controls',async()=>{
 await create();await app.click('[aria-label="Title Color"]');const oldApply=handler(button('Apply Color')),oldClose=handler(button('Close color picker'));await app.input('[aria-label="Color Hex"]','bad');await act(async()=>oldApply());expect(document.querySelector('.proposal-color-picker')).not.toBeNull();expect(store.current(scope(),app.element('.proposal-editor-screen').dataset.proposalId!)!.revision).toBe(0);
 await act(async()=>button('Close color picker').click());await app.click('[aria-label="Title Color"]');await act(async()=>oldClose());expect(document.querySelector('.proposal-color-picker')).not.toBeNull();await app.input('[aria-label="Color Hex"]','17B390');const picker=app.element('.proposal-color-picker');await act(async()=>{handler(picker,'onCompositionStart')();handler(picker,'onCompositionEnd')();handler(button('Apply Color'))();});await app.settle();expect(store.current(scope(),app.element('.proposal-editor-screen').dataset.proposalId!)!.revision).toBe(0);
 const cancel=handler(button('Cancel Style'));await act(async()=>cancel());await app.input('[aria-label="Bottom Border Width"]','3');await act(async()=>cancel());expect(app.element<HTMLInputElement>('[aria-label="Bottom Border Width"]').value).toBe('3');
});
// 기능 : 선택기 정리와 저장 완료가 외부 초점을 가져가지 않는다.
it('G37 preserves external focus on picker close and saves',async()=>{
 await create();await app.click('[aria-label="Title Color"]');const close=handler(button('Close color picker'));await act(async()=>{button('Preview').focus();close();});expect(document.activeElement).toBe(button('Preview'));
 await app.input('[aria-label="Bottom Border Width"]','3');await act(async()=>{button('Save Style').focus();button('Save Style').click();button('Preview').focus();});await app.settle();expect(document.activeElement).toBe(button('Preview'));
});
// 기능 : 이전 이미지 제어·늦은 디코딩·실패 교체·다른 입력과 파일 원자 저장을 확인한다.
it('G37 isolates image decoding and preserves latest style and previous cover',async()=>{
 await create();let finish!:(value:ImageBitmap)=>void;const close=vi.fn();const decode=vi.fn().mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve;})).mockResolvedValue({close});vi.stubGlobal('createImageBitmap',decode);
 const first=new File(['first'],'first.png',{type:'image/png'}),second=new File(['second'],'second.png',{type:'image/png'});const select=handler(app.element('[aria-label="Proposal cover image"]'),'onChange'),remove=handler(button('Remove cover image'));await act(async()=>select({target:{files:[first],value:''}}));await app.input('[aria-label="Bottom Border Width"]','4');const save=handler(button('Save Style'));await act(async()=>save());expect(store.current(scope(),app.element('.proposal-editor-screen').dataset.proposalId!)!.revision).toBe(0);
 await act(async()=>select({target:{files:[second],value:''}}));await act(async()=>{finish({close} as unknown as ImageBitmap);remove();});expect(close).toHaveBeenCalledTimes(2);await act(async()=>button('Save Style').click());await app.settle();let row=store.current(scope(),app.element('.proposal-editor-screen').dataset.proposalId!)!;expect(row.style.image).toBe(second);expect(row.style.borderWidth).toBe(4);
 await app.waitFor(()=>expect(app.element<HTMLInputElement>('[aria-label="Proposal cover image"]').disabled).toBe(false));decode.mockRejectedValueOnce(new Error('decode'));await act(async()=>handler(app.element('[aria-label="Proposal cover image"]'),'onChange')({target:{files:[first],value:''}}));expect(document.body.textContent).toContain('Unable to read this image');await act(async()=>button('Keep previous image').click());row=store.current(scope(),row.id)!;expect(row.style.image).toBe(second);
});
// 기능 : 실제 이력 변경 직후 이전 스타일 저장과 Cancel을 거부한다.
it('G37 rejects old controls immediately after navigation',async()=>{
 await create();await app.input('[aria-label="Bottom Border Width"]','5');const id=app.element('.proposal-editor-screen').dataset.proposalId!;const save=handler(button('Save Style')),cancel=handler(button('Cancel Style'));await act(async()=>{void router.navigate('/app/proposals?external=keep#destination');save();cancel();});await app.settle();expect(store.current(scope(),id)!.style.borderWidth).toBe(1);expect(router.state.location.hash).toBe('#destination');
});

// 기능 : 외부 정상 저장이 초안을 지우거나 오래된 revision의 저장을 덮어쓰지 않게 한다.
it('G37 retains the draft but rejects a conflicting external style revision',async()=>{
 await create();const id=app.element('.proposal-editor-screen').dataset.proposalId!;await app.input('[aria-label="Bottom Border Width"]','5');const original=store.current(scope(),id)!;await act(async()=>{await store.saveStyle(scope(),id,original.revision,{...original.style,borderWidth:2},'external',new AbortController().signal);});await app.waitFor(()=>expect(app.element<HTMLInputElement>('[aria-label="Bottom Border Width"]').disabled).toBe(false));expect(app.element<HTMLInputElement>('[aria-label="Bottom Border Width"]').value).toBe('5');await act(async()=>button('Save Style').click());await app.settle();expect(store.current(scope(),id)!.style.borderWidth).toBe(2);expect(document.querySelector('.proposal-style-editor [role="alert"]')).not.toBeNull();
});
// 기능 : 취소 뒤 늦은 디코딩과 이전 미리보기 Close를 차단하고 생성 URL을 해제한다.
it('G37 cleans local URLs and isolates cancelled reads and preview openings',async()=>{
 await create();const BaseURL=URL;const created:string[]=[];const revoked:string[]=[];vi.stubGlobal('URL',class extends BaseURL {static createObjectURL(){const url=`blob:proposal-${created.length}`;created.push(url);return url;}static revokeObjectURL(url:string){revoked.push(url);}});
 let finish!:(value:ImageBitmap)=>void;const bitmap={close:vi.fn()} as unknown as ImageBitmap;vi.stubGlobal('createImageBitmap',vi.fn().mockResolvedValueOnce(bitmap).mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve;})));
 const file=new File(['memory'],'cover.png',{type:'image/png'});await act(async()=>handler(app.element('[aria-label="Proposal cover image"]'),'onChange')({target:{files:[file],value:''}}));expect(document.querySelector('.proposal-local-cover')).not.toBeNull();await act(async()=>button('Preview').click());const previousClose=handler(app.element('.proposal-preview-dialog .dialog__close'));await act(async()=>previousClose());await act(async()=>button('Preview').click());await act(async()=>previousClose());expect(document.querySelector('.proposal-preview-dialog')).not.toBeNull();await app.click('.proposal-preview-dialog .dialog__close');
 await act(async()=>handler(app.element('[aria-label="Proposal cover image"]'),'onChange')({target:{files:[file],value:''}}));await act(async()=>button('Cancel Style').click());await act(async()=>finish(bitmap));expect(document.querySelector('.proposal-local-cover')).toBeNull();expect(revoked.sort()).toEqual(created.sort());
});

// 기능 : 같은 문서의 revision을 바꾸지 않는 정상 publish 중에도 진행 표지 결과와 다른 초안을 보존한다.
it('G37 retains decoding through unrelated normal publication',async()=>{
 await create();const id=app.element('.proposal-editor-screen').dataset.proposalId!;let finish!:(value:ImageBitmap)=>void;vi.stubGlobal('createImageBitmap',vi.fn(()=>new Promise(resolve=>{finish=resolve;})));const file=new File(['bytes'],'retained.png',{type:'image/png'});await act(async()=>handler(app.element('[aria-label="Proposal cover image"]'),'onChange')({target:{files:[file],value:''}}));await app.input('[aria-label="Bottom Border Width"]','6');const original=store.current(scope(),id)!;
 await act(async()=>{await store.create(scope(),{templateId:original.templateId,clientId:original.clientId,projectId:original.projectId,clientName:'',clientEmail:'',projectName:''},'another-document',new AbortController().signal);finish({close(){}} as ImageBitmap);});await app.waitFor(()=>expect(app.element<HTMLInputElement>('[aria-label="Bottom Border Width"]').disabled).toBe(false));await act(async()=>button('Save Style').click());await app.settle();expect(store.current(scope(),id)!.style.image).toBe(file);expect(store.current(scope(),id)!.style.borderWidth).toBe(6);
});

// 기능 : 다른 문서의 정상 publish 조회 중에도 현재 스타일·표지 읽기 취소가 유효하다.
it('bundle permits style cancellation during unrelated publication',async()=>{
 await create();const id=app.element('.proposal-editor-screen').dataset.proposalId!,original=store.current(scope(),id)!;await app.input('[aria-label="Bottom Border Width"]','7');await act(async()=>{await store.create(scope(),{templateId:original.templateId,clientId:original.clientId,projectId:original.projectId,clientName:'',clientEmail:'',projectName:''},'publication-cancel',new AbortController().signal);});expect(app.element<HTMLInputElement>('[aria-label="Bottom Border Width"]').disabled).toBe(true);await act(async()=>button('Cancel Style').click());expect(app.element<HTMLInputElement>('[aria-label="Bottom Border Width"]').value).toBe('1');expect(store.current(scope(),id)).toEqual(original);
});
// 기능 : 상세의 이전 목록/프로젝트 링크는 실제 새 이력을 덮어쓰지 않는다.
it('bundle rejects old detail navigation before React cleanup',async()=>{
 await create();const links=Array.from(document.querySelectorAll<HTMLAnchorElement>('.proposal-editor-toolbar > a'));await act(async()=>{void router.navigate('/app/proposals?new=destination#final');for(const link of links)link.click();});expect(router.state.location.pathname+router.state.location.search+router.state.location.hash).toBe('/app/proposals?new=destination#final');
});
// 기능 : 프로젝트 생성 진입의 외부 복귀 문맥을 같은 생성 ID와 프로젝트 복귀까지 유지한다.
it('bundle preserves project creation return query hash and state',async()=>{
 const path='/app/projects/studio-a%3Ateam-project-2?origin=bundle#project';const state={sentinel:'keep',dashboardReturn:{path:'/app?range=keep#board'}};await act(async()=>router.navigate(path,{state}));await app.waitFor(()=>expect(app.element('[aria-label="Create project proposal"]').getAttribute('aria-disabled')).toBe('false'));await app.click('[aria-label="Create project proposal"]');await app.waitFor(()=>expect(document.querySelector('.proposal-catalog')).not.toBeNull());await app.click('[aria-label="Preview Creative Design Brief"]');await act(async()=>button('Use Template').click());await act(async()=>button('Create Proposal').click());await app.waitFor(()=>expect(document.querySelector('.proposal-editor-screen')).not.toBeNull());expect(router.state.location.state).toMatchObject(state);await app.click('.proposal-editor-toolbar > a:nth-of-type(2)');expect(router.state.location.pathname+router.state.location.search+router.state.location.hash).toBe(path);expect(router.state.location.state).toMatchObject(state);
});
// 기능 : 정상 publish 뒤 조회 오류는 기존 스타일 초안을 유지하되 각 입력 패널을 읽기 전용으로 표시한다.
it.each(['fields','theme','color'])('extra review G37 disables %s while the current read has failed',async(panel)=>{
 await create();const id=app.element('.proposal-editor-screen').dataset.proposalId!,original=store.current(scope(),id)!;await app.input('[aria-label="Bottom Border Width"]','7');
 if(panel==='theme')await act(async()=>button('Classic').click());if(panel==='color')await app.click('[aria-label="Title Color"]');vi.mocked(store.read).mockRejectedValueOnce(new Error('style publication read unavailable'));await act(async()=>{await store.create(scope(),{templateId:original.templateId,clientId:original.clientId,projectId:original.projectId,clientName:'',clientEmail:'',projectName:''},crypto.randomUUID(),new AbortController().signal);});await app.waitFor(()=>expect(document.body.textContent).toContain('Unable to load proposals.'));
 const selector=panel==='theme'?'[aria-label="Theme Cover"]':panel==='color'?'[aria-label="Color Hex"]':'[aria-label="Bottom Border Width"]';expect(app.element<HTMLInputElement>(selector).disabled).toBe(true);await act(async()=>button('Retry loading proposals').click());await app.waitFor(()=>expect(app.element<HTMLInputElement>(selector).disabled).toBe(false));expect(store.current(scope(),id)).toEqual(original);if(panel==='fields')expect(app.element<HTMLInputElement>(selector).value).toBe('7');
});

// 기능 : 제안서가 외부에서 바뀌었을 때 열린 항목 초안을 유지하고 오래된 저장을 차단한다.
it("keeps the opened item draft without writing over a newer proposal revision", async () => {
  await create();
  const id = app.element(".proposal-editor-screen").dataset.proposalId!;
  const original = store.current(scope(), id)!;
  await app.click("[data-proposal-item-edit]");
  await app.input('.proposal-item-editor [name="title"]', "Retained item draft");
  const save = vi.spyOn(store, "saveItem");

  await act(async () => {
    await store.saveStyle(scope(), id, original.revision, { ...original.style, borderWidth: 2 }, "next-revision", new AbortController().signal);
  });
  await app.waitFor(() => {
    expect(app.element(".proposal-item-editor [role=alert]").textContent).toContain("changed while you were editing");
    expect(app.element<HTMLButtonElement>('.proposal-item-editor [type="submit"]').disabled).toBe(true);
  });
  expect(app.element<HTMLInputElement>('.proposal-item-editor [name="title"]').value).toBe("Retained item draft");
  const form = app.element(".proposal-item-editor form");
  await act(async () => { form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })); });
  expect(save).not.toHaveBeenCalled();
  expect(store.current(scope(), id)?.packages).toEqual(original.packages);
});

// 기능 : 항목 편집 중 재조회가 실패해도 초안과 재시도 후 모달 안의 초점을 보존한다.
it("retains the item draft and dialog focus when retrying a failed read", async () => {
  await create();
  const id = app.element(".proposal-editor-screen").dataset.proposalId!;
  const original = store.current(scope(), id)!;
  await app.click("[data-proposal-item-edit]");
  const dialog = app.element(".proposal-item-editor");
  const input = app.element<HTMLInputElement>('.proposal-item-editor [name="title"]');
  const submit = app.element<HTMLButtonElement>('.proposal-item-editor [type="submit"]');
  await app.input('.proposal-item-editor [name="title"]', "Retained after retry");
  vi.mocked(store.read).mockRejectedValueOnce(new Error("item publication read unavailable"));

  await act(async () => {
    await store.create(scope(), {
      templateId: original.templateId, clientId: original.clientId, projectId: original.projectId,
      clientName: "", clientEmail: "", projectName: "",
    }, "unrelated-publication", new AbortController().signal);
  });
  await app.waitFor(() => expect(dialog.textContent).toContain("Unable to load proposals."));
  expect(submit.disabled).toBe(true);
  const retry = app.element<HTMLButtonElement>('.proposal-item-editor [role="alert"] button');
  await act(async () => { retry.focus(); retry.click(); });
  await app.waitFor(() => expect(submit.disabled).toBe(false));
  expect(dialog.contains(document.activeElement)).toBe(true);
  expect(input.value).toBe("Retained after retry");
  expect(store.current(scope(), id)).toEqual(original);
});
