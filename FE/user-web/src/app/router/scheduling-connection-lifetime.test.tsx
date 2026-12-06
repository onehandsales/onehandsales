import { act } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import * as scheduling from "@/features/scheduling";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "./router";

const factory = scheduling.createSchedulingStore;
let store: ReturnType<typeof factory>;
let runtime: Parameters<typeof factory>[0];
// 기능 : 실제 예약 저장소의 조회·명령과 범위를 메모리에서 관찰한다.
beforeEach(function observe() { vi.spyOn(scheduling, "createSchedulingStore").mockImplementation((...args) => { const instance = factory(...args); const read = instance.read; vi.spyOn(instance, "read").mockImplementation((...input) => { store = instance; runtime = args[0]; return read(...input); }); return instance; }); });
const app = setupPreviewApp("/app/scheduling?from=dashboard#calendar", true);
// 기능 : React 정리 이전의 이벤트를 보관하여 실제 이력 변경 경합을 재현한다.
function handler(node: HTMLElement, name = "onClick") { const key = Object.keys(node).find(value => value.startsWith("__reactProps"))!; return (node as unknown as Record<string, Record<string, (event?: unknown) => void>>)[key]![name]!; }
// 기능 : 현재 동의 화면까지 이동하며 각 새 방문의 실제 조회 완료를 기다린다.
async function open() { await app.click(".scheduling-intro button"); await app.waitFor(() => expect(document.querySelector(".calendar-providers button")).not.toBeNull()); await app.click(".calendar-providers button"); }
// 기능 : 조합 종료 직후 Enter와 229가 연결 제출로 전파되지 않음을 확인한다.
it("G49 isolates composition confirmation from connection submission", async()=>{
  await open();await app.click(".calendar-consent input");const group=app.element(".calendar-consent-body").parentElement!,submit=handler(app.element(".calendar-consent .scheduling-primary"));const link=vi.spyOn(store,"linkCalendar");
  await act(async()=>{handler(group,"onCompositionStart")();handler(group,"onCompositionEnd")();handler(group,"onKeyDownCapture")({key:"Enter",keyCode:229,nativeEvent:{isComposing:false},preventDefault(){},stopPropagation(){}});submit();});expect(link).not.toHaveBeenCalled();await act(async()=>submit());await app.waitFor(()=>expect(document.querySelector(".scheduling-empty-types")).not.toBeNull());expect(link).toHaveBeenCalledTimes(1);
});
// 기능 : 최신 계정·동의를 한 처리 구간에서 고정하고 중복 연결을 차단한다.
it("G49 snapshots latest inputs and locks before the pending render", async () => {
  await open(); const link = vi.spyOn(store, "linkCalendar"), submit = handler(app.element(".calendar-consent .scheduling-primary"));
  await act(async () => { handler(app.element(".calendar-consent select"), "onChange")({target:{value:"sample-secondary"}}); handler(app.element(".calendar-consent input"), "onChange")({target:{checked:true}}); submit(); submit(); });
  await app.waitFor(()=>expect(document.querySelector(".scheduling-empty-types")).not.toBeNull()); expect(link).toHaveBeenCalledTimes(1); expect(link.mock.calls[0]![1].accountId).toBe("sample-secondary"); expect(document.querySelector(".scheduling-empty-types")).not.toBeNull(); expect(router.state.location.search).toBe("?from=dashboard"); expect(router.state.location.hash).toBe("#calendar");
});
// 기능 : 이전 열림·실제 새 이력·권한 변경 직후의 쓰기를 차단한다.
it("G49 rejects old close and submit before history and role cleanup", async () => {
  await open(); await app.click(".calendar-consent input"); const oldSubmit=handler(app.element(".calendar-consent .scheduling-primary")), close=handler(app.element(".dialog__close")); const link=vi.spyOn(store,"linkCalendar");
  await act(async()=>close()); await app.settle(); await open(); await act(async()=>{close();oldSubmit();}); expect(document.querySelector(".calendar-consent")).not.toBeNull(); expect(link).not.toHaveBeenCalled();
  await app.click(".calendar-consent input"); const submit=handler(app.element(".calendar-consent .scheduling-primary")); await act(async()=>{void router.navigate(router.state.location.pathname+router.state.location.search+router.state.location.hash);submit();}); await app.settle(); expect(link).not.toHaveBeenCalled();
  await app.click(".calendar-providers button"); await app.click(".calendar-consent input"); const fresh=handler(app.element(".calendar-consent .scheduling-primary")); await act(async()=>{runtime.openSession({...runtime.getSnapshot().session!,role:"member"});fresh();}); expect(link).not.toHaveBeenCalled();
});
// 기능 : 연결 확정 뒤 조회 실패는 재연결 없이 복구하며 외부 초점을 보존한다.
it("G49 recovers committed connection with read retry only", async()=>{
  await open(); const read=vi.mocked(store.read).getMockImplementation()!; let fail=true; vi.spyOn(store,"read").mockImplementation(async(...args)=>{const data=await read(...args);if(fail&&data.connections.length)throw new Error("saved connection lookup unavailable");return data;}); const link=vi.spyOn(store,"linkCalendar");
  await app.click(".calendar-consent input"); await app.click(".calendar-consent .scheduling-primary"); await app.waitFor(()=>expect(document.body.textContent).toContain("saved connection lookup unavailable")); const retry=handler(app.element(".scheduling-workspace [role=alert] button")); fail=false;
  await act(async()=>{app.element(".app-track").focus();retry();retry();}); await app.settle(); const count=vi.mocked(store.read).mock.calls.length; await act(async()=>retry()); expect(vi.mocked(store.read).mock.calls.length).toBe(count); expect(link).toHaveBeenCalledTimes(1); expect(document.activeElement).toBe(app.element(".app-track")); expect(document.querySelector(".scheduling-empty-types")).not.toBeNull();
});
// 기능 : 정상 publish는 동의 초안을 보존하고 취소된 연결은 일회 실패를 소비하지 않는다.
it("G49 retains consent through publish and cancels without consuming failure", async()=>{
  await open(); await app.click(".calendar-consent input"); const s=runtime.getSnapshot(), scope={actorId:s.session!.id,workspaceId:s.workspaceId!,revision:s.revision};
  await act(async()=>{await store.linkCalendar(scope,{provider:"google",consent:true,accountId:"sample-secondary"},"background",new AbortController().signal);}); await app.settle(); expect(app.element<HTMLInputElement>(".calendar-consent input").checked).toBe(true);
  await app.click(".dialog__close"); await app.settle(); await app.choose('[aria-label="Scheduling scenario"]',"callback-error"); await app.settle(); await app.navigate("/app/scheduling?scheduleView=connect"); await app.settle(); await app.click(".calendar-providers button"); await app.click(".calendar-consent input");
  await act(async()=>{app.element(".calendar-consent .scheduling-primary").click();app.element(".dialog__close").click();}); await app.settle(); await app.navigate("/app/scheduling?scheduleView=connect"); await app.settle(); await app.click(".calendar-providers button"); await app.click(".calendar-consent input"); await app.click(".calendar-consent .scheduling-primary"); await app.settle(); expect(document.querySelector(".calendar-consent [role=alert]")?.textContent).toContain("No connection was saved");
});
