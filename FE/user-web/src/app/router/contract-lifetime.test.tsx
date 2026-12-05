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
