import { act } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import * as forms from "@/features/forms";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "./router";

const factory = forms.createFormStore;
let store: ReturnType<typeof factory>;
let runtime: Parameters<typeof factory>[0];
// 기능 : 실제 저장소의 쓰기와 조회를 메모리에서 관찰한다.
beforeEach(function observe() { vi.spyOn(forms, "createFormStore").mockImplementation((...args) => { const instance = factory(...args); const read = instance.read; vi.spyOn(instance,"read").mockImplementation((...input)=>{store=instance;runtime=args[0];return read(...input);});return instance; }); });
const app = setupPreviewApp("/app/forms", true);
// 기능 : 이전 렌더의 이벤트를 보관하여 정리 전 경합을 재현한다.
function handler(node: HTMLElement, name = "onClick") { const key = Object.keys(node).find(value => value.startsWith("__reactProps"))!; return (node as unknown as Record<string, Record<string, (event?: unknown) => void>>)[key]![name]!; }
// 기능 : 현재 공유 화면의 버튼을 문구로 찾는다.
function button(text: string) { const node = Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find(value => value.textContent?.trim() === text); if (!node) throw new Error(text); return node; }
// 기능 : 게시된 0건 기록 표본에서 공유 진입점을 준비한다.
async function open() { await act(async () => button("Load recorded 0 / 2 response samples").click()); await app.settle(); await app.click(".forms-list article:first-of-type .form-response-count"); await app.settle(); await act(async () => button("Share Your Form").click()); }
// 기능 : 실제 저장 고객과 연락처를 선택한다.
async function email() { await act(async () => button("Send Email").click()); await app.settle(); const selects = document.querySelectorAll<HTMLSelectElement>(".form-share-dialog form select"); await app.choose(".form-share-dialog form select", selects[0]!.options[1]!.value); const contact = document.querySelectorAll<HTMLSelectElement>(".form-share-dialog form select")[2]!; await app.choose(".form-share-dialog form label:nth-child(3) select", contact.options[1]!.value); }

// 기능 : 같은 처리 구간의 복사 중복과 닫힌 모달의 이전 호출을 차단한다.
it("G47 locks clipboard synchronously and invalidates old modal controls", async () => {
  await open(); let resolve!: () => void; const writeText = vi.fn(() => new Promise<void>(done => { resolve = done; })); Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
  const copy = handler(button("COPY THIS LINK")), close = handler(app.element(".dialog__close"));
  await act(async () => { copy(); copy(); }); expect(writeText).toHaveBeenCalledTimes(1);
  await act(async () => close()); await act(async () => button("Share Your Form").click());
  await act(async () => { close(); copy(); resolve(); }); expect(document.querySelector(".form-share-dialog")).not.toBeNull(); expect(writeText).toHaveBeenCalledTimes(1); expect(document.querySelector(".form-share-dialog [role=status]")?.textContent ?? "").not.toContain("copied");
});
// 기능 : 탭을 왕복한 이전 복사 제어와 실제 새 이력 직후 제어를 폐기한다.
it("G47 rejects old tab and history controls before React cleanup", async () => {
  await open(); const writeText = vi.fn().mockResolvedValue(undefined); Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } }); const copy = handler(button("COPY THIS LINK"));
  await act(async () => button("Embed Code").click()); await act(async () => button("Public Link").click()); await act(async () => copy()); expect(writeText).not.toHaveBeenCalled();
  const fresh = handler(button("COPY THIS LINK")); await act(async () => { void router.navigate(router.state.location.pathname + "?formView=responses&next=1#end", { state: { kept: true } }); fresh(); }); expect(writeText).not.toHaveBeenCalled(); expect(router.state.location.hash).toBe("#end");
});
// 기능 : 조합 종료 확정과 연속 입력은 최신 초안을 유지하며 하나의 발송만 실행한다.
it("G47 retains latest input and blocks composition-end confirmation", async () => {
  await open(); await email(); const form = app.element(".form-share-dialog form"), input = app.element(".form-share-dialog form textarea"); const submit = handler(form, "onSubmit"), change = handler(input, "onChange");
  await act(async () => { handler(form,"onCompositionStart")(); change({target:{value:"한글"}}); handler(form,"onCompositionEnd")(); submit({preventDefault(){}}); }); expect(document.querySelector(".form-share-confirm")).toBeNull();
  await act(async () => { change({target:{value:"latest\nmessage"}}); submit({preventDefault(){}}); }); const send = vi.spyOn(store,"sendForm"); const confirm = handler(app.element(".form-share-dialog form"),"onSubmit"); await act(async () => { confirm({preventDefault(){}}); confirm({preventDefault(){}}); change({target:{value:"late"}}); }); await app.settle(900); expect(send).toHaveBeenCalledTimes(1); expect(send.mock.calls[0]![2].message).toBe("latest\nmessage"); expect(document.querySelector("[data-share-id]")).not.toBeNull();
});
// 기능 : 확정 후 조회 오류는 같은 이력 조회로만 복구하며 외부 초점을 보존한다.
it("G47 separates committed send from history lookup failure", async () => {
  await open(); await email(); const read = vi.mocked(store.read).getMockImplementation()!; let fail = true; vi.spyOn(store,"read").mockImplementation(async (...args) => { const data = await read(...args); if (fail && data.shares.length) throw new Error("share lookup unavailable"); return data; }); const send = vi.spyOn(store,"sendForm");
  await act(async () => button("Send form").click()); await act(async () => button("Confirm mock send").click()); await app.settle(900); expect(document.body.textContent).toContain("Mock send is saved"); expect(send).toHaveBeenCalledTimes(1);
  const retry = handler(button("Retry saved share lookup")); fail = false; await act(async () => { app.element(".app-track").focus(); retry(); retry(); }); await app.settle(900); expect(send).toHaveBeenCalledTimes(1); expect(document.querySelector("[data-share-id]")).not.toBeNull(); expect(document.activeElement).toBe(app.element(".app-track"));
});

