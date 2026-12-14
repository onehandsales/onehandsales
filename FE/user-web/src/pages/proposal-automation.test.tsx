import { act } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import * as proposals from "@/features/proposals";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "@/app/router/router";
const automationFactory = proposals.createProposalAutomationStore;
const proposalFactory = proposals.createProposalStore;
let documents: ReturnType<typeof proposalFactory>;
let automation: ReturnType<typeof automationFactory>, runtime: Parameters<typeof automationFactory>[0];
// 기능 : 실제 사용 중인 자동화 저장소를 관찰하여 UI의 중복·확정 후 재조회 경계를 검증한다.
beforeEach(function observeAutomation() { vi.spyOn(proposals, 'createProposalStore').mockImplementation((...args) => { const store = proposalFactory(...args); const read = store.read; vi.spyOn(store, 'read').mockImplementation((...input) => { documents = store; return read(...input); }); return store; }); vi.spyOn(proposals, 'createProposalAutomationStore').mockImplementation((...args) => { const store = automationFactory(...args); const read = store.read; vi.spyOn(store, 'read').mockImplementation((...input) => { automation = store; runtime = args[0]; return read(...input); }); return store; }); });
const app = setupPreviewApp("/app/scheduling", true);
// 기능 : React 정리 전 또는 새 화면에서 이전 렌더의 제어를 재호출한다.
function handler(node: HTMLElement, name = 'onClick') { const key = Object.keys(node).find(key => key.startsWith('__reactProps'))!; return (node as unknown as Record<string, Record<string, (event?: unknown) => void>>)[key]![name]!; }
// 기능 : 현재 실행 문맥의 저장 결과를 읽는다.
function scope() { const state = runtime.getSnapshot(); return { actorId: state.session!.id, workspaceId: state.workspaceId!, revision: state.revision }; }
// 기능 : 현재 제안서 조회가 준비되어 활성화된 버튼으로 실제 초점 복귀 대상을 준비한다.
async function clickText(text: string) { await app.waitFor(()=>{const row=Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find(row=>row.textContent?.trim()===text);expect(row).toBeDefined();expect(row!.disabled).toBe(false);}); const button = Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find(row => row.textContent?.trim() === text); if (!button) throw new Error(`Missing ${text}`); await act(async () => { button.focus(); button.click(); }); }
// 기능 : 규칙 편집 재개 버튼을 다른 하단 동작과 구분한다.
function editInputsButton() {
  const button = [...document.querySelectorAll<HTMLButtonElement>(".automation-rule-dialog button")].find(row => row.textContent?.trim() === "Edit inputs");
  if (!button) throw new Error("Edit inputs");
  return button;
}
// 기능 : 실제 예약 유형 Finish와 제안서 생성 경로로 저장된 두 객체를 준비한다.
async function prepare() {
  await app.click(".scheduling-intro button"); await app.click(".calendar-providers button"); await app.click(".calendar-consent input[type=checkbox]"); await app.click(".calendar-consent .scheduling-primary"); await app.waitFor(() => expect(app.element(".scheduling-columns")).toBeTruthy());
  await app.waitFor(() => expect(app.element<HTMLButtonElement>(".scheduling-columns .scheduling-primary").disabled).toBe(false)); await app.click(".scheduling-columns .scheduling-primary"); await app.input('[aria-label="Event Name"]', "Consultation"); await app.input('[aria-label="Event Link"]', "consultation");
  for (let step = 0; step < 4; step++) { await app.click(".event-editor-actions [type=submit]"); await app.settle(100); }
  await app.waitFor(() => expect(app.element(".event-created")).toBeTruthy()); const eventId = app.element(".event-created").dataset.eventTypeId!;
  await app.navigate("/app/proposals?origin=automation#review"); await app.waitFor(() => expect(app.element(".proposal-introduction")).toBeTruthy()); await clickText("Create a Proposal"); await app.waitFor(()=>expect(document.querySelector(".proposal-catalog")).not.toBeNull()); await app.click('[aria-label="Preview Creative Design Brief"]'); await clickText("Use Template"); await app.choose('[aria-label="Proposal Client"]', "studio-a:client-doe"); await app.choose('[aria-label="Proposal Project"]', "studio-a:team-project-2"); await clickText("Create Proposal");
  await app.waitFor(() => expect(app.element(".proposal-editor-screen")).toBeTruthy()); return { eventId, path: router.state.location.pathname, proposalId: app.element(".proposal-editor-screen").dataset.proposalId! };
}
// 기능 : 저장된 설정이 준비된 뒤 하위 규칙 창을 연다.
async function openRule() { await clickText("↟ Automation"); await app.waitFor(() => expect(app.element(".automation-empty")).toBeTruthy()); await clickText("Create New Automation"); }
// 기능 : textarea에도 React의 네이티브 입력 변경을 전달한다.
async function message(value: string) { await act(async () => { const node = app.element<HTMLTextAreaElement>('[aria-label="Automation Message"]'); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!.call(node, value); node.dispatchEvent(new Event("input", { bubbles: true })); }); }
// 기능 : 상하위 저장·취소·재진입과 링크 조회가 동일 규칙·유형 ID 및 다른 문서 상태를 보존하는지 검증한다.
it("G54 separates child persistence from parent drafts and keeps IDs through public navigation", async () => {
  const { eventId, path, proposalId } = await prepare(); await clickText("↟ Automation"); await app.waitFor(() => expect(app.element(".automation-empty")).toBeTruthy()); await app.click(".automation-standard input"); await clickText("Create New Automation");
  await app.choose('[aria-label="Automation Event Type"]', eventId); await message("첫 줄\nSecond line"); await app.choose('[aria-label="Automation Event Type"]', eventId); expect(app.element<HTMLTextAreaElement>('[aria-label="Automation Message"]').value).toBe("첫 줄\nSecond line");
  expect(app.element(".automation-rule-dialog button[type=submit]").classList.contains("button--primary")).toBe(true);
  await act(async () => { const button = app.element<HTMLButtonElement>(".automation-rule-dialog [type=submit]"); button.click(); button.click(); }); await app.waitFor(() => expect(document.querySelector(".automation-dialog")).toBeNull());
  expect(document.activeElement?.textContent).toContain("Automation"); expect(app.element(".proposal-toast").textContent).toContain("Your automation");
  await clickText("↟ Automation"); expect(document.querySelector(".proposal-toast")).toBeNull(); await app.waitFor(() => expect(app.element(".automation-rules li")).toBeTruthy()); const id = app.element(".automation-rules li").dataset.ruleId!;
  expect(app.element(".automation-rules").children).toHaveLength(1); expect(app.element(".automation-rules li").dataset.eventTypeId).toBe(eventId); expect(app.element(".automation-message").textContent).toBe("첫 줄\nSecond line"); expect(app.element<HTMLInputElement>(".automation-standard input").checked).toBe(true);
  await app.click(".automation-standard input"); await clickText("Save Changes"); await app.waitFor(() => expect(document.querySelector(".automation-dialog")).toBeNull());
  await clickText("↟ Automation"); await app.waitFor(() => expect(app.element(".automation-rules li")).toBeTruthy()); expect(app.element<HTMLInputElement>(".automation-standard input").checked).toBe(false);
  await app.click(".automation-rules a"); await app.waitFor(() => expect(router.state.location.pathname).toContain(encodeURIComponent(eventId))); await act(async () => router.navigate(-1));
  await app.waitFor(() => expect(app.element(".proposal-editor-screen").dataset.proposalId).toBe(proposalId)); expect(router.state.location.pathname).toBe(path); expect(document.querySelector(".automation-dialog")).toBeNull();
  await clickText("↟ Automation");
  await app.waitFor(() => expect(app.element(".automation-rules li").dataset.ruleId).toBe(id));
  await app.choose('[aria-label="Automation scenario"]', "unavailable-event");
  await app.waitFor(() => expect(app.element(".automation-rules [role=status]").textContent).toContain("Referenced event type unavailable"));
  expect(app.element<HTMLAnchorElement>(".automation-rules a").getAttribute("href")).toBe("/app/scheduling");
  expect(app.element(".automation-rules li").dataset).toMatchObject({ ruleId: id, eventTypeId: eventId });
  await app.choose('[aria-label="Automation scenario"]', "normal");
  await app.waitFor(() => expect(app.element<HTMLAnchorElement>(".automation-rules a").getAttribute("href")).toContain(encodeURIComponent(eventId)));
  await app.click(".automation-settings-dialog .dialog__close");
  expect(app.element(".proposal-status").textContent).toContain("Drafted"); await app.click(".proposal-editor-toolbar > a:nth-of-type(2)"); expect(router.state.location.search).toBe("?origin=automation"); expect(router.state.location.hash).toBe("#review");
});
// 기능 : IME·검증 실패·하위 닫기·상위 저장과 실패 재시도의 최초 입력 고정을 검증한다.
it("G54 handles IME cancellation, validation and retries without stale success or duplicates", async () => {
  const { eventId } = await prepare(); await app.choose('[aria-label="Automation scenario"]', "write-error"); await openRule();
  await clickText("Save Automation"); expect(app.element(".automation-rule-dialog [role=alert]").textContent).toContain("Select an event type");
  await app.choose('[aria-label="Automation Event Type"]', eventId); await message("😀".repeat(176)); await clickText("Save Automation"); expect(app.element(".automation-rule-dialog [role=alert]").textContent).toContain("175"); await message("IME draft");
  await act(async () => app.element('[aria-label="Automation Message"]').dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }))); await clickText("Save Automation"); expect(app.element<HTMLFieldSetElement>(".automation-rule-dialog fieldset").disabled).toBe(false);
  await app.click(".automation-rule-dialog .dialog__close"); expect(document.activeElement?.textContent).toBe("Create New Automation"); await clickText("Save Changes"); await app.waitFor(() => expect(app.element(".automation-settings-dialog [role=alert]").textContent).toContain("preserved")); await clickText("Save Changes"); await app.waitFor(() => expect(document.querySelector(".automation-dialog")).toBeNull());
  await app.choose('[aria-label="Automation scenario"]', "write-error"); expect(document.querySelector(".proposal-toast")).toBeNull(); await openRule(); await app.choose('[aria-label="Automation Event Type"]', eventId); await message("Original retry\n한글"); await clickText("Save Automation");
  await app.waitFor(() => expect(app.element(".automation-rule-dialog [role=alert]").textContent).toContain("preserved")); expect(app.element<HTMLFieldSetElement>(".automation-rule-dialog fieldset").disabled).toBe(true); await clickText("Retry Save Automation"); await app.waitFor(() => expect(document.querySelector(".automation-dialog")).toBeNull());
  await clickText("↟ Automation"); await app.waitFor(() => expect(app.element(".automation-message").textContent).toBe("Original retry\n한글")); expect(app.element(".automation-rules").children).toHaveLength(1);
});
// 기능 : 이력 이동·시나리오 교체는 미저장 입력을 폐기하고 없는 문서에서 설정에 접근하지 않게 한다.
it("G54 discards modal drafts on navigation, forward history and denied or failed queries", async () => {
  const { eventId, path } = await prepare(); await openRule(); await app.choose('[aria-label="Automation Event Type"]', eventId); await message("Unsaved"); await app.navigate("/app/proposals?new=1#list"); await act(async () => router.navigate(-1)); await app.waitFor(() => expect(app.element(".proposal-editor-screen")).toBeTruthy()); expect(document.querySelector(".automation-dialog")).toBeNull();
  await act(async () => router.navigate(1)); await app.navigate(path); await app.waitFor(() => expect(app.element(".proposal-editor-screen")).toBeTruthy()); await app.choose('[aria-label="Automation scenario"]', "read-error"); await clickText("↟ Automation"); await app.waitFor(() => expect(app.element(".automation-settings-dialog [role=alert]")).toBeTruthy()); await clickText("Retry automations"); await app.waitFor(() => expect(app.element(".automation-empty")).toBeTruthy());
  await app.choose('[aria-label="Automation scenario"]', "denied"); await app.waitFor(() => expect(app.element(".automation-settings-dialog [role=alert]").textContent).toContain("denied")); expect(document.querySelector(".automation-rules")).toBeNull();
  await app.navigate("/app/proposals/missing?old=1#hash"); await app.waitFor(() => expect(app.element('[role=alert]').textContent).toContain("unavailable")); expect(document.querySelector(".automation-dialog")).toBeNull();
});
// 기능 : 저장 중 닫기와 의도적인 두 번째 추가를 구분하여 취소가 객체를 만들지 않는지 검증한다.
it("G54 cancels an in-flight save and gives intentional additions independent rule IDs", async () => {
  const { eventId } = await prepare(); await app.choose('[aria-label="Automation scenario"]', "slow"); await openRule(); await app.choose('[aria-label="Automation Event Type"]', eventId); await clickText("Save Automation"); await app.click(".automation-rule-dialog .dialog__close"); await app.click(".automation-settings-dialog .dialog__close");
  await app.settle(1600); await app.choose('[aria-label="Automation scenario"]', "normal"); await openRule(); await app.choose('[aria-label="Automation Event Type"]', eventId); await clickText("Save Automation"); await app.waitFor(() => expect(document.querySelector(".automation-dialog")).toBeNull());
  await clickText("↟ Automation"); await app.waitFor(() => expect(app.element(".automation-rules").children).toHaveLength(1)); const firstId = app.element(".automation-rules li").dataset.ruleId;
  await clickText("Add New Automation"); expect(app.element<HTMLSelectElement>('[aria-label="Automation Event Type"]').value).toBe(""); await app.choose('[aria-label="Automation Event Type"]', eventId); await clickText("Save Automation"); await app.waitFor(() => expect(document.querySelector(".automation-dialog")).toBeNull());
  await clickText("↟ Automation"); await app.waitFor(() => expect(app.element(".automation-rules").children).toHaveLength(2)); const rows = Array.from(document.querySelectorAll<HTMLElement>(".automation-rules li")); expect(rows[0]!.dataset.ruleId).toBe(firstId); expect(rows[1]!.dataset.ruleId).not.toBe(firstId);
});
// 기능 : 화면 전환마다 모달을 겹치지 않고 같은 표면에서 초안·취소·초점 복귀를 유지하는지 검사한다.
it("G54 uses a single modal when switching between settings and the rule form", async () => {
  await prepare(); await clickText("↟ Automation"); await app.waitFor(() => expect(app.element(".automation-empty")).toBeTruthy());
  const dialog = app.element<HTMLDialogElement>(".automation-dialog"); await app.click(".automation-standard input"); await clickText("Create New Automation");
  expect(document.querySelectorAll("dialog[open]")).toHaveLength(1); expect(app.element(".automation-rule-dialog")).toBe(dialog);
  expect(document.activeElement).toBe(app.element(".automation-rule-dialog [data-dialog-heading]"));
  await app.input('[aria-label="Automation Header Text"]', "Discard this header");
  await act(async () => dialog.dispatchEvent(new Event("cancel", { bubbles: false, cancelable: true })));
  expect(app.element(".automation-settings-dialog")).toBe(dialog); expect(app.element<HTMLInputElement>(".automation-standard input").checked).toBe(false);
  expect(document.activeElement?.textContent).toBe("Create New Automation"); await clickText("Add New Automation");
  expect(document.querySelectorAll("dialog[open]")).toHaveLength(1); expect(app.element<HTMLInputElement>('[aria-label="Automation Header Text"]').value).toBe("Schedule an event");
  await app.click(".automation-rule-dialog .dialog__close"); expect(document.activeElement?.textContent).toBe("Add New Automation");
  await app.click(".automation-settings-dialog .dialog__close"); expect(document.querySelector("dialog[open]")).toBeNull(); expect(document.activeElement?.textContent).toContain("Automation");
});
// 기능 : 같은 렌더에서 연속 필드 변경·즉시 중복 제출해도 전체 마지막 입력을 한 번만 저장한다.
it('G54 review preserves consecutive field input and one submission', async () => {
 const {eventId,proposalId}=await prepare();await openRule();await app.settle();
 const type=handler(app.element('[aria-label="Automation Event Type"]'),'onChange'),header=handler(app.element('[aria-label="Automation Header Text"]'),'onChange'),body=handler(app.element('[aria-label="Automation Message"]'),'onChange'),submit=handler(app.element('.automation-rule-dialog form'),'onSubmit');
 await act(async()=>{type({target:{value:eventId}});header({target:{value:'연속 제목😀'}});body({target:{value:'첫 줄\n마지막 줄'}});submit({preventDefault(){}});submit({preventDefault(){}});});
 await app.waitFor(()=>expect(document.querySelector('.automation-dialog')).toBeNull());expect(automation.current(scope(),proposalId).rules).toMatchObject([{eventTypeId:eventId,header:'연속 제목😀',message:'첫 줄\n마지막 줄'}]);
});
// 기능 : 하위 취소 후 재열기에 이전 Close가 적용되지 않고 조합 종료 직후 제출은 저장하지 않는다.
it('G54 review isolates child close and composition confirmation', async()=>{
 const {eventId,proposalId}=await prepare();await openRule();await app.settle();const close=handler(app.element('.dialog__close'));await act(async()=>close());await clickText('Create New Automation');await act(async()=>close());expect(document.querySelector('.automation-rule-dialog')).not.toBeNull();await app.choose('[aria-label="Automation Event Type"]',eventId);await app.settle();
 const form=app.element('.automation-rule-dialog form');await act(async()=>{handler(form,'onCompositionStart')();handler(form,'onCompositionEnd')();handler(form,'onSubmit')({preventDefault(){}});});await app.settle();expect(automation.current(scope(),proposalId).rules).toHaveLength(0);
 await act(async()=>{handler(form,'onKeyDown')({key:'Enter',keyCode:229,nativeEvent:{isComposing:false},preventDefault(){}});handler(form,'onSubmit')({preventDefault(){}});});await app.settle();expect(automation.current(scope(),proposalId).rules).toHaveLength(0);
});
// 기능 : 실제 새 이력으로 이동한 직후 이전 저장 콜백이 원본을 변경하지 못한다.
it('G54 review blocks a submit immediately after router navigation',async()=>{
 const {eventId,proposalId}=await prepare();await openRule();await app.choose('[aria-label="Automation Event Type"]',eventId);await app.settle();const submit=handler(app.element('.automation-rule-dialog form'),'onSubmit'),create=vi.spyOn(automation,'create');
 await act(async()=>{void router.navigate('/app/proposals?keep=1#new',{state:{keep:'sentinel'}});submit({preventDefault(){}});});await app.settle();expect(create).not.toHaveBeenCalled();expect(automation.current(scope(),proposalId).rules).toHaveLength(0);expect(router.state.location.state).toEqual({keep:'sentinel'});
});
// 기능 : 확정된 규칙의 검증 조회가 실패해도 재저장하지 않고 같은 ID 조회만 재시도한다.
it('G54 review recovers a committed rule without a second create',async()=>{
 const {eventId,proposalId}=await prepare();await openRule();await app.choose('[aria-label="Automation Event Type"]',eventId);await app.settle();const create=vi.spyOn(automation,'create'),original=automation.current;let failed=false;
 vi.spyOn(automation,'current').mockImplementation((...args)=>{const result=original(...args);if(result.rules.length&&!failed){failed=true;throw new Error('saved lookup unavailable');}return result;});
 await clickText('Save Automation');await app.waitFor(()=>expect(document.body.textContent).toContain('saved lookup unavailable'));expect(original(scope(),proposalId).rules).toHaveLength(1);expect(document.body.textContent).toContain('Retry saved automation');await clickText('Retry saved automation');await app.waitFor(()=>expect(document.querySelector('.automation-dialog')).toBeNull());expect(create).toHaveBeenCalledTimes(1);expect(original(scope(),proposalId).rules).toHaveLength(1);
});
// 기능 : 연속 체크의 마지막 값과 확정 설정 조회 복구는 기존 규칙을 보존하며 중복 쓰기를 만들지 않는다.
it('G54 review pins the last reminder input and retries only a committed lookup',async()=>{
 const {proposalId}=await prepare();await clickText('↟ Automation');await app.waitFor(()=>expect(document.querySelector('.automation-empty')).not.toBeNull());const original=automation.current;const write=vi.spyOn(automation,'saveReminder');let failed=false;
 vi.spyOn(automation,'current').mockImplementation((...args)=>{const value=original(...args);if(value.revision&&!failed){failed=true;throw new Error('saved settings lookup unavailable');}return value;});
 const change=handler(app.element('.automation-standard input'),'onChange'),submit=handler(app.element('.automation-settings-dialog form'),'onSubmit'),open=handler(app.element('.automation-empty button'));
 await act(async()=>{change({target:{checked:true}});change({target:{checked:false}});submit({preventDefault(){}});change({target:{checked:true}});submit({preventDefault(){}});open();});expect(document.querySelector('.automation-rule-dialog')).toBeNull();await app.waitFor(()=>expect(document.body.textContent).toContain('saved settings lookup unavailable'));expect(original(scope(),proposalId)).toMatchObject({reminder:false,revision:1,rules:[]});await clickText('Retry saved settings');await app.waitFor(()=>expect(document.querySelector('.automation-dialog')).toBeNull());expect(write).toHaveBeenCalledTimes(1);
});
// 기능 : 복구된 이전 Retry와 현재 조회 중 닫기가 새 방문·외부 초점을 바꾸지 않는다.
it('G54 review rejects recovered retries and preserves external focus',async()=>{
 await prepare();await app.choose('[aria-label="Automation scenario"]','read-error');await clickText('↟ Automation');await app.waitFor(()=>expect(document.querySelector('.automation-query-status button')).not.toBeNull());const retry=handler(app.element('.automation-query-status button'));await clickText('Retry automations');await app.waitFor(()=>expect(document.querySelector('.automation-empty')).not.toBeNull());const calls=vi.mocked(automation.read).mock.calls.length;await act(async()=>retry());await app.settle();expect(vi.mocked(automation.read).mock.calls).toHaveLength(calls);
 const external=app.element('[aria-label="Workspace proposals"]');await act(async()=>external.focus());await app.click('.dialog__close');expect(document.activeElement).toBe(external);await clickText('↟ Automation');const close=handler(app.element('.dialog__close'));await app.navigate(router.state.location.pathname+'?fresh=1#new');await act(async()=>close());expect(router.state.location.search).toBe('?fresh=1');expect(document.querySelector('.automation-dialog')).toBeNull();
});
// 기능 : 정상 저장 알림은 상하위 초안을 보존하고 외부 범위 재설정은 이전 쓰기를 즉시 거부한다.
it('G54 review preserves drafts through publication and blocks replaced contexts',async()=>{
 const {eventId,proposalId}=await prepare();await clickText('↟ Automation');await app.waitFor(()=>expect(document.querySelector('.automation-empty')).not.toBeNull());await app.click('.automation-standard input');await clickText('Create New Automation');await app.choose('[aria-label="Automation Event Type"]',eventId);await message('Keep this draft');
 await act(async()=>{await automation.create(scope(),proposalId,{trigger:'proposal-accepted',action:'schedule-event',eventTypeId:eventId,header:'Other saved rule',message:'Independent'},'external',new AbortController().signal);});await app.waitFor(()=>expect(app.element<HTMLFieldSetElement>('.automation-rule-dialog fieldset').disabled).toBe(false));expect(app.element<HTMLTextAreaElement>('[aria-label="Automation Message"]').value).toBe('Keep this draft');await app.click('.dialog__close');expect(app.element<HTMLInputElement>('.automation-standard input').checked).toBe(false);await app.waitFor(()=>expect(document.activeElement?.textContent).toBe('Add New Automation'));await clickText('Add New Automation');await app.choose('[aria-label="Automation Event Type"]',eventId);const submit=handler(app.element('.automation-rule-dialog form'),'onSubmit'),write=vi.spyOn(automation,'create');
 await act(async()=>{automation.setScenario('normal');submit({preventDefault(){}});});expect(write).not.toHaveBeenCalled();await app.waitFor(()=>expect(document.querySelector('.automation-rules')).not.toBeNull());expect(automation.current(scope(),proposalId).rules).toHaveLength(1);
});
// 기능 : 첫 오류·Unicode 한도·조합 재시작·오래된 Edit/Retry가 새 제출 의도를 바꾸지 않는지 검사한다.
it('G54 review owns field errors, composition restarts and edited retry intents',async()=>{
 const {eventId,proposalId}=await prepare();await app.choose('[aria-label="Automation scenario"]','write-error');await openRule();await clickText('Save Automation');expect(document.activeElement).toBe(app.element('[aria-label="Automation Event Type"]'));expect(document.activeElement?.getAttribute('aria-describedby')).toBe('automation-rule-error');await app.choose('[aria-label="Automation Event Type"]',eventId);await app.input('[aria-label="Automation Header Text"]','😀'.repeat(176));await clickText('Save Automation');expect(document.activeElement).toBe(app.element('[aria-label="Automation Header Text"]'));expect(app.element('#automation-header-count').textContent).toBe('176/175');await app.input('[aria-label="Automation Header Text"]','😀'.repeat(175));
 const form=app.element('.automation-rule-dialog form');await act(async()=>{handler(form,'onCompositionStart')();handler(form,'onCompositionEnd')();handler(form,'onCompositionStart')();});await app.settle(0);await clickText('Save Automation');expect(automation.current(scope(),proposalId).rules).toHaveLength(0);await act(async()=>handler(form,'onCompositionEnd')());await app.settle(0);await clickText('Save Automation');await app.waitFor(()=>expect(document.body.textContent).toContain('preserved'));
 const edit=handler(editInputsButton());
 const oldSubmit=handler(form,'onSubmit');await act(async()=>edit());await message('New intention');await act(async()=>{edit();oldSubmit({preventDefault(){}});});expect(app.element<HTMLFieldSetElement>('.automation-rule-dialog fieldset').disabled).toBe(false);expect(automation.current(scope(),proposalId).rules).toHaveLength(0);await clickText('Save Automation');await app.waitFor(()=>expect(document.querySelector('.automation-dialog')).toBeNull());expect(automation.current(scope(),proposalId).rules).toMatchObject([{header:'😀'.repeat(175),message:'New intention'}]);
});
// 기능 : 같은 경로 새 이력·실행 범위 변경 직후 이전 제어를 차단하며 진행 취소가 실패를 소비하지 않는다.
it('G54 review cancels before commit and rejects departed scopes',async()=>{
 const {eventId,proposalId}=await prepare();await app.choose('[aria-label="Automation scenario"]','write-error');await openRule();await app.choose('[aria-label="Automation Event Type"]',eventId);const submit=handler(app.element('.automation-rule-dialog form'),'onSubmit'),close=handler(app.element('.dialog__close'));
 await act(async()=>{submit({preventDefault(){}});close();});await app.settle();expect(automation.current(scope(),proposalId).rules).toHaveLength(0);await clickText('Create New Automation');await app.choose('[aria-label="Automation Event Type"]',eventId);await clickText('Save Automation');await app.waitFor(()=>expect(document.body.textContent).toContain('preserved'));const stale=handler(app.element('.automation-rule-dialog form'),'onSubmit'),write=vi.spyOn(automation,'create');await act(async()=>{runtime.setWorkspace('studio-a-two');stale({preventDefault(){}});});expect(write).not.toHaveBeenCalled();await act(async()=>runtime.setWorkspace('studio-a'));await app.settle();expect(automation.current(scope(),proposalId).rules).toHaveLength(0);
});
// 기능 : 열린 규칙이 보관 조회 전후 쓰기를 거부하고 멤버는 설정·규칙 읽기만 유지한다.
it('G54 review rechecks archive and member permission at the handler and store',async()=>{
 const {eventId,proposalId}=await prepare();await openRule();await app.choose('[aria-label="Automation Event Type"]',eventId);const submit=handler(app.element('.automation-rule-dialog form'),'onSubmit'),write=vi.spyOn(automation,'create');const original=documents.current(scope(),proposalId)!;
 await act(async()=>{await documents.archive(scope(),proposalId,original.revision,'archive',new AbortController().signal);submit({preventDefault(){}});});expect(write).not.toHaveBeenCalled();await app.waitFor(()=>expect(app.element<HTMLFieldSetElement>('.automation-rule-dialog fieldset').disabled).toBe(true));await app.settle();const currentSubmit=handler(app.element('.automation-rule-dialog form'),'onSubmit');await act(async()=>currentSubmit({preventDefault(){}}));expect(write).not.toHaveBeenCalled();expect(automation.current(scope(),proposalId).rules).toHaveLength(0);await app.click('.dialog__close');await app.click('.dialog__close');const owner=runtime.getSnapshot().session!;
 await act(async()=>runtime.openSession({...owner,role:'member',memberships:{'studio-a':{role:'member'}}}));await app.settle();await clickText('↟ Automation');await app.waitFor(()=>expect(document.querySelector('.automation-standard')).not.toBeNull());expect(app.element<HTMLInputElement>('.automation-standard input').disabled).toBe(true);expect(app.element<HTMLButtonElement>('.automation-footer button[type=submit]').disabled).toBe(true);expect(documents.current(scope(),proposalId)!.archivedAt).not.toBeNull();
});
// 기능 : 규칙 공개 링크와 이전 Automation 진입이 새 이력의 query/hash/state를 덮지 않는다.
it('G54 review blocks old public links and old entry callbacks after history changes',async()=>{
 const {eventId,proposalId,path}=await prepare();await openRule();await app.choose('[aria-label="Automation Event Type"]',eventId);await clickText('Save Automation');await app.waitFor(()=>expect(document.querySelector('.automation-dialog')).toBeNull());await clickText('↟ Automation');await app.waitFor(()=>expect(document.querySelector('.automation-rules a')).not.toBeNull());const link=app.element('.automation-rules a');await act(async()=>{void router.navigate(path+'?next=1#history',{state:{keep:'history'}});link.click();});expect(router.state.location.pathname+router.state.location.search+router.state.location.hash).toBe(path+'?next=1#history');expect(router.state.location.state).toEqual({keep:'history'});await app.settle();const open=handler(app.element('[data-proposal-open="automation"]'));await act(async()=>{void router.navigate(path+'?next=2#history',{state:{keep:'second'}});open();});await app.settle();expect(document.querySelector('.automation-dialog')).toBeNull();expect(automation.current(scope(),proposalId).rules).toHaveLength(1);
});
// 기능 : 실패 의도에서 입력 수정으로 돌아올 때 제거되는 버튼의 초점만 입력으로 복구한다.
it.each([false,true])('extra review G54 restores Edit inputs focus while preserving external focus (%s)',async(external)=>{
 const {eventId,proposalId}=await prepare();await app.choose('[aria-label="Automation scenario"]','write-error');await openRule();await app.choose('[aria-label="Automation Event Type"]',eventId);await clickText('Save Automation');await app.waitFor(()=>expect(document.body.textContent).toContain('preserved'));const edit=editInputsButton(),oldEdit=handler(edit),outside=app.element('[aria-label="Workspace proposals"]');
 await act(async()=>{(external?outside:edit).focus();oldEdit();});expect(app.element<HTMLFieldSetElement>('.automation-rule-dialog fieldset').disabled).toBe(false);expect(document.activeElement === (external?outside:app.element('[aria-label="Automation Event Type"]'))).toBe(true);await message('Edited but unsaved');await act(async()=>oldEdit());expect(app.element<HTMLTextAreaElement>('[aria-label="Automation Message"]').value).toBe('Edited but unsaved');expect(automation.current(scope(),proposalId).rules).toHaveLength(0);
});
// 기능 : 실패 후 읽기 불가·보관으로 전환된 편집 재개 제어는 UI와 handler 양쪽에서 제한한다.
it.each(['query-error','archived'])('extra review G54 disables Edit inputs after %s',async(mode)=>{
 const {eventId,proposalId}=await prepare();await app.choose('[aria-label="Automation scenario"]','write-error');await openRule();await app.choose('[aria-label="Automation Event Type"]',eventId);await clickText('Save Automation');await app.waitFor(()=>expect(document.body.textContent).toContain('preserved'));const oldEdit=handler(editInputsButton());
 if(mode==='query-error'){vi.mocked(automation.read).mockRejectedValueOnce(new Error('options now unavailable'));await act(async()=>{await automation.saveReminder(scope(),proposalId,0,false,'published-setting',new AbortController().signal);});await app.waitFor(()=>expect(document.body.textContent).toContain('options now unavailable'));}
 else {const proposal=documents.current(scope(),proposalId)!;await act(async()=>{await documents.archive(scope(),proposalId,proposal.revision,'archive-after-failure',new AbortController().signal);});await app.settle();}
 expect(editInputsButton().disabled).toBe(true);await act(async()=>oldEdit());expect(app.element<HTMLFieldSetElement>('.automation-rule-dialog fieldset').disabled).toBe(true);expect(automation.current(scope(),proposalId).rules).toHaveLength(0);
});
// 기능 : 정상 publish 뒤 상위 조회 오류가 입력을 제거해도 소유 초점은 오류로 옮기고 외부 초점은 유지한다.
it.each([false,true])('extra review G54 retains focus when parent inputs disappear on lookup error (%s)',async(external)=>{
 const {eventId,proposalId}=await prepare();await clickText('↟ Automation');await app.waitFor(()=>expect(document.querySelector('.automation-standard input')).not.toBeNull());await app.click('.automation-standard input');const input=app.element('.automation-standard input'),outside=app.element('[aria-label="Workspace proposals"]');await act(async()=>(external?outside:input).focus());vi.mocked(automation.read).mockRejectedValueOnce(new Error('parent lookup unavailable'));
 await act(async()=>{await automation.create(scope(),proposalId,{trigger:'proposal-accepted',action:'schedule-event',eventTypeId:eventId,header:'Independent',message:'Stored rule'},'publish-rule',new AbortController().signal);});await app.waitFor(()=>expect(document.body.textContent).toContain('parent lookup unavailable'));expect(document.activeElement === (external?outside:app.element('.automation-query-status button'))).toBe(true);await clickText('Retry automations');await app.waitFor(()=>expect(document.querySelector('.automation-standard input')).not.toBeNull());expect(app.element<HTMLInputElement>('.automation-standard input').checked).toBe(false);expect(automation.current(scope(),proposalId).rules).toHaveLength(1);
});
// 기능 : 편집 재개 직후 조회 실패나 보관이 확정되면 예약 초점을 현재 오류 또는 제목에서 끝낸다.
it.each([['query-error',false],['archived',false],['query-error',true],['archived',true]] as const)('extra review G54 resolves pending Edit focus after %s with external focus %s',async(mode,external)=>{
 const {eventId,proposalId}=await prepare();await app.choose('[aria-label="Automation scenario"]','write-error');await openRule();await app.choose('[aria-label="Automation Event Type"]',eventId);await clickText('Save Automation');await app.waitFor(()=>expect(document.body.textContent).toContain('preserved'));const edit=editInputsButton(),resume=handler(edit);
 if(mode==='query-error')vi.mocked(automation.read).mockRejectedValueOnce(new Error('editing lookup unavailable'));
 const outside=app.element('[aria-label="Workspace proposals"]');
 await act(async()=>{edit.focus();resume();if(external)outside.focus();if(mode==='query-error')await automation.saveReminder(scope(),proposalId,0,false,'edit-publish',new AbortController().signal);else {const proposal=documents.current(scope(),proposalId)!;await documents.archive(scope(),proposalId,proposal.revision,'edit-archive',new AbortController().signal);}});await app.settle();
 const target=external?outside:app.element(mode==='query-error'?'.automation-query-status button':'.automation-rule-dialog [data-dialog-heading]');
 expect(document.activeElement === target,`Actual focus: ${document.activeElement?.tagName} ${document.activeElement?.getAttribute('aria-label')} disabled=${document.activeElement?.matches(':disabled')}`).toBe(true);expect(app.element<HTMLFieldSetElement>('.automation-rule-dialog fieldset').disabled).toBe(true);expect(automation.current(scope(),proposalId).rules).toHaveLength(0);
});
