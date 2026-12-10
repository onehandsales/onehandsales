import { act } from "react";
import { expect, it } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "./router";
const app = setupPreviewApp("/app/contracts");
// 기능 : 프로젝트 문서 카드로 연 계약의 프로젝트 링크는 원래 query·hash·이력 상태로 복귀한다.
it("review-20261210: returns from a linked contract to the same project visit", async () => {
  await createDraft(); await app.click('[aria-label="Close contract guide"]');
  const id = app.element('.contract-editor').dataset.contractId!, origin = '/app/projects/studio-a%3Ateam-project-2?tab=Overview&keep=contract#documents', state = { retained: 'contract-origin' };
  await act(async () => router.navigate(origin, { state })); await app.waitFor(() => expect(document.querySelector(`.project-contracts [data-contract-id="${id}"] a`)).not.toBeNull());
  await app.click(`.project-contracts [data-contract-id="${id}"] a`); await app.waitFor(() => expect(document.querySelector('.contract-toolbar')).not.toBeNull());
  await app.click('.contract-toolbar > a:nth-of-type(2)');
  expect(location.pathname + location.search + location.hash).toBe(origin); expect(router.state.location.state).toEqual(state);
});
// 기능 : 계약 화면의 명시적인 버튼으로 사용자 동작을 전달한다.
async function clickText(text: string) { await app.waitFor(() => { const ready=Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find(row=>row.textContent?.trim()===text); expect(ready).toBeDefined(); expect(ready?.disabled).toBe(false); }); const button=Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find(row=>row.textContent?.trim()===text); if(!button) throw new Error(`Missing ${text}`); await act(async()=>button.click()); }
// 기능 : 실제 선택 ID로 계약 기본 정보 단계를 연다.
async function startContract() { await app.settle(); await clickText("Create a Contract"); await app.waitFor(()=>expect(document.querySelector(".contract-create")).not.toBeNull()); await app.choose('[aria-label="Contract Template"]',"contract-template:design"); await app.choose('[aria-label="Contract Client"]',"studio-a:client-doe"); await app.choose('[aria-label="Contract Project"]',"studio-a:team-project-2"); await clickText("Create Contract"); }
// 기능 : 제어 textarea에 실제 input 이벤트로 업무 범위를 입력한다.
async function scopeInput(value: string) { await act(async()=>{const node=app.element<HTMLTextAreaElement>('[aria-label="Contract scope of work"]'); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,"value")!.set!.call(node,value);node.dispatchEvent(new Event("input",{bubbles:true}));}); }
// 기능 : 단계 복귀·조건부 입력·IME·취소를 저장 전 초안으로 검증한다.
it("G40 preserves step drafts, hides sole proprietor title and blocks composing submissions",async()=>{await startContract(); expect(app.element<HTMLInputElement>('[aria-label="Contract representative title"]').value).toBe("");await app.choose('[aria-label="Contract state"]',"CA");await app.input('[aria-label="Contract representative title"]',"Lead");await app.choose('[aria-label="Contract business type"]',"sole proprietorship");expect(document.querySelector('[aria-label="Contract representative title"]')).toBeNull();await clickText("Continue");await scopeInput("The Designer will develop a brand guideline.");await act(async()=>{const node=app.element('textarea');node.dispatchEvent(new CompositionEvent("compositionstart",{bubbles:true}));node.closest("form")!.dispatchEvent(new Event("submit",{bubbles:true,cancelable:true}));});expect(app.element(".contract-step h1").textContent).toBe("SCOPE OF WORK");await act(async()=>app.element('textarea').dispatchEvent(new CompositionEvent("compositionend",{bubbles:true})));await clickText("‹ GO BACK");await app.choose('[aria-label="Contract business type"]',"corporation");expect(app.element<HTMLInputElement>('[aria-label="Contract representative title"]').value).toBe("Lead");await clickText("Continue");expect(app.element<HTMLTextAreaElement>('textarea').value).toContain("brand guideline");await clickText("Continue");expect(app.element(".contract-step h1").textContent).toBe("PAYMENT");expect(app.element(".contract-wizard").dataset.projectId).toBe("studio-a:team-project-2");await app.click('[aria-label="Exit contract setup"]');await startContract();expect(app.element<HTMLSelectElement>('[aria-label="Contract state"]').value).toBe("");});
// 기능 : 잘못된 URL 복구와 뒤로가기가 생성 초안을 되살리지 않는지 확인한다.
it("G40 recovers invalid URL and keeps cancellation separate from creation",async()=>{await app.navigate('/app/contracts?project=invalid&external=keep#section');await app.settle();await clickText("Reset contract view");expect(router.state.location.search).toBe("?external=keep");expect(router.state.location.hash).toBe("#section");await clickText("Create a Contract");await clickText("Cancel");expect(document.querySelector('dialog')).toBeNull();await act(async()=>router.navigate(-1));await app.settle();expect(app.element<HTMLSelectElement>('[aria-label="Contract Template"]').value).toBe("");});
// 기능 : 원본 지급 입력·청구 설정까지 이동하되 저장 전 상태를 유지한다.
async function enterPayment() { await startContract();await app.choose('[aria-label="Contract state"]',"CA");await app.choose('[aria-label="Contract business type"]',"sole proprietorship");await clickText("Continue");await scopeInput("The Designer will develop a brand guideline.");await clickText("Continue"); }
// 기능 : 0 입력 중 오류·재검증·실패 재시도·같은 계약 ID의 상세/목록/프로젝트 연결을 검증한다.
it("G41 separates empty deposit, zero, invoice settings and a single retried draft",async()=>{await app.choose('[aria-label="Contract scenario"]',"write-error");await enterPayment();await clickText("Create Contract");expect(app.element('[role="alert"]').textContent).toContain("deposit");await app.input('[aria-label="Contract deposit"]',"0");expect(app.element('.contract-deposit-error').textContent).toContain("deposit");await clickText("Create Contract");expect(app.element('.contract-step h1').textContent).toBe("INVOICING SETTINGS");await app.click('[aria-label="Schedule contract invoices"]');await clickText("Continue");await app.waitFor(()=>expect(app.element('[role="alert"]').textContent).toContain("preserved"));expect(app.element<HTMLInputElement>('[aria-label="Schedule contract invoices"]').checked).toBe(false);await act(async()=>{const submit=app.element<HTMLButtonElement>('.contract-step button[type="submit"]');submit.click();submit.click();});await app.waitFor(()=>expect(document.querySelector('.contract-editor')).not.toBeNull());const id=app.element('.contract-editor').dataset.contractId!;const path=router.state.location.pathname;expect(app.element('.contract-status').textContent).toContain("Drafted");await clickText("Preview");expect(app.element('dialog .contract-document').dataset.contractId).toBe(id);await app.click('[aria-label="Close dialog"]');await app.navigate('/app/projects/studio-a%3Ateam-project-2');await app.waitFor(()=>expect(app.element('.project-contracts [data-contract-id]').dataset.contractId).toBe(id));await app.navigate('/app/contracts');await app.settle();expect(app.element('.contract-list tbody').children).toHaveLength(1);expect(app.element('.contract-list tbody').textContent).toContain("Drafted");await app.navigate(path);await app.settle();expect(app.element('.contract-editor').dataset.contractId).toBe(id);expect(app.element('.contract-overview').textContent).toContain('Invoice schedulingOff');},15000);
// 기능 : 최종 저장 전 취소와 지연 저장 중 이탈은 실제 계약 목록을 늘리지 않는다.
it("G41 discards unsaved settings and aborts late creation on navigation",async()=>{await app.choose('[aria-label="Contract scenario"]',"slow");await app.settle(2000);await enterPayment();await app.input('[aria-label="Contract deposit"]',"0");await clickText("Create Contract");await clickText("Continue");await app.navigate('/app/contracts');await app.settle(2000);expect(document.querySelector('.contract-list tbody')).toBeNull();},15000);
// 기능 : 저장된 계약으로 투어·전환 소비 화면에 진입한다.
async function createDraft() {await enterPayment();await app.input('[aria-label="Contract deposit"]',"0");await clickText("Create Contract");await clickText("Continue");await app.waitFor(()=>expect(document.querySelector('.contract-editor')).not.toBeNull());}
// 기능 : 투어 왕복/재진입과 완료 후 상태, 전환 취소/실패/중복 저장을 확인한다.
it("G42 resumes unfinished tours, finishes without sending and converts only on confirmation",async()=>{await createDraft();const path=router.state.location.pathname;const id=app.element('.contract-editor').dataset.contractId;await clickText("Next");expect(app.element('.contract-tour').textContent).toContain("highlighted");await clickText("Back");await clickText("Next");await app.navigate('/app/contracts');await app.navigate(path);await app.settle();expect(app.element('.contract-tour').textContent).toContain("highlighted");await clickText("Next");await clickText("Finish");expect(document.querySelector('.contract-tour')).toBeNull();expect(app.element('.contract-status').textContent).toContain("Drafted");await clickText("Convert to Fully Editable");expect(app.element('.contract-conversion').textContent).toContain("cannot be undone");await app.click('[aria-label="Close dialog"]');expect(app.element('.contract-overview').textContent).toContain("Standardized");await app.choose('[aria-label="Contract scenario"]',"write-error");await app.settle();await clickText("Convert to Fully Editable");await clickText("Confirm Change");await app.waitFor(()=>expect(app.element('.contract-conversion [role="alert"]').textContent).toContain("unchanged"));await act(async()=>{const button=app.element<HTMLButtonElement>('.contract-conversion .contract-primary');button.click();button.click();});await app.waitFor(()=>expect(app.element('[data-contract-type]').getAttribute("data-contract-type")).toBe("Fully Editable"));expect(document.querySelector('.contract-structured-tools')).toBeNull();expect(document.querySelector('.contract-document mark')).toBeNull();expect(app.element('.contract-status').textContent).toContain("Drafted");expect(app.element('.contract-editor').dataset.contractId).toBe(id);await app.navigate('/app/contracts');await app.navigate(path);await app.settle();expect(document.querySelector('.contract-tour')).toBeNull();expect(app.element('.contract-overview').textContent).toContain("Fully Editable");},15000);
// 기능 : 투어 닫기는 미완료로 기억되고 재진입 시 문서에 영향을 주지 않는다.
it("G42 dismisses the guide without finishing the contract",async()=>{await createDraft();const path=router.state.location.pathname;await app.click('[aria-label="Close contract guide"]');await app.navigate('/app/contracts');await app.navigate(path);await app.settle();expect(document.querySelector('.contract-tour')).toBeNull();expect(app.element('.contract-status').textContent).toContain("Drafted");expect(app.element('.contract-overview').textContent).toContain("Standardized");});
// 기능 : 이름 placeholder/초안·공백·IME·취소·실패/재시도와 Finalized 재진입을 실제 UI 연결로 검증한다.
it("G43 previews and cancels names before one IME-safe mock signature",async()=>{await createDraft();await app.click('[aria-label="Close contract guide"]');await clickText("Convert to Fully Editable");await clickText("Confirm Change");await app.waitFor(()=>expect(app.element('[data-contract-type]').getAttribute('data-contract-type')).toBe('Fully Editable'));const path=router.state.location.pathname;const id=app.element('.contract-editor').dataset.contractId;await clickText("Sign Contract");expect(app.element<HTMLInputElement>('[aria-label="Contract signature name"]').value).toBe("");expect(app.element('[data-signature-preview]').textContent).toBe("");await app.input('[aria-label="Contract signature name"]',"  ");expect(app.element<HTMLButtonElement>('.contract-sign-dialog button[type="submit"]').disabled).toBe(true);await app.input('[aria-label="Contract signature name"]',"Preview name");expect(app.element('[data-signature-preview]').textContent).toBe("Preview name");await app.click('[aria-label="Close dialog"]');expect(app.element('.contract-status').textContent).toContain("Drafted");await app.choose('[aria-label="Contract scenario"]',"write-error");await app.settle();await clickText("Sign Contract");expect(app.element<HTMLInputElement>('[aria-label="Contract signature name"]').value).toBe("");await app.input('[aria-label="Contract signature name"]',"가상 작성자");await act(async()=>{const node=app.element('input[aria-label="Contract signature name"]');node.dispatchEvent(new CompositionEvent("compositionstart",{bubbles:true}));const key=new KeyboardEvent("keydown",{key:"Enter",bubbles:true,cancelable:true});node.dispatchEvent(key);expect(key.defaultPrevented).toBe(true);node.closest('form')!.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));});await app.settle();expect(app.element('.contract-status').textContent).toContain("Drafted");await act(async()=>app.element('[aria-label="Contract signature name"]').dispatchEvent(new CompositionEvent("compositionend",{bubbles:true})));await clickText("Confirm Signature");await app.waitFor(()=>expect(app.element('.contract-sign-dialog [role="alert"]').textContent).toContain("preserved"));expect(app.element<HTMLInputElement>('[aria-label="Contract signature name"]').value).toBe("가상 작성자");await act(async()=>{const submit=app.element<HTMLButtonElement>('.contract-sign-dialog button[type="submit"]');submit.click();submit.click();});await app.waitFor(()=>expect(app.element('.contract-status').textContent).toContain("Finalized"));expect(app.element('[data-author-signature]').textContent).toBe("가상 작성자");expect(app.element('[data-customer-signature]').textContent).toBe("");expect(document.querySelector('.contract-settings')).toBeNull();expect(app.element<HTMLButtonElement>('.contract-toolbar .contract-primary').disabled).toBe(true);expect(app.element('.contract-toolbar .contract-primary').textContent).toBe("Send Contract");await app.navigate('/app/contracts');await app.settle();expect(app.element('.contract-list tbody').textContent).toContain("Finalized");await app.navigate('/app/projects/studio-a%3Ateam-project-2');await app.waitFor(()=>expect(app.element('.project-contracts').textContent).toContain("Finalized"));await app.navigate(path);await app.settle();expect(app.element('.contract-editor').dataset.contractId).toBe(id);expect(app.element('[data-author-signature]').textContent).toBe("가상 작성자");},15000);
// 기능 : 전체 연결 재검토에서 목록 query/hash와 닫힌 필터 패널이 상세 왕복/이력 이동에도 보존되는지 확인한다.
it("G40–G43 review preserves contract lookup context and discards stale filter panels",async()=>{await createDraft();await app.click('[aria-label="Close contract guide"]');await app.navigate('/app/contracts?q=Design&project=studio-a%3Ateam-project-2&external=keep#rows');await app.settle();const before=router.state.location;await clickText('Filters');await app.click('.contract-list tbody a');await app.settle();expect(router.state.location.search).toBe(before.search);expect(router.state.location.hash).toBe('#rows');await app.click('.contract-toolbar > a:first-of-type');await app.settle();expect(router.state.location.search).toBe(before.search);expect(router.state.location.hash).toBe('#rows');expect(document.querySelector('[aria-label="Contract project filter"]')).toBeNull();await app.input('[aria-label="Search contracts"]','No match');expect(app.element('.contract-list [role="status"]').textContent).toContain('No contracts match');await app.choose('[aria-label="Contract scenario"]','read-error');await app.waitFor(()=>expect(app.element('[role="alert"]').textContent).toContain('try again'));await clickText('Retry loading contracts');await app.waitFor(()=>expect(document.querySelector('.contract-list')).not.toBeNull());await app.choose('[aria-label="Contract scenario"]','denied');expect(app.element('[role="alert"]').textContent).toContain('unavailable');},15000);