// 기능 : 수신 선택지 Retry는 현재 실패만 복구하고 이전 재시도와 확인 취소를 분리한다.
it("G47 guards recovered recipient retry and returns focus after confirmation cancel", async()=>{
 await open();const choices=vi.spyOn(store,"shareChoices").mockRejectedValueOnce(new Error("recipients unavailable"));await act(async()=>button("Send Email").click());await app.settle();const retry=handler(button("Retry recipients"));await act(async()=>{button("Retry recipients").focus();retry();retry();});await app.settle();const count=choices.mock.calls.length;await act(async()=>retry());expect(choices).toHaveBeenCalledTimes(count);
 const client=app.element<HTMLSelectElement>('.form-share-dialog form select');await app.choose('.form-share-dialog form select',client.options[1]!.value);const contact=app.element<HTMLSelectElement>('#form-share-contact');await app.choose('#form-share-contact',contact.options[1]!.value);await act(async()=>button("Send form").click());const cancel=handler(button("Cancel mock send"));await act(async()=>{button("Cancel mock send").focus();cancel();});expect(document.activeElement).toBe(button("Send form"));await act(async()=>button("Send form").click());await act(async()=>cancel());expect(document.querySelector('.form-share-confirm')).not.toBeNull();
});
// 기능 : 진행 중 닫기는 일회 실패를 소비하지 않고 새 열림의 첫 시도와 분리된다.
it("G47 cancels a pending send without consuming the next write failure", async()=>{
 await open();await app.click('.dialog__close');await app.choose('[aria-label="Form scenario"]','write-error');await app.settle();await act(async()=>button('Share Your Form').click());await email();await act(async()=>button('Send form').click());await act(async()=>{button('Confirm mock send').click();app.element('.dialog__close').click();});await act(async()=>button('Share Your Form').click());await email();await act(async()=>button('Send form').click());await act(async()=>button('Confirm mock send').click());await app.settle(850);expect(document.querySelector('.form-share-dialog [role=alert]')?.textContent).toContain('preserved');expect(document.querySelector('[data-share-id]')).toBeNull();
});
// 기능 : 허용된 멤버는 게시 링크를 읽되 이메일 쓰기 명령은 실행할 수 없다.
it("G47 allows member link inspection without mock sending", async()=>{
 await open();await app.click('.dialog__close');await act(async()=>runtime.openSession({...runtime.getSnapshot().session!,role:'member'}));await app.settle();await act(async()=>button('Share Your Form').click());expect(app.element<HTMLInputElement>('[aria-label="Public form link"]').value).toContain('/f/studio-a/');await act(async()=>button('Send Email').click());await app.settle();expect(button('Send form').disabled).toBe(true);const send=vi.spyOn(store,'sendForm');await act(async()=>handler(app.element('.form-share-dialog form'),'onSubmit')({preventDefault(){}}));expect(send).not.toHaveBeenCalled();
});
