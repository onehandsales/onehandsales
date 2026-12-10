import { act } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import * as forms from "@/features/forms";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "./router";

const factory = forms.createFormStore;
let store: ReturnType<typeof factory>;
let runtime: Parameters<typeof factory>[0];
// 기능 : 실제 저장소와 실행 범위를 관찰하고 메모리 조회만 실패시킨다.
beforeEach(function observeStore() { vi.spyOn(forms, "createFormStore").mockImplementation((source, clients, projects, now) => { const instance = factory(source, clients, projects, now); const read = instance.read; vi.spyOn(instance,"read").mockImplementation((...args) => { runtime = source; store = instance; return read(...args); }); return instance; }); });
const app = setupPreviewApp("/app/forms", true);
// 기능 : 이전 렌더의 제어를 보관해 React 정리 전 경합을 재현한다.
function handler(node: HTMLElement, name = "onClick") { const key = Object.keys(node).find(value => value.startsWith("__reactProps"))!; return (node as unknown as Record<string, Record<string, (event?: unknown) => void>>)[key]![name]!; }
// 기능 : 현재 화면 문구로 조작 대상을 구분한다.
function button(text: string) { const node = Array.from(document.querySelectorAll<HTMLButtonElement>(".forms-workspace button, [data-test-workbench] button")).find(value => value.textContent?.trim() === text); if (!node) throw new Error(text); return node; }
// 기능 : 현재 범위의 원본 폼 수를 UI 조회와 독립적으로 확인한다.
async function rows() { const state = runtime.getSnapshot(); return (await store.read({actorId:state.session!.id, workspaceId:state.workspaceId!, revision:state.revision},new AbortController().signal)).forms; }


// 기능 : 현재 방문의 템플릿 생성과 편집 가능한 첫 조회를 기다린다.
async function create() { await app.navigate("/app/forms?create=template&template=form-template%3Agraphic"); await app.settle(); await app.click(".form-preview-toolbar .form-primary"); await app.waitFor(() => expect(document.querySelector("#form-title")).not.toBeNull()); }

