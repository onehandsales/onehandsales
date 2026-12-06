import { act } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import * as scheduling from "@/features/scheduling";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "./router";
const factory = scheduling.createSchedulingStore; let store: ReturnType<typeof factory>; let runtime: Parameters<typeof factory>[0];
// 기능 : 실제 provider 저장소의 조회와 저장 횟수를 메모리에서 관찰한다.
beforeEach(() => { vi.spyOn(scheduling, "createSchedulingStore").mockImplementation((...args) => { const instance = factory(...args), read = instance.read; vi.spyOn(instance, "read").mockImplementation((...input) => { store = instance; runtime = args[0]; return read(...input); }); return instance; }); });
const app = setupPreviewApp("/app/scheduling?from=finish#booking", true);
// 기능 : 렌더 이전에 보관한 제어로 입력·요청·방문 경합을 재현한다.
function handler(node: HTMLElement, name = "onClick") { const key = Object.keys(node).find(value => value.startsWith("__reactProps"))!; return (node as unknown as Record<string, Record<string, (event?: unknown) => void>>)[key]![name]!; }
// 기능 : 현재 연결 조회를 마친 작성기의 고급 설정 단계까지 이동한다.
async function open() {
 const s = runtime.getSnapshot(); await act(async () => { await store.linkCalendar({ actorId: s.session!.id, workspaceId: s.workspaceId!, revision: s.revision }, { provider: "google", accountId: "sample-primary", consent: true }, "prepare", new AbortController().signal); });
 await app.settle(); await app.click(".scheduling-columns .scheduling-primary"); await app.waitFor(() => expect(document.querySelector('[aria-label="Event Name"]')).not.toBeNull());
 await app.input('[aria-label="Event Name"]', "Finish test"); await app.input('[aria-label="Event Link"]', "finish-test"); await app.click(".event-editor-actions [type=submit]"); await app.click(".event-editor-actions [type=submit]");
}
// 기능 : 최신 숫자·단위·알림·색 입력을 함께 보존하고 이전 색 제어와 조합 직후 확정을 차단한다.
it("G51 keeps rapid advanced and color inputs and guards reopened colors", async () => {
 await open(); await act(async () => { handler(app.element('[aria-label="Lead time"]'), "onChange")({ target: { value: "12" } }); handler(app.element('[aria-label="Lead time unit"]'), "onChange")({ target: { value: "minutes" } }); handler(app.element('[aria-label="Booking window days"]'), "onChange")({ target: { value: "20" } }); handler(app.element('[aria-label="Additional Question"]'), "onChange")({ target: { checked: true } }); });
 expect(app.element<HTMLInputElement>('[aria-label="Lead time"]').value).toBe("12"); expect(app.element<HTMLSelectElement>('[aria-label="Lead time unit"]').value).toBe("minutes"); expect(app.element<HTMLInputElement>('[aria-label="Booking window days"]').value).toBe("20");
 const add = handler(app.element(".event-text-action")); await act(async () => { for (let n=0;n<8;n++) add(); }); expect(document.querySelectorAll('[aria-label^="Remove reminder"]').length).toBe(5);
 await app.input('[aria-label="Reminder 2"]',"invalid"); await app.click(".event-editor-actions [type=submit]"); expect(document.activeElement).toBe(app.element('[aria-label="Reminder 2"]'));
 await act(async()=>app.element('[aria-label="Remove reminder 2"]').focus()); await app.click('[aria-label="Remove reminder 2"]'); expect(document.activeElement).toBe(app.element('[aria-label="Reminder 2"]'));
 await app.click(".event-editor-actions [type=submit]"); await app.choose('[aria-label="Booking Page Theme"]', "Custom Theme");
 const oldApply = handler(app.element(".event-branding .dialog .scheduling-primary")); const oldClose = handler(app.element(".event-branding .dialog .dialog__close")); const colors = app.element('[aria-label="Custom background"]').closest("fieldset")!.parentElement!;
 await act(async () => { handler(app.element('[aria-label="Custom background"]'), "onChange")({ target: { value: "#112233" } }); handler(app.element('[aria-label="Custom accent"]'), "onChange")({ target: { value: "#445566" } }); handler(colors,"onCompositionStart")({stopPropagation(){}}); handler(colors,"onCompositionEnd")({stopPropagation(){}}); oldApply(); }); expect(document.querySelector('[aria-label="Custom background"]')).not.toBeNull();
 await act(async()=>oldApply()); expect(app.element<HTMLSelectElement>('[aria-label="Booking Page Theme"]').value).toBe("Custom Theme");
 await app.click(".event-theme-layout button"); await act(async()=>{oldClose();oldApply();}); expect(app.element<HTMLInputElement>('[aria-label="Custom background"]').value).toBe("#112233"); expect(app.element<HTMLInputElement>('[aria-label="Custom accent"]').value).toBe("#445566");
});
// 기능 : 저장 확정 뒤 조회 실패·재시도는 같은 유형만 읽고 외부 초점과 이전 제출 차단을 유지한다.
it("G51 separates committed Finish from lookup failure and rejects old actions", async () => {
 await open(); await app.click(".event-editor-actions [type=submit]"); const create = vi.spyOn(store,"createType"), read=vi.mocked(store.read).getMockImplementation()!; let fail=true;
 vi.spyOn(store,"read").mockImplementation(async(...args)=>{const data=await read(...args);if(fail && data.eventTypes.length)throw new Error("saved type lookup failed");return data;});
 const submit=handler(app.element(".event-type-editor form"),"onSubmit"); await act(async()=>{app.element(".event-editor-actions [type=submit]").focus();submit({preventDefault(){}});submit({preventDefault(){}});}); await app.waitFor(()=>expect(app.element("[data-event-result]").textContent).toContain("saved type lookup failed"));
 expect(create).toHaveBeenCalledTimes(1); const id=app.element(".event-created").dataset.eventTypeId; expect(document.activeElement).toBe(app.element("[data-event-result] button")); const retry=handler(app.element("[data-event-result] button"));
 const external=app.element(".scheduling-tools summary"); await act(async()=>external.focus()); fail=false; await act(async()=>retry()); await app.waitFor(()=>expect(document.querySelector('[aria-label="Created event URL"]')).not.toBeNull()); expect(document.activeElement).toBe(external);
 await act(async()=>{retry();submit({preventDefault(){}});}); expect(create).toHaveBeenCalledTimes(1); expect(app.element<HTMLInputElement>('[aria-label="Created event URL"]').value).toContain(encodeURIComponent(id!));
 const link=app.element(".event-created a"),click=handler(link),close=handler(app.element(".event-editor-actions button")); const preventDefault=vi.fn(); await act(async()=>{void router.navigate(router.state.location.pathname+router.state.location.search+router.state.location.hash,{state:{newVisit:true}});click({preventDefault});close();}); await app.waitFor(()=>expect(document.querySelector('[aria-label="Event Name"]')).not.toBeNull()); expect(preventDefault).toHaveBeenCalledOnce(); expect(router.state.location.state).toEqual({newVisit:true});
});
// 기능 : 메모리 이미지 대역으로 재렌더·교체·이전 취소·늦은 완료를 검증하며 실제 파일 디코딩은 실행하지 않는다.
it("G51 keeps only current image read and releases stale bitmap and URL", async () => {
 await open(); await app.click(".event-editor-actions [type=submit]"); const reads: ((bitmap:{close:()=>void})=>void)[]=[]; vi.stubGlobal("createImageBitmap",vi.fn(()=>new Promise(resolve=>reads.push(resolve)))); const revoke=vi.spyOn(URL,"revokeObjectURL").mockImplementation(()=>{}); vi.spyOn(URL,"createObjectURL").mockReturnValue("blob:event-memory");
 // 기능 : 선택창 대신 파일 입력의 메모리 선택 결과만 전달한다.
 async function choose(name:string){await act(async()=>{const input=app.element<HTMLInputElement>('[aria-label="Custom profile image"]');Object.defineProperty(input,"files",{configurable:true,value:[new File(["bytes"],name,{type:"image/png"})]});input.dispatchEvent(new Event("change",{bubbles:true}));});}
 await choose("first.png"); const cancel=handler(app.element(".event-image-layout [role=status] button")); await app.choose('[aria-label="Booking Page Theme"]',"Sky"); expect(app.element<HTMLButtonElement>(".event-editor-actions [type=submit]").disabled).toBe(true);
 await choose("second.png"); await act(async()=>cancel());
 const context=runtime.getSnapshot(); await act(async()=>{await store.selectCalendar({actorId:context.session!.id,workspaceId:context.workspaceId!,revision:context.revision},store.newDraft({actorId:context.session!.id,workspaceId:context.workspaceId!,revision:context.revision}).connectionId,store.newDraft({actorId:context.session!.id,workspaceId:context.workspaceId!,revision:context.revision}).connectionId+":work",new AbortController().signal);}); const firstClose=vi.fn(),secondClose=vi.fn(); await act(async()=>reads[0]!({close:firstClose})); expect(document.querySelector(".event-profile-image")).toBeNull(); await act(async()=>reads[1]!({close:secondClose})); expect(firstClose).toHaveBeenCalledOnce(); expect(secondClose).toHaveBeenCalledOnce(); expect(app.element(".event-image-control").textContent).toContain("second.png"); expect(app.element<HTMLSelectElement>('[aria-label="Booking Page Theme"]').value).toBe("Sky");
 await app.waitFor(()=>expect(app.element<HTMLButtonElement>(".event-editor-actions [type=submit]").disabled).toBe(false));
 await app.click('[aria-label="Remove profile image"]'); expect(revoke).toHaveBeenCalledWith("blob:event-memory");
 await choose("late.png"); await act(async()=>{void router.navigate("/app/scheduling?from=finish#booking");}); await act(async()=>reads[2]!({close:vi.fn()})); expect(document.querySelector(".event-profile-image")).toBeNull();
});