// 기능 : 빈 조회로 바꿀 때 이전 상세를 폐기하고 복귀 시 같은 계약·전환·서명 결과를 유지한다.
it.each(["Standardized", "Fully Editable", "Finalized"])("G40–G43 recovers %s contracts after an empty scenario without a route failure", async function verifyEmptyRecovery(stage) {
  await createDraft();
  await app.click('[aria-label="Close contract guide"]');
  if (stage !== "Standardized") {
    await clickText("Convert to Fully Editable");
    await clickText("Confirm Change");
    await app.waitFor(() => expect(app.element('[data-contract-type]').getAttribute('data-contract-type')).toBe("Fully Editable"));
  }
  if (stage === "Finalized") {
    await clickText("Sign Contract");
    await app.input('[aria-label="Contract signature name"]', "Local author");
    await clickText("Confirm Signature");
    await app.waitFor(() => expect(app.element('.contract-status').textContent).toContain("Finalized"));
  }
  const id = app.element('.contract-editor').dataset.contractId;
  const signature = app.element('[data-author-signature]').textContent;
  await app.choose('[aria-label="Contract scenario"]', "empty");
  expect(document.querySelector('.contract-editor')).toBeNull();
  expect(document.querySelector('.contract-workspace')).not.toBeNull();
  await app.waitFor(() => expect(app.element('.contract-workspace [role="alert"]').textContent).toContain("Contract unavailable."));
  await app.choose('[aria-label="Contract scenario"]', "normal");
  await app.waitFor(() => expect(app.element('.contract-editor').dataset.contractId).toBe(id));
  expect(app.element('[data-contract-type]').getAttribute('data-contract-type')).toBe(stage === "Standardized" ? stage : "Fully Editable");
  expect(app.element('.contract-status').textContent).toContain(stage === "Finalized" ? stage : "Drafted");
  expect(app.element('[data-author-signature]').textContent).toBe(signature);
  expect(app.element('[data-customer-signature]').textContent).toBe("");
  expect(document.querySelector('.contract-tour')).toBeNull();
}, 15000);

