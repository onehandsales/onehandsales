import { act } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import * as scheduling from "@/features/scheduling";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "./router";
const factory=scheduling.createSchedulingStore; let store:ReturnType<typeof factory>; let runtime:Parameters<typeof factory>[0];
// 기능 : 현재 예약 저장소만 관찰하고 준비 연결도 실제 로컬 명령으로 만든다.
beforeEach(()=>{vi.spyOn(scheduling,"createSchedulingStore").mockImplementation((...args)=>{const instance=factory(...args),read=instance.read;vi.spyOn(instance,"read").mockImplementation((...input)=>{store=instance;runtime=args[0];return read(...input);});return instance;});});
const app=setupPreviewApp("/app/scheduling?from=draft#booking",true);
// 기능 : 이전 렌더 제어를 보관하여 동기 입력·단계·방문 경합을 검증한다.
function handler(node:HTMLElement,name="onClick"){const key=Object.keys(node).find(value=>value.startsWith("__reactProps"))!;return (node as unknown as Record<string,Record<string,(event?:unknown)=>void>>)[key]![name]!;}
// 기능 : 저장 연결을 준비한 뒤 현재 조회가 끝난 새 작성기로 진입한다.
async function open(){const s=runtime.getSnapshot();await act(async()=>{await store.linkCalendar({actorId:s.session!.id,workspaceId:s.workspaceId!,revision:s.revision},{provider:"google",accountId:"sample-primary",consent:true},"prepare",new AbortController().signal);});await app.settle();await app.click(".scheduling-columns .scheduling-primary");await app.waitFor(()=>expect(document.querySelector('[aria-label="Event Name"]')).not.toBeNull());}
// 기능 : 같은 처리 구간의 마지막 필드값을 검증하고 중복 Continue와 조합 확정을 차단한다.
it("G50 keeps latest fields, blocks composition and advances once",async()=>{
 await open();const form=app.element(".event-type-editor form"),submit=handler(form,"onSubmit");await act(async()=>{handler(app.element('[aria-label="Event Name"]'),"onChange")({target:{value:"한글 상담"}});handler(app.element('[aria-label="Event Link"]'),"onChange")({target:{value:"consultation"}});handler(form,"onCompositionStart")();handler(form,"onCompositionEnd")();submit({preventDefault(){}});});expect(document.querySelector(".event-details-fields")).not.toBeNull();
 await act(async()=>{submit({preventDefault(){}});submit({preventDefault(){}});});expect(document.querySelector(".event-availability")).not.toBeNull();expect(app.element(".event-editor-layout h3").textContent).toContain("Step 2");await app.click(".event-editor-layout nav button");expect(app.element<HTMLInputElement>('[aria-label="Event Name"]').value).toBe("한글 상담");await act(async()=>submit({preventDefault(){}}));expect(document.querySelector(".event-details-fields")).not.toBeNull();
});
// 기능 : 빠른 구간 입력·다른 요일 선택은 서로의 값을 덮지 않고 삭제한 ID는 복원하지 않는다.
it("G50 updates latest ranges and rejects removed range controls",async()=>{
 await open();await app.input('[aria-label="Event Name"]',"Range test");await app.input('[aria-label="Event Link"]',"ranges");await app.click(".event-editor-actions [type=submit]");await app.click(".availability-range-editor summary");const start=handler(app.element('[aria-label="Mon ranges start"]'),"onChange"),end=handler(app.element('[aria-label="Mon ranges end"]'),"onChange");
 await act(async()=>{start({target:{value:"08:00"}});end({target:{value:"16:00"}});handler(app.element('[aria-label="Wed 12:30 pm - 1:00 pm"]'))();handler(app.element('[aria-label="Fri 12:30 pm - 1:00 pm"]'))();});expect(app.element<HTMLInputElement>('[aria-label="Mon ranges start"]').value).toBe("08:00");expect(app.element<HTMLInputElement>('[aria-label="Mon ranges end"]').value).toBe("16:00");expect(app.element('[aria-label="Wed 12:30 pm - 1:00 pm"]').getAttribute("aria-pressed")).toBe("false");
 await app.click('[aria-label="Remove Mon ranges"]');await act(async()=>start({target:{value:"09:00"}}));expect(document.querySelector('[aria-label="Mon ranges start"]')).toBeNull();
});
// 기능 : 실제 같은 경로 새 이력 직후에는 이전 Cancel·입력·Continue를 거부한다.
it("G50 discards the draft on new history and guards prior controls",async()=>{
 await open();const cancel=handler(app.element(".event-editor-actions [type=button]")),change=handler(app.element('[aria-label="Event Name"]'),"onChange"),submit=handler(app.element(".event-type-editor form"),"onSubmit");await act(async()=>{void router.navigate(router.state.location.pathname+router.state.location.search+router.state.location.hash,{state:{keep:true}});change({target:{value:"stale"}});submit({preventDefault(){}});cancel();});await app.settle();expect(app.element<HTMLInputElement>('[aria-label="Event Name"]').value).toBe("");expect(router.state.location.state).toEqual({keep:true});expect(router.state.location.hash).toBe("#booking");
});
// 기능 : 정상 publish의 초안은 보존하되 실패한 현재 조회로는 이동하지 못한다.
it("G50 preserves drafts through publish and retries failed current calendars",async()=>{
 await open();await app.input('[aria-label="Event Name"]',"Keep draft");await app.input('[aria-label="Event Link"]',"keep-draft");const next=handler(app.element(".event-type-editor form"),"onSubmit"),read=vi.mocked(store.read).getMockImplementation()!;let fail=true;vi.spyOn(store,"read").mockImplementation(async(...args)=>{const value=await read(...args);if(fail)throw new Error("calendar reread failed");return value;});const s=runtime.getSnapshot(),scope={actorId:s.session!.id,workspaceId:s.workspaceId!,revision:s.revision};await act(async()=>{await store.linkCalendar(scope,{provider:"google",accountId:"sample-secondary",consent:true},"publish",new AbortController().signal);next({preventDefault(){}});});await app.settle();expect(app.element<HTMLInputElement>('[aria-label="Event Name"]').value).toBe("Keep draft");const retry=Array.from(document.querySelectorAll<HTMLButtonElement>(".event-type-editor button")).find(row=>row.textContent==="Retry event calendars")!;expect(retry.matches(":disabled")).toBe(false);fail=false;await act(async()=>retry.click());await app.settle();await app.click(".event-editor-actions [type=submit]");expect(document.querySelector(".event-availability")).not.toBeNull();
});
