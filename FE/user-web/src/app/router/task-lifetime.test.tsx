import { act } from "react";
import type { KeyboardEvent as ReactKeyEvent } from "react";
import { describe, expect, it } from "vitest";
import { router } from "./router";
import { setupPreviewApp } from "@/test/preview-app";

const { element, navigate, click, input, choose, settle, waitFor } = setupPreviewApp("/app/tasks", true);
const task = "studio-a:task-initial-chat-1";
const title = '[aria-label="Task title"]';
// 기능 : React 정리 이전에 보관된 이벤트를 직접 실행하여 이전 방문의 경합을 재현한다.
function props<T>(node: HTMLElement): T { const key = Object.keys(node).find(key => key.startsWith("__reactProps$"))!; return (node as unknown as Record<string, T>)[key]!; }
// 기능 : 작업 방문·닫기·조합의 경계를 기존 저장 원본과 실제 라우터로 검증한다.
describe("G25 task lifetime", () => {
  // 기능 : 검증 오류가 도착하기 전 다른 제어로 옮긴 초점을 빼앗지 않는다.
  it("preserves focus selected after a task validation submit", async () => {
    await navigate(`/app/tasks?task=${task}`); await settle(); await input(title, '');
    const close = element('.task-dialog .dialog__close');
    await act(async () => { element(title).dispatchEvent(new KeyboardEvent('keydown', {key:'Enter', bubbles:true})); close.focus(); });
    await settle(); expect(document.activeElement).toBe(close);
  });
  // 기능 : 실패 뒤 새 편집을 시작하면 이전 Retry·Reload·Discard가 최신 초안을 저장하거나 지우지 않는다.
  it("rejects old failure actions after editing a task", async () => {
    await choose('[aria-label="Task scenario"]', 'write-error'); await navigate(`/app/tasks?task=${task}`); await settle();
    await input(title, 'Failed title'); await act(async () => element(title).dispatchEvent(new KeyboardEvent('keydown', {key:'Enter', bubbles:true})));
    await settle();
    const buttons = [...document.querySelectorAll<HTMLElement>('.task-save-error button')].map(node => props<{onClick:()=>void}>(node).onClick);
    expect(buttons).toHaveLength(3); await input(title, 'Latest unsaved title'); await act(async () => buttons.forEach(action => action())); await settle();
    expect(element<HTMLInputElement>(title).value).toBe('Latest unsaved title');
    await click('.task-dialog .dialog__close'); await navigate(`/app/tasks?task=${task}`); await settle();
    expect(element<HTMLInputElement>(title).value).toBe('Initial Chat');
  });
  // 기능 : 새 조합과 연속 검색은 마지막 입력을 유지하며 다른 방문의 입력은 거부한다.
  it("keeps the final search and foreign URL context while rejecting an old visit", async () => {
    await act(async () => router.navigate('/app/tasks?source=client#board', { state: { retained: true } })); await settle();
    const node = element<HTMLInputElement>('[aria-label="Search tasks"]');
    const old = props<{ onChange: (event: { currentTarget: { value: string } }) => void }>(node).onChange;
    await act(async () => { old({ currentTarget: { value: 'Ini' } }); old({ currentTarget: { value: 'Initial' } }); });
    expect(new URLSearchParams(router.state.location.search).get('taskQ')).toBe('Initial');
    expect(router.state.location.hash).toBe('#board'); expect(router.state.location.state).toEqual({ retained: true });
    await act(async () => { void router.navigate('/app/tasks?other=1'); old({ currentTarget: { value: 'Stale' } }); });
    expect(router.state.location.search).toBe('?other=1');
  });
  // 기능 : 시나리오 변경 직후 이전 입력 확정은 새 실행 범위에 저장하지 않는다.
  it("rejects a submit immediately after task scenario changes", async () => {
    await navigate(`/app/tasks?task=${task}`); await settle(); await input(title, "Old scenario");
    const old = props<{ onKeyDown: (event: ReactKeyEvent) => void }>(element(title)).onKeyDown;
    const scenario = props<{ onChange: (event: { currentTarget: { value: string } }) => void }>(element('[aria-label="Task scenario"]')).onChange;
    await act(async () => { scenario({ currentTarget: { value: 'normal' } }); old({ key: 'Enter', preventDefault() {}, nativeEvent: {}, keyCode: 13 } as ReactKeyEvent); });
    await settle(); expect(element<HTMLInputElement>(title).value).toBe('Old scenario'); await navigate(`/app/tasks?task=${task}&newVisit=1`); await settle(); expect(element<HTMLInputElement>(title).value).toBe('Initial Chat');
  });
  // 기능 : 조합 종료와 확정 Enter가 연속되어도 첫 키는 작업 저장을 실행하지 않는다.
  it("suppresses the Enter immediately following composition end", async () => {
    await navigate(`/app/tasks?task=${task}`); await settle(); await input(title, "Composed title");
    await act(async () => {
      const node = element(title); node.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
      node.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
      node.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    });
    await settle(); await click(".task-dialog .dialog__close"); await navigate(`/app/tasks?task=${task}`); await settle();
    expect(element<HTMLInputElement>(title).value).toBe("Initial Chat");
  });
  // 기능 : 라우터가 이동한 직후 이전 제목 확정은 저장소나 새 URL에 영향을 주지 않는다.
  it("rejects old title submission immediately after actual navigation", async () => {
    await navigate(`/app/tasks?task=${task}`); await settle(); await input(title, "Stale title");
    const old = props<{ onKeyDown: (event: ReactKeyEvent) => void }>(element(title)).onKeyDown;
    await act(async () => { void router.navigate("/app/tasks?next=1"); old({ key: "Enter", preventDefault() {}, nativeEvent: {}, keyCode: 13 } as ReactKeyEvent); });
    await settle(); await navigate(`/app/tasks?task=${task}`); await settle();
    expect(element<HTMLInputElement>(title).value).toBe("Initial Chat");
  });
  // 기능 : 닫힌 필터의 적용 이벤트는 다시 열린 필터의 선택을 확정하지 않는다.
  it("ignores an old Apply after filter cancel and reopen", async () => {
    await click(".task-toolbar-button"); await choose('[aria-label="Filter task status"]', "Done");
    const old = props<{ onClick: () => void }>(element(".task-filter-fields button")).onClick;
    await click(".dialog__close"); await click(".task-toolbar-button");
    await act(async () => old());
    expect.soft(router.state.location.search).not.toContain("taskStage");
    expect(document.querySelector('.task-filter-fields')).not.toBeNull();
  });
  // 기능 : 닫기 직후 남은 저장 이벤트가 새 작업을 만들거나 패널을 다시 열지 않는다.
  it("rejects a saved handler after close before React cleanup", async () => {
    await click('.task-new-group .task-primary'); await settle();
    await choose('[aria-label="Task project"]', 'studio-a:team-project-2'); await input(title, "Closed task");
    const old = props<{ onKeyDown: (event: ReactKeyEvent) => void }>(element(title)).onKeyDown;
    await act(async () => { element('.task-dialog .dialog__close').click(); old({ key: "Enter", preventDefault() {}, nativeEvent: {}, keyCode: 13 } as ReactKeyEvent); });
    await waitFor(() => expect(document.querySelector('.task-dialog')).toBeNull()); await settle();
    expect(document.body.textContent).not.toContain("Closed task");
  });
});