// 기능 : 설정의 연속 변경과 즉시 저장은 내용 초안과 독립적인 첫 snapshot을 사용한다.
it("G46 saves the latest settings once and retains content draft", async () => {
  await create(); await app.input("#form-title","unsaved content");await act(async()=>button("Settings").click());
  const fields=app.element(".form-settings-fields"), switches=fields.querySelectorAll<HTMLElement>('input[role="switch"]'); const logo=handler(switches[0]!,"onChange"),captcha=handler(switches[1]!,"onChange"),alignment=handler(fields.querySelector("select")!,"onChange"),submit=handler(app.element("#form-settings-editor"),"onSubmit"); const save=vi.spyOn(store,"saveSettings");
  await act(async()=>{logo({target:{checked:false}});captcha({target:{checked:true}});alignment({target:{value:"right"}});submit({preventDefault(){}});submit({preventDefault(){}});logo({target:{checked:true}});});await app.settle();
  const row=(await rows())[0]!;expect(row.settings.displayLogo).toBe(false);expect(row.settings.captcha).toBe(true);expect(row.settings.logoAlignment).toBe("right");expect(row.revision).toBe(0);expect(save).toHaveBeenCalledTimes(1);
  await act(async()=>button("Content").click());expect(app.element<HTMLInputElement>("#form-title").value).toBe("unsaved content");expect(button("Publish form").disabled).toBe(true);
});
// 기능 : 색 선택기 재열기와 설정 취소 뒤 이전 제어를 폐기한다.
it("G46 isolates color Apply Cancel and settings generations", async()=>{
 await create();await act(async()=>button("Settings").click());await app.click('[aria-label="Choose Text Color"]');const pop=app.element(".form-color-popover");const apply=handler(pop.querySelector("button")!),close=handler(pop.querySelectorAll("button")[1]!);await act(async()=>close());await app.click('[aria-label="Choose Text Color"]');await app.input('[aria-label="Text Color HEX"]',"#12345600");await act(async()=>{apply();close();});expect(pop.hidden).toBe(false);await act(async()=>pop.querySelector<HTMLButtonElement>("button")!.click());
 const cancel=handler(button("Cancel settings"));await act(async()=>cancel());await app.click('.form-settings-fields input[role="switch"]');await act(async()=>cancel());expect(app.element<HTMLInputElement>('.form-settings-fields input[role="switch"]').checked).toBe(false);
});
// 기능 : 미적용 잘못된 색은 저장을 막지만 독립 이미지와 다른 초안은 보존한다.
it("G46 blocks invalid temporary color without blocking image selection", async()=>{
 await create();await act(async()=>button("Settings").click());await app.click('.form-settings-fields input[role="switch"]');await app.click('[aria-label="Choose Text Color"]');await app.input('[aria-label="Text Color HEX"]',"#12");
 const file=handler(app.element('.form-settings-fields input[type="file"]'),"onChange");await act(async()=>file({target:{files:[new File(["bytes"],"cover.png",{type:"image/png"})],value:""}}));await act(async()=>button("Save settings").click());await app.settle();expect((await rows())[0]!.settingsRevision).toBe(0);expect(document.body.textContent).toContain("cover.png");expect(document.body.textContent).toContain("valid HEX");
});
// 기능 : 확정 설정의 조회 오류는 저장을 반복하지 않고 외부 초점을 유지한다.
it("G46 recovers committed settings lookup only",async()=>{
 await create();await act(async()=>button("Settings").click());await app.click('.form-settings-fields input[role="switch"]');const command=vi.spyOn(store,"saveSettings");vi.spyOn(store,"current").mockImplementationOnce(()=>{throw new Error("lookup unavailable");});await act(async()=>button("Save settings").click());await app.settle();expect(document.body.textContent).toContain("Settings are saved");await act(async()=>{app.element(".app-track").focus();button("Retry saved settings lookup").click();});await app.settle();expect(command).toHaveBeenCalledTimes(1);expect((await rows())[0]!.settingsRevision).toBe(1);expect(document.activeElement).toBe(app.element(".app-track"));
});
// 기능 : 확인 대상 재열기와 렌더 전 초안 변경은 이전 게시 Confirm을 무효화한다.
it("G46 rejects stale publication close confirm and immediately dirty drafts",async()=>{
 await create();await act(async()=>button("Publish form").click());const close=handler(button("Cancel publication")),confirm=handler(button("Confirm publication"));await act(async()=>close());await act(async()=>button("Publish form").click());await act(async()=>{close();confirm();});expect(document.querySelector(".form-publish-dialog")).not.toBeNull();expect((await rows())[0]!.published).toBeNull();
 const current=handler(button("Confirm publication")),input=handler(app.element("#form-title"),"onChange");await act(async()=>{input({target:{value:"dirty"}});current();});await app.settle();expect((await rows())[0]!.published).toBeNull();
});
// 기능 : 게시 확정 이후 재조회 실패는 버전을 늘리지 않고 같은 ID 조회로 복구한다.
it("G46 recovers committed publication and preserves outside focus",async()=>{
 await create();await act(async()=>button("Publish form").click());const command=vi.spyOn(store,"publishForm");vi.spyOn(store,"current").mockImplementationOnce(()=>{throw new Error("published lookup unavailable");});await act(async()=>button("Confirm publication").click());await app.settle();expect(document.body.textContent).toContain("Form is published");expect((await rows())[0]!.published?.version).toBe(1);
 await act(async()=>{app.element(".app-track").focus();button("Retry published form lookup").click();});await app.settle();expect(command).toHaveBeenCalledTimes(1);expect(document.querySelector(".form-publish-dialog")).toBeNull();expect(document.activeElement).toBe(app.element(".app-track"));
});
// 기능 : 응답 목록의 연속 조합 검색과 이전 정렬·행 제어를 실제 URL로 검사한다.
it("G46 keeps response query context and blocks old controls",async()=>{
 await act(async()=>button("Load recorded 0 / 2 response samples").click());await app.settle();await app.click('.forms-list article:last-child .form-response-count');await app.settle();
 const input=app.element(".form-response-search input"), change=handler(input,"onChange"),sort=handler(app.element("th button")),row=handler(app.element(".form-response-name"));await act(async()=>{handler(input,"onCompositionStart")();change({target:{value:"Jane"}});change({target:{value:"Jane Studio"}});});expect(router.state.location.search).not.toContain("responseSearch");await act(async()=>{handler(input,"onCompositionEnd")();input.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",keyCode:229,bubbles:true,cancelable:true}));});await app.settle();expect(router.state.location.search).toContain("responseSearch=Jane+Studio");
 await app.navigate(router.state.location.pathname+"?formView=responses&external=kept#end");await act(async()=>{change({target:{value:"stale"}});sort();row();});expect(router.state.location.search).toBe("?formView=responses&external=kept");expect(router.state.location.hash).toBe("#end");
});

// 기능 : 응답 검색의 URL 재조회 동안 입력·초점을 유지하고 마지막 예약 검색만 확정한다.
it("G46 review keeps response search focus and queued input during a refresh",async()=>{
 await act(async()=>button("Load recorded 0 / 2 response samples").click());await app.settle();await app.click('.forms-list article:last-child .form-response-count');await app.settle();
 const input=app.element<HTMLInputElement>(".form-response-search input");await act(async()=>input.focus());
 const read=store.read;let release:(()=>void)|undefined;vi.spyOn(store,"read").mockImplementationOnce((...args)=>(async()=>{await new Promise<void>(resolve=>{const done=()=>{args[1].removeEventListener("abort",done);resolve();};release=done;args[1].addEventListener("abort",done,{once:true});});return read(...args);})());
 await app.input('.form-response-search input',"Jane");expect(document.querySelector('.form-response-search input')).toBe(input);expect(document.activeElement).toBe(input);
 await app.input('.form-response-search input',"Jane Studio");expect(input.value).toBe("Jane Studio");await act(async()=>release!());await app.settle();await app.settle();
 expect(router.state.location.search).toContain("responseSearch=Jane+Studio");expect(document.activeElement).toBe(input);
 await act(async()=>{app.element(".app-track").focus();});await app.settle();expect(document.activeElement).toBe(app.element(".app-track"));
});

// 기능 : 현재 조회 완료는 외부 초점을 보존하고 새 이력은 이전 검색 예약을 폐기한다.
it("G46 review isolates queued searches from a new history and outside focus",async()=>{
 await act(async()=>button("Load recorded 0 / 2 response samples").click());await app.settle();await app.click('.forms-list article:last-child .form-response-count');await app.settle();
 const read=store.read;let release:(()=>void)|undefined;
 // 기능 : 다음 조회만 메모리에 보류하고 이력 이탈의 AbortSignal로도 정리한다.
 function holdRead(){vi.spyOn(store,"read").mockImplementationOnce((...args)=>(async()=>{await new Promise<void>(resolve=>{const done=()=>{args[1].removeEventListener("abort",done);resolve();};release=done;args[1].addEventListener("abort",done,{once:true});});return read(...args);})());}
 holdRead();await app.input('.form-response-search input',"Jane");await app.input('.form-response-search input',"stale queued");
 const path=router.state.location.pathname;await app.navigate(path+"?formView=responses&external=next#after");await app.settle();expect(router.state.location.search).toBe("?formView=responses&external=next");expect(app.element<HTMLInputElement>('.form-response-search input').value).toBe("");
 holdRead();await app.input('.form-response-search input',"Jane");await act(async()=>app.element(".app-track").focus());await app.input('.form-response-search input',"Jane Studio");await act(async()=>release!());await app.settle();await app.settle();expect(router.state.location.search).toContain("responseSearch=Jane+Studio");expect(document.activeElement).toBe(app.element(".app-track"));expect(router.state.location.hash).toBe("#after");
});
// 기능 : 목록 검색 유지가 새로운 응답 상세를 이전 조회로 여는 동작으로 확대되지 않는다.
it("G46 review waits for the current response detail query",async()=>{
 await act(async()=>button("Load recorded 0 / 2 response samples").click());await app.settle();await app.click('.forms-list article:last-child .form-response-count');await app.settle();
 const id=app.element('[data-response-id]').getAttribute('data-response-id')!;const read=store.read;let release:(()=>void)|undefined;
 vi.spyOn(store,"read").mockImplementationOnce((...args)=>(async()=>{await new Promise<void>(resolve=>{const done=()=>{args[1].removeEventListener("abort",done);resolve();};release=done;args[1].addEventListener("abort",done,{once:true});});return read(...args);})());
 await app.navigate(router.state.location.pathname+"?formView=responses&responseId="+encodeURIComponent(id));expect(document.querySelector('.form-response-dialog')).toBeNull();await act(async()=>release!());await app.settle();expect(document.querySelector('.form-response-dialog')).not.toBeNull();
});

// 기능 : 검색 재조회 오류는 마지막 입력을 지우지 않고 실제 Retry 성공 후에만 확정한다.
it("G46 review retains queued search across a failed refresh",async()=>{
 await act(async()=>button("Load recorded 0 / 2 response samples").click());await app.settle();await app.click('.forms-list article:last-child .form-response-count');await app.settle();
 const input=app.element<HTMLInputElement>('.form-response-search input');await act(async()=>input.focus());let release:(()=>void)|undefined;
 vi.spyOn(store,"read").mockImplementationOnce(async(...args)=>{await new Promise<void>(resolve=>{const done=()=>{args[1].removeEventListener("abort",done);resolve();};release=done;args[1].addEventListener("abort",done,{once:true});});args[1].throwIfAborted();throw new Error("response refresh failed");});
 await app.input('.form-response-search input',"Jane");await app.input('.form-response-search input',"Jane Studio");await act(async()=>release!());await app.settle();expect(document.querySelector('.form-response-search input')).toBe(input);expect(input.value).toBe("Jane Studio");expect(document.body.textContent).toContain("response refresh failed");expect(router.state.location.search).not.toContain("Jane+Studio");
 await act(async()=>{app.element('.app-track').focus();button("Retry loading forms").click();});await app.settle();await app.settle();expect(router.state.location.search).toContain("Jane+Studio");expect(document.activeElement).toBe(app.element('.app-track'));
});