// 기능 : 필터 목록에서 추가 생성·실패 재시도 후 query/hash/state와 독립 계약 ID를 보존한다.
it("G41 preserves list context through retried creation and history navigation", async function verifyCreationReturn() {
  await createDraft();
  const firstId = app.element('.contract-editor').dataset.contractId;
  const search = "?q=Design&project=studio-a%3Ateam-project-2&external=keep";
  const returnState = { returnTo: "contract-filter-results" };
  // 기능 : 검색 조건과 호출자의 복귀 상태를 포함한 목록으로 이동한다.
  await act(async function openFilteredList() { await router.navigate(`/app/contracts${search}#rows`, { state: returnState }); });
  await app.waitFor(() => expect(document.querySelector('.contract-list')).not.toBeNull());
  await app.choose('[aria-label="Contract scenario"]', "write-error");
  await app.waitFor(() => expect(document.querySelector('.contract-list')).not.toBeNull());
  await clickText("New Contract");
  await app.waitFor(()=>expect(document.querySelector(".contract-create")).not.toBeNull());
  await app.choose('[aria-label="Contract Template"]', "contract-template:design");
  await clickText("Create Contract");
  await app.choose('[aria-label="Contract state"]', "CA");
  await app.choose('[aria-label="Contract business type"]', "sole proprietorship");
  await clickText("Continue");
  await scopeInput("Another independent contract");
  await clickText("Continue");
  await app.input('[aria-label="Contract deposit"]', "0");
  await clickText("Create Contract");
  const draftLocation = router.state.location;
  await clickText("Continue");
  await app.waitFor(() => expect(app.element('[role="alert"]').textContent).toContain("preserved"));
  expect(router.state.location).toEqual(draftLocation);
  await clickText("Continue");
  await app.waitFor(() => expect(document.querySelector('.contract-editor')).not.toBeNull());
  const secondId = app.element('.contract-editor').dataset.contractId;
  expect(secondId).not.toBe(firstId);
  expect(router.state.location.search).toBe(search);
  expect(router.state.location.hash).toBe("#rows");
  expect(router.state.location.state).toEqual(returnState);
  await app.click('.contract-toolbar > a:first-of-type');
  await app.waitFor(() => expect(app.element('.contract-list tbody').children).toHaveLength(2));
  expect(router.state.location.search).toBe(search);
  expect(router.state.location.hash).toBe("#rows");
  expect(router.state.location.state).toEqual(returnState);
  expect(document.querySelector('dialog')).toBeNull();
  expect(app.element<HTMLInputElement>('[aria-label="Search contracts"]').value).toBe("Design");
  // 기능 : 직전 계약 상세로 돌아가 동일 ID가 유지되는지 확인할 문맥을 만든다.
  await act(async function returnToDetail() { await router.navigate(-1); });
  await app.waitFor(() => expect(app.element('.contract-editor').dataset.contractId).toBe(secondId));
  // 기능 : 다시 앞으로 이동해 목록 문맥과 닫힌 생성 창을 확인한다.
  await act(async function forwardToList() { await router.navigate(1); });
  await app.waitFor(() => expect(app.element('.contract-list tbody').children).toHaveLength(2));
  expect(router.state.location.search).toBe(search);
  expect(document.querySelector('dialog')).toBeNull();
}, 15000);
