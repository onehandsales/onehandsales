import { act } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
import * as contracts from "@/features/contracts";
import { router } from "./router";
const factory = contracts.createContractStore;
let store: ReturnType<typeof factory>;
// 기능 : 실제 계약 저장소의 조회와 외부 문맥 전환을 관찰한다.
beforeEach(function observe() { vi.spyOn(contracts, "createContractStore").mockImplementation((...args) => { const instance = factory(...args); const read = instance.read; vi.spyOn(instance, "read").mockImplementation((...input) => { store = instance; return read(...input); }); return instance; }); });
const app = setupPreviewApp("/app/contracts", true);
// 기능 : 이전 렌더의 이벤트를 보존해 React 정리 전 수명 경계를 검사한다.
function handler(node: HTMLElement, name = "onClick") { const key = Object.keys(node).find(key => key.startsWith("__reactProps"))!; return (node as unknown as Record<string, Record<string, (event?: unknown) => void>>)[key]![name]!; }
// 기능 : 현재 화면의 정확한 버튼 문구를 선택한다.
function button(text: string) { const node = Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find(node => node.textContent?.trim() === text); if (!node) throw new Error(text); return node; }
// 기능 : 기존 고객과 프로젝트로 선택 단계를 준비한다.
async function open() { await app.settle(); await act(async () => button("Create a Contract").click()); await app.waitFor(() => expect(document.querySelector('.contract-create')).not.toBeNull()); await app.choose('[aria-label="Contract Template"]', "contract-template:design"); await app.choose('[aria-label="Contract Client"]', "studio-a:client-doe"); await app.choose('[aria-label="Contract Project"]', "studio-a:team-project-2"); }
// 기능 : 기본 정보의 같은 처리 구간 입력과 즉시 이동이 전체 값을 보존하는지 확인한다.
it("G40 retains consecutive basic fields before Continue", async () => {
  await open(); await act(async () => button("Create Contract").click());
  const region = handler(app.element('[aria-label="Contract state"]'), "onChange"), type = handler(app.element('[aria-label="Contract business type"]'), "onChange"), name = handler(app.element('[aria-label="Contract company name"]'), "onChange"), submit = handler(app.element('.contract-step form'), "onSubmit");
  await act(async () => { region({ target: { value: "CA" } }); type({ target: { value: "sole proprietorship" } }); name({ target: { value: "연속 회사" } }); submit({ preventDefault() {} }); });
  expect(app.element('.contract-step h1').textContent).toBe("SCOPE OF WORK"); await act(async () => button("‹ GO BACK").click()); expect(app.element<HTMLInputElement>('[aria-label="Contract company name"]').value).toBe("연속 회사"); expect(app.element<HTMLSelectElement>('[aria-label="Contract state"]').value).toBe("CA");
});
// 기능 : 같은 단계로 돌아와도 이전 단계 방문의 Continue와 Cancel은 재사용하지 않는다.
it("G40 retires previous step and closed wizard controls", async () => {
  await open(); const submit = handler(app.element('.contract-create form'), "onSubmit"), close = handler(button("Cancel")); await act(async () => submit({ preventDefault() {} })); await act(async () => button("‹ CHANGE SELECTION").click()); await act(async () => submit({ preventDefault() {} })); expect(document.querySelector('.contract-create')).not.toBeNull(); await act(async () => close()); expect(document.querySelector('.contract-create')).not.toBeNull();
});
// 기능 : 조합 종료 직후와 229 확정은 단계 이동으로 소비하지 않는다.
it("G40 blocks compositionend and keyCode229 submission", async () => {
  await open(); const form = app.element('.contract-create form');
  await act(async () => { handler(form, "onCompositionStart")(); handler(form, "onCompositionEnd")(); handler(form, "onSubmit")({ preventDefault() {} }); }); expect(document.querySelector('.contract-create')).not.toBeNull();
  await act(async () => { form.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", keyCode: 229, bubbles: true, cancelable: true })); handler(form, "onSubmit")({ preventDefault() {} }); }); expect(document.querySelector('.contract-create')).not.toBeNull();
});
// 기능 : 실제 이력과 동일 시나리오 재설정 직후 이전 닫기가 목적지를 덮지 않는다.
it("G40 blocks previous navigation controls immediately", async () => {
  await open(); const close = handler(button("Cancel")); await act(async () => { void router.navigate('/app/contracts?external=keep#new', { state: { marker: 1 } }); close(); }); expect(router.state.location.search).toBe('?external=keep'); expect(router.state.location.hash).toBe('#new'); expect(router.state.location.state).toEqual({ marker: 1 });
  await open(); const older = handler(button("Cancel")); await act(async () => { store.setScenario("normal"); older(); }); await app.settle(); expect(document.querySelector('.contract-create')).not.toBeNull();
});
// 기능 : 복구된 조회의 예전 Retry는 재조회나 최신 초점 변경을 일으키지 않는다.
it("G40 consumes only current failed query Retry", async () => {
  await app.choose('[aria-label="Contract scenario"]', "read-error"); await app.settle(); const retry = handler(button("Retry loading contracts")); await act(async () => retry()); await app.settle(); const read = vi.spyOn(store, "read"); const before = read.mock.calls.length; await act(async () => retry()); await app.settle(); expect(read.mock.calls.length).toBe(before);
});
// 기능 : 파일 교체와 같은 구간의 업무 입력을 보존하고 예전 Remove는 새 첨부를 지우지 않는다.
it("G40 preserves attachment replacement, text and stale Remove boundaries", async () => {
  await open(); await act(async () => button("Create Contract").click()); await app.choose('[aria-label="Contract state"]', "CA"); await app.choose('[aria-label="Contract business type"]', "sole proprietorship"); await act(async () => button("Continue").click());
  const choose = handler(app.element('[aria-label="Attach statement of work"]'), "onChange");
  await act(async () => choose({ target: { files: [new File(["first"], "first.txt", { type: "text/plain" })], value: "" } })); const remove = handler(button("Remove"));
  const text = handler(app.element('[aria-label="Contract scope of work"]'), "onChange");
  await act(async () => { choose({ target: { files: [new File(["second"], "second.txt", { type: "text/plain" })], value: "" } }); text({ target: { value: "최신 업무 범위" } }); remove(); });
  expect(app.element('.contract-local-file').textContent).toContain("second.txt"); expect(app.element<HTMLTextAreaElement>('[aria-label="Contract scope of work"]').value).toBe("최신 업무 범위");
  await act(async () => choose({ target: { files: [new File([], "empty.txt", { type: "text/plain" })], value: "" } })); expect(app.element('.contract-local-file').textContent).toContain("second.txt");
  await act(async () => button("Continue").click()); await act(async () => button("‹ GO BACK").click()); expect(app.element('.contract-local-file').textContent).toContain("second.txt");
});
// 기능 : 첫 오류 필드와 설명을 연결하고 조합 검색은 마지막 값만 URL에 반영한다.
it("G40 links the first error and preserves composed search context", async () => {
  await act(async () => button("Create a Contract").click()); await app.waitFor(() => expect(document.querySelector('.contract-create')).not.toBeNull()); await act(async () => button("Create Contract").click()); const field = app.element('[aria-label="Contract Template"]'); expect(document.activeElement).toBe(field); expect(document.getElementById(field.getAttribute("aria-describedby")!)?.textContent).toContain("Design");
  await app.navigate('/app/contracts?q=seed&external=keep#origin'); await app.settle(); const input = app.element('[aria-label="Search contracts"]');
  await act(async () => { handler(input, "onCompositionStart")(); handler(input, "onChange")({ target: { value: "한" } }); handler(input, "onChange")({ target: { value: "한글" } }); }); expect(router.state.location.search).toContain("q=seed"); await act(async () => handler(input, "onCompositionEnd")()); await app.settle(); expect(new URLSearchParams(router.state.location.search).get("q")).toBe("한글"); expect(router.state.location.hash).toBe("#origin"); expect(router.state.location.search).toContain("external=keep");
});
// 기능 : 단계 초안 취소의 복귀 초점은 현재 조회를 기다리고 외부로 옮긴 초점은 유지한다.
it("G40 restores owned cancel focus and preserves an external focus", async () => {
  await open(); await act(async () => button("Create Contract").click()); const exit = app.element('[aria-label="Exit contract setup"]'); await act(async () => { exit.focus(); exit.click(); }); await app.waitFor(() => expect(document.activeElement).toBe(button("Create a Contract")));
  await open(); await act(async () => button("Create Contract").click()); const close = handler(app.element('[aria-label="Exit contract setup"]')); const outside = app.element('[aria-label="Contract scenario"]'); await act(async () => { outside.focus(); close(); }); await app.settle(); expect(document.activeElement).toBe(outside);
});

// 기능 : 지급 단계까지 저장 없이 이동한다.
async function paymentStep() { await open(); await act(async () => button("Create Contract").click()); await app.choose('[aria-label="Contract state"]', "CA"); await app.choose('[aria-label="Contract business type"]', "sole proprietorship"); await act(async () => button("Continue").click()); await act(async () => handler(app.element('[aria-label="Contract scope of work"]'), "onChange")({ target: { value: "Payment snapshot scope" } })); await act(async () => button("Continue").click()); }
// 기능 : 같은 렌더의 지급 변경과 최종 청구 옵션이 하나의 생성 snapshot에 반영된다.
it("G41 retains last payment fields and invoice toggle before submission", async () => {
  await paymentStep(); const create = vi.spyOn(store, "create");
  const rate = handler(app.element('[aria-label="Contract hourly rate"]'), "onChange"), deposit = handler(app.element('[aria-label="Contract deposit"]'), "onChange"), days = handler(app.element('[aria-label="Contract payment days"]'), "onChange"), submit = handler(app.element('.contract-step form'), "onSubmit");
  await act(async () => { rate({ target: { value: "31.25" } }); deposit({ target: { value: "0" } }); days({ target: { value: "30" } }); submit({ preventDefault() {} }); });
  expect(app.element('.contract-step h1').textContent).toBe("INVOICING SETTINGS"); expect(create).not.toHaveBeenCalled();
  const toggle = handler(app.element('[aria-label="Schedule contract invoices"]'), "onChange"), save = handler(app.element('.contract-step form'), "onSubmit"), back = handler(button("‹ GO BACK"));
  await act(async () => { toggle({ target: { checked: false } }); save({ preventDefault() {} }); toggle({ target: { checked: true } }); back(); save({ preventDefault() {} }); });
  await app.waitFor(() => expect(document.querySelector('.contract-editor')).not.toBeNull()); expect(create).toHaveBeenCalledTimes(1); const result = await create.mock.results[0]!.value;
  expect(result.payment).toMatchObject({rateMinor:3125,depositMinor:0,days:30,autoSend:false}); expect(result.signature).toBeNull(); expect(result.customerSignature).toBeNull(); expect(result.sentAt).toBeNull();
});
// 기능 : 보증금의 실제 빈 오류를 첫 필드에 연결하고 0 입력 후 명시 검증에서 해소한다.
it("G41 focuses deposit errors and accepts zero on the next validation", async () => {
  await paymentStep(); await act(async () => button("Create Contract").click()); const deposit = app.element('[aria-label="Contract deposit"]'); expect(document.activeElement).toBe(deposit); expect(deposit.getAttribute("aria-invalid")).toBe("true"); await app.input('[aria-label="Contract deposit"]', "0"); expect(document.querySelector('.contract-deposit-error')).not.toBeNull(); await act(async () => button("Create Contract").click()); expect(app.element('.contract-step h1').textContent).toBe("INVOICING SETTINGS");
});

// 기능 : 저장 실패의 같은 입력은 같은 의도로 재시도하고 중간 변경은 잠금으로 차단한다.
it("G41 retries a frozen creation intent with the same ID", async () => {
  await app.choose('[aria-label="Contract scenario"]', "write-error"); await paymentStep(); await app.input('[aria-label="Contract deposit"]', "0"); await act(async () => button("Create Contract").click()); const create = vi.spyOn(store, "create");
  const save = handler(app.element('.contract-step form'), "onSubmit"); await act(async () => save({preventDefault(){}})); await app.waitFor(() => expect(document.querySelector('.contract-error')?.textContent).toContain("preserved"));
  await act(async () => handler(app.element('.contract-step form'), "onSubmit")({preventDefault(){}})); await app.waitFor(() => expect(document.querySelector('.contract-editor')).not.toBeNull()); expect(create).toHaveBeenCalledTimes(2); expect(create.mock.calls[0]![3]).toBe(create.mock.calls[1]![3]);
});
// 기능 : 생성 확정 후 조회 실패는 같은 저장 ID의 조회로만 복구한다.
it("G41 keeps committed creation when its next query fails", async () => {
  await paymentStep(); await app.input('[aria-label="Contract deposit"]', "0"); await act(async () => button("Create Contract").click()); const original = store.create; const read = vi.mocked(store.read).getMockImplementation()!; let committed = false;
  vi.spyOn(store, "read").mockImplementation((...args) => committed ? Promise.reject(new Error("Committed read failed")) : read(...args));
  const create = vi.spyOn(store, "create").mockImplementation(async (...args) => { const row = await original(...args); committed = true; return row; });
  const oldSave = handler(app.element('.contract-step form'), "onSubmit"); await act(async () => oldSave({preventDefault(){}})); await app.waitFor(() => expect(document.body.textContent).toContain("Committed read failed"));
  const row = await create.mock.results[0]!.value; expect(decodeURIComponent(router.state.location.pathname)).toContain(row.id); expect(document.body.textContent).not.toContain("Contract unavailable."); await act(async () => oldSave({preventDefault(){}})); expect(create).toHaveBeenCalledTimes(1); committed = false; await act(async () => button("Retry loading contracts").click()); await app.waitFor(() => expect(document.querySelector('.contract-editor')?.getAttribute("data-contract-id")).toBe(row.id)); expect(create).toHaveBeenCalledTimes(1);
});
// 기능 : 생성 요청 직후 취소와 새 이력은 이전 최종 Submit을 다시 실행하지 않는다.
it("G41 cancels pending creation and blocks the previous final submit", async () => {
  await paymentStep(); await app.input('[aria-label="Contract deposit"]', "0"); await act(async () => button("Create Contract").click()); const create = vi.spyOn(store, "create"); const save = handler(app.element('.contract-step form'), "onSubmit"), cancel = handler(app.element('[aria-label="Exit contract setup"]'));
  await act(async () => { save({preventDefault(){}}); cancel(); save({preventDefault(){}}); }); await app.settle(); expect(create).toHaveBeenCalledTimes(1); expect(document.querySelector('.contract-editor')).toBeNull(); expect(document.body.textContent).toContain("Create a Contract");
});

// 기능 : 유효한 종료일 옆의 잘못된 시작일 오류는 시작 필드에 연결한다.
it("G41 focuses the invalid start date without moving stored dates", async () => {
  await paymentStep(); await app.input('[aria-label="Contract deposit"]', "0"); await app.input('[aria-label="Contract start date"]', ""); await act(async () => button("Create Contract").click()); expect(document.activeElement).toBe(app.element('[aria-label="Contract start date"]')); expect(app.element<HTMLInputElement>('[aria-label="Contract end date"]').value).toBe("2024-03-08");
});

// 기능 : 실제 생성 경로로 저장된 초안을 준비한다.
async function createDraft() { await paymentStep(); await app.input('[aria-label="Contract deposit"]', "0"); await act(async () => button("Create Contract").click()); await act(async () => button("Continue").click()); await app.waitFor(() => expect(document.querySelector('.contract-editor')).not.toBeNull()); await app.settle(); }
// 기능 : 추천과 필터의 같은 방문 재열기에서 이전 선택·Toggle을 거부한다.
it("G40 final isolates reopened suggested templates and project filter controls", async()=>{
  await open();const toggle=Array.from(document.querySelectorAll<HTMLButtonElement>('button')).find(node=>node.textContent?.includes('Suggested Templates'))!;await act(async()=>toggle.click());const oldSelect=handler(app.element('.contract-suggested div button:last-child')),oldToggle=handler(toggle);await act(async()=>toggle.click());await act(async()=>toggle.click());await act(async()=>{oldToggle();oldSelect();});expect(toggle.getAttribute('aria-expanded')).toBe('true');expect(app.element<HTMLSelectElement>('[aria-label="Contract Template"]').value).toBe('contract-template:design');
  await act(async()=>button('Cancel').click());await createDraft();await app.navigate('/app/contracts');await app.settle();await act(async()=>button('Filters').click());const select=handler(app.element('[aria-label="Contract project filter"]'),'onChange'),close=handler(button('Filters'));await act(async()=>button('Filters').click());await act(async()=>button('Filters').click());await act(async()=>{close();select({target:{value:'studio-a:team-project-2'}});});expect(document.querySelector('[aria-label="Contract project filter"]')).not.toBeNull();expect(router.state.location.search).toBe('');
});
// 기능 : 생성·전환·목 서명의 같은 ID를 활동과 검색에서 열고 각 출발 문맥으로 복귀한다.
it("G40–G43 final returns the signed contract from dashboard activity and search", async()=>{
  await createDraft();const id=app.element('.contract-editor').getAttribute('data-contract-id')!;
  await act(async()=>button("Convert to Fully Editable").click());await act(async()=>button("Confirm Change").click());await app.waitFor(()=>expect(document.querySelector('[data-contract-type="Fully Editable"]')).not.toBeNull());await app.settle();await act(async()=>button("Sign Contract").click());await app.input('[aria-label="Contract signature name"]',"Connected author");await act(async()=>button("Confirm Signature").click());await app.waitFor(()=>expect(document.querySelector('.contract-status')?.textContent).toContain("Finalized"));
  const origin='/app?external=contracts&ledgerFrom=2024-01-01&ledgerTo=2024-02-29#origin';const state={marker:"contract-return"};await act(async()=>{await router.navigate(origin,{state});});await app.waitFor(()=>expect(document.querySelectorAll(`.dashboard-activities [data-target-id="${id}"]`)).toHaveLength(2));await app.click(`.dashboard-activities [data-target-id="${id}"] a`);await app.waitFor(()=>expect(document.querySelector('.contract-editor')?.getAttribute('data-contract-id')).toBe(id));expect(app.element('[data-author-signature]').textContent).toBe("Connected author");await app.click('.search-return');expect(router.state.location.pathname+router.state.location.search+router.state.location.hash).toBe(origin);expect(router.state.location.state).toEqual(state);
  await app.click('.global-search-trigger');await app.input('[aria-label="Search Bonsai"]',"Design Contract");await app.waitFor(()=>expect(app.element<HTMLButtonElement>('[data-search-kind="Contract"]').disabled).toBe(false));await app.click('[data-search-kind="Contract"]');await app.waitFor(()=>expect(document.querySelector('.contract-editor')?.getAttribute('data-contract-id')).toBe(id));expect(app.element('.search-return').textContent).toBe("Back to search origin");await app.click('.search-return');expect(router.state.location.pathname+router.state.location.search+router.state.location.hash).toBe(origin);expect(router.state.location.state).toEqual(state);
});
// 기능 : 이름의 마지막 입력을 즉시 확정하고 렌더 전 후속 입력과 중복 제출을 차단한다.
it("G43 captures the latest signature name and locks the submitted intent", async () => {
  await createDraft(); await act(async()=>button("Sign Contract").click()); const sign=vi.spyOn(store,"sign"); const change=handler(app.element('[aria-label="Contract signature name"]'),"onChange"),submit=handler(app.element('.contract-sign-dialog form'),"onSubmit");
  await act(async()=>{change({target:{value:"  한글 작성자  "}});submit({preventDefault(){}});change({target:{value:"Overwritten"}});submit({preventDefault(){}});}); await app.waitFor(()=>expect(document.querySelector('.contract-status')?.textContent).toContain('Finalized')); expect(sign).toHaveBeenCalledTimes(1); const row=await sign.mock.results[0]!.value;expect(row.signature.name).toBe("한글 작성자");expect(row.customerSignature).toBeNull();expect(row.sentAt).toBeNull();expect(button("Send Contract").disabled).toBe(true);
});
// 기능 : 조합 종료 직후·229 확정은 저장하지 않고 새 조합도 이전 예약에 의해 해제되지 않는다.
it("G43 blocks IME confirmation and consecutive composition", async()=>{
  await createDraft();await act(async()=>button("Sign Contract").click());await app.input('[aria-label="Contract signature name"]',"작성자");const sign=vi.spyOn(store,"sign"),form=app.element('.contract-sign-dialog form'),submit=handler(form,"onSubmit");
  await act(async()=>{handler(form,"onCompositionStart")();handler(form,"onCompositionEnd")();submit({preventDefault(){}});handler(form,"onCompositionStart")();});await act(async()=>submit({preventDefault(){}}));expect(sign).not.toHaveBeenCalled();await act(async()=>handler(form,"onCompositionEnd")());
  await act(async()=>{form.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",keyCode:229,bubbles:true,cancelable:true}));submit({preventDefault(){}});});expect(sign).not.toHaveBeenCalled();
});
// 기능 : 닫기 직후 이전 확정과 재열린 서명창에 대한 이전 닫기를 차단한다.
it("G43 retires signature controls immediately on close", async()=>{
  await createDraft();await act(async()=>button("Sign Contract").click());await app.input('[aria-label="Contract signature name"]',"Old name");const sign=vi.spyOn(store,"sign"),submit=handler(app.element('.contract-sign-dialog form'),"onSubmit"),close=handler(app.element('.contract-sign-dialog [aria-label="Close dialog"]'));
  await act(async()=>{close();submit({preventDefault(){}});});expect(sign).not.toHaveBeenCalled();await act(async()=>button("Sign Contract").click());await act(async()=>{close();submit({preventDefault(){}});});expect(document.querySelector('.contract-sign-dialog')).not.toBeNull();expect(app.element<HTMLInputElement>('[aria-label="Contract signature name"]').value).toBe("");
});
// 기능 : 이름 오류를 입력에 연결하고 실패 재시도는 같은 의도·이름으로 확정하며 외부 초점을 보존한다.
it("G43 validates names and preserves retry identity and external focus", async()=>{
  await createDraft();await app.choose('[aria-label="Contract scenario"]',"write-error");await app.settle();await act(async()=>button("Sign Contract").click());const sign=vi.spyOn(store,"sign");await act(async()=>handler(app.element('.contract-sign-dialog form'),"onSubmit")({preventDefault(){}}));const input=app.element('[aria-label="Contract signature name"]');expect(document.activeElement).toBe(input);expect(input.getAttribute("aria-invalid")).toBe("true");expect(document.getElementById(input.getAttribute("aria-describedby")!)?.textContent).toContain("1–200");
  await app.input('[aria-label="Contract signature name"]',"  Retry 작성자  ");const outside=app.element('[aria-label="Contract scenario"]');await act(async()=>{button("Confirm Signature").click();outside.focus();});await app.waitFor(()=>expect(document.querySelector('.contract-sign-dialog [role="alert"]')?.textContent).toContain("preserved"));expect(document.activeElement).toBe(outside);
  await act(async()=>button("Confirm Signature").click());await app.waitFor(()=>expect(document.querySelector('.contract-status')?.textContent).toContain("Finalized"));expect(sign).toHaveBeenCalledTimes(2);expect(sign.mock.calls[0]![4]).toBe(sign.mock.calls[1]![4]);expect(sign.mock.calls[1]![3]).toBe("Retry 작성자");expect(document.activeElement).toBe(outside);
});
// 기능 : 200자 경계와 실패 후 입력 변경의 새 의도·정상 확정 초점을 확인한다.
it("G43 rejects overlong names and replaces an edited failed intent", async()=>{
  await createDraft();await app.choose('[aria-label="Contract scenario"]',"write-error");await app.settle();await act(async()=>button("Sign Contract").click());const sign=vi.spyOn(store,"sign");const change=handler(app.element('[aria-label="Contract signature name"]'),"onChange");await act(async()=>{change({target:{value:"가".repeat(201)}});handler(app.element('.contract-sign-dialog form'),"onSubmit")({preventDefault(){}});});expect(sign).not.toHaveBeenCalled();expect(document.activeElement).toBe(app.element('[aria-label="Contract signature name"]'));
  await app.input('[aria-label="Contract signature name"]',"가".repeat(200));expect(app.element('[data-signature-preview]').textContent).toHaveLength(200);await act(async()=>button("Confirm Signature").click());await app.waitFor(()=>expect(document.querySelector('.contract-sign-dialog [role="alert"]')?.textContent).toContain("preserved"));await app.input('[aria-label="Contract signature name"]',"Edited author");await act(async()=>{button("Confirm Signature").focus();button("Confirm Signature").click();});await app.waitFor(()=>expect(document.querySelector('.contract-status')?.textContent).toContain("Finalized"));expect(sign.mock.calls[0]![4]).not.toBe(sign.mock.calls[1]![4]);expect(app.element('[data-author-signature]').textContent).toBe("Edited author");expect(document.activeElement).toBe(app.element('.contract-paper-area .contract-document h1'));
});
// 기능 : 서명 확정 뒤 실패 조회는 같은 계약 조회로 복구하고 과거 Confirm을 다시 저장하지 않는다.
it("G43 preserves committed signature across query failure and restores owned focus", async()=>{
  await createDraft();await act(async()=>{button("Sign Contract").focus();button("Sign Contract").click();});await app.input('[aria-label="Contract signature name"]',"Committed author");const original=store.sign,read=vi.mocked(store.read).getMockImplementation()!;let fail=false;
  vi.spyOn(store,"read").mockImplementation(async(...args)=>{const data=await read(...args);if(fail)throw new Error("Signed query failed");return data;});const sign=vi.spyOn(store,"sign").mockImplementation(async(...args)=>{const row=await original(...args);fail=true;return row;});const submit=handler(app.element('.contract-sign-dialog form'),"onSubmit");await act(async()=>{button("Confirm Signature").focus();submit({preventDefault(){}});});await app.waitFor(()=>expect(document.body.textContent).toContain("Signed query failed"));expect(document.activeElement).toBe(button("Retry loading contracts"));await act(async()=>submit({preventDefault(){}}));expect(sign).toHaveBeenCalledTimes(1);const row=await sign.mock.results[0]!.value;expect(row.signature.name).toBe("Committed author");expect(row.sentAt).toBeNull();expect(row.customerSignature).toBeNull();fail=false;await act(async()=>button("Retry loading contracts").click());await app.waitFor(()=>expect(document.querySelector('.contract-status')?.textContent).toContain("Finalized"));expect(document.querySelector('[data-customer-signature="empty"]')?.textContent).toBe("");expect(document.querySelector('.contract-settings')).toBeNull();
});
// 기능 : 실제 이력·범위 변경 직후 서명 쓰기를 막고 취소한 실패 의도는 실패 상태를 소비하지 않는다.
it("G43 blocks stale route and scope signatures and cancels pending failure", async()=>{
  await createDraft();await app.choose('[aria-label="Contract scenario"]',"write-error");await app.settle();await act(async()=>button("Sign Contract").click());await app.input('[aria-label="Contract signature name"]',"Cancelled author");const sign=vi.spyOn(store,"sign"),submit=handler(app.element('.contract-sign-dialog form'),"onSubmit"),close=handler(app.element('.contract-sign-dialog [aria-label="Close dialog"]'));await act(async()=>{submit({preventDefault(){}});close();});await app.settle();expect(document.querySelector('.contract-status')?.textContent).toContain("Drafted");await act(async()=>button("Sign Contract").click());await app.input('[aria-label="Contract signature name"]',"New author");await act(async()=>button("Confirm Signature").click());await app.waitFor(()=>expect(document.querySelector('.contract-sign-dialog [role="alert"]')?.textContent).toContain("preserved"));expect(sign).toHaveBeenCalledTimes(2);
  const stale=handler(app.element('.contract-sign-dialog form'),"onSubmit");await act(async()=>{store.setScenario("normal");stale({preventDefault(){}});});expect(sign).toHaveBeenCalledTimes(2);await app.settle();await act(async()=>button("Sign Contract").click());await app.input('[aria-label="Contract signature name"]',"Route author");const routeSubmit=handler(app.element('.contract-sign-dialog form'),"onSubmit");await act(async()=>{void router.navigate('/app/contracts?external=signature#new');routeSubmit({preventDefault(){}});});expect(sign).toHaveBeenCalledTimes(2);
});
// 기능 : 같은 투어 단계의 두 번 Next와 이전 단계 Close는 새 안내를 변경하지 않는다.
it("G42 isolates guide steps and external focus", async () => {
  await createDraft(); const next = handler(button("Next")), close = handler(app.element('[aria-label="Close contract guide"]')); const outside = app.element('[aria-label="Contract scenario"]'); await act(async () => { next(); next(); outside.focus(); }); await app.settle(); expect(app.element('.contract-tour').className).toContain('contract-tour-1'); expect(document.activeElement).toBe(outside); await act(async () => close()); expect(document.querySelector('.contract-tour')).not.toBeNull();
});
// 기능 : 재열린 미리보기는 이전 Close나 이전 화면의 열기로 바뀌지 않는다.
it("G42 rejects old preview close and stale conversion open", async () => {
  await createDraft(); const oldOpen = handler(button("Convert to Fully Editable")); await act(async () => button("Preview").click()); const close = handler(app.element('.contract-preview [aria-label="Close dialog"]')); await act(async () => close()); await act(async () => button("Preview").click()); await act(async () => { close(); oldOpen(); }); expect(document.querySelector('.contract-preview')).not.toBeNull(); expect(document.querySelector('.contract-conversion')).toBeNull();
});
// 기능 : 재열린 전환 확인창에는 이전 Close와 Confirm이 영향을 주지 않는다.
it("G42 rejects previous conversion controls after reopen and route change", async () => {
  await createDraft(); const convert = vi.spyOn(store, "convert"); await act(async () => button("Convert to Fully Editable").click()); const confirm = handler(app.element(".contract-conversion form"), "onSubmit"), close = handler(app.element('.contract-conversion [aria-label="Close dialog"]')); await act(async () => close()); await act(async () => button("Convert to Fully Editable").click()); await act(async () => { close(); confirm({preventDefault(){}}); }); expect(document.querySelector('.contract-conversion')).not.toBeNull(); expect(convert).not.toHaveBeenCalled();
  const current = handler(app.element(".contract-conversion form"), "onSubmit"); await act(async () => { void router.navigate('/app/contracts?external=next#next'); current({preventDefault(){}}); }); expect(convert).not.toHaveBeenCalled();
});

// 기능 : 전환 확정과 후속 실패 조회는 구분하고 이전 Confirm은 중복 전환하지 않는다.
it("G42 retains conversion result across query failure and IME boundaries", async () => {
  await createDraft(); await act(async () => button("Convert to Fully Editable").click()); const original = store.convert; const read = vi.mocked(store.read).getMockImplementation()!; let fail = false;
  vi.spyOn(store, "read").mockImplementation(async (...args) => { const value=await read(...args); if(fail)throw new Error("Conversion query failed"); return value; }); const convert=vi.spyOn(store,"convert").mockImplementation(async (...args)=>{const row=await original(...args);fail=true;return row;});
  const form=app.element('.contract-conversion form'),submit=handler(form,"onSubmit"); await act(async()=>{handler(form,"onCompositionStart")();handler(form,"onCompositionEnd")();submit({preventDefault(){}});}); expect(convert).not.toHaveBeenCalled();
  await act(async()=>{submit({preventDefault(){}});submit({preventDefault(){}});}); await app.waitFor(()=>expect(document.body.textContent).toContain("Conversion query failed")); expect(convert).toHaveBeenCalledTimes(1); expect(document.body.textContent).toContain("Contract has been successfully updated"); expect(button("Preview").disabled).toBe(true); await act(async()=>submit({preventDefault(){}})); expect(convert).toHaveBeenCalledTimes(1); fail=false; await act(async()=>button("Retry loading contracts").click()); await app.waitFor(()=>expect(document.querySelector('[data-contract-type="Fully Editable"]')).not.toBeNull());
});
// 기능 : 전환 취소/완료의 소유 초점과 외부 초점을 구분한다.
it("G42 returns owned conversion focus and preserves outside focus", async () => {
  await createDraft(); const origin=button("Convert to Fully Editable"); await act(async()=>{origin.focus();origin.click();}); await app.click('.contract-conversion [aria-label="Close dialog"]'); expect(document.activeElement).toBe(origin);
  await act(async()=>button("Convert to Fully Editable").click()); const outside=app.element('[aria-label="Contract scenario"]'); await act(async()=>{button("Confirm Change").click();outside.focus();}); await app.waitFor(()=>expect(document.querySelector('[data-contract-type="Fully Editable"]')).not.toBeNull()); expect(document.activeElement).toBe(outside);
});

// 기능 : 미리보기를 여는 즉시 아직 정리되지 않은 투어의 이동을 차단한다.
it("G42 blocks guide controls immediately after opening preview", async()=>{await createDraft();const next=handler(button("Next"));await act(async()=>{button("Preview").click();next();});await app.click('.contract-preview [aria-label="Close dialog"]');await app.settle();expect(app.element('.contract-tour').className).toContain('contract-tour-0');});
