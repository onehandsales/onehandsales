import { act } from "react";
import { expect, it } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "./router";

const app = setupPreviewApp('/app', true);
// 기능 : 정리 전과 닫힌 제어의 이전 React 이벤트를 직접 재현한다.
function clickHandler(node: HTMLElement): () => void { return (node as unknown as Record<string, { onClick: () => void }>)[Object.keys(node).find(key => key.startsWith('__reactProps$'))!]!.onClick; }
// 기능 : 같은 렌더 안의 연속 토글도 두 독립 의도로 처리하는지 확인한다.
it('toggles the timer twice before rendering without leaving the popover open', async () => {
  const toggle = clickHandler(app.element('.app-track'));
  await act(async () => { toggle(); toggle(); });
  expect(document.querySelector('.time-popover')).toBeNull();
});
// 기능 : 팝오버를 닫는 순간 이전 시작 이벤트를 거부하고 새 방문은 정상 실행한다.
it('rejects an old start immediately after closing and after reopening', async () => {
  await app.click('.app-track'); const start = clickHandler(app.element('[aria-label="Start timer"]'));
  await act(async () => { app.element('.app-track').click(); start(); });
  await app.click('.app-track'); await act(async () => start());
  expect(document.querySelector('[aria-label="Start timer"]')).not.toBeNull();
  await app.click('[aria-label="Start timer"]'); expect(document.querySelector('[aria-label="Pause timer"]')).not.toBeNull();
});
// 기능 : 이동 직후의 이전 제어를 차단하면서 이미 시작한 실행은 새 화면에서 유지한다.
it('rejects an old pause before route cleanup and keeps the running timer', async () => {
  await app.click('.app-track'); await app.click('[aria-label="Start timer"]');
  const pause = clickHandler(app.element('[aria-label="Pause timer"]'));
  await act(async () => { const move = router.navigate('/app?visit=new'); pause(); await move; });
  await app.click('.app-track'); expect(document.querySelector('[aria-label="Pause timer"]')).not.toBeNull();
});
// 기능 : 폐기한 실행의 버튼은 이후 실행을 폐기하지 못한다.
it('rejects discarded timer controls after starting a new timer', async () => {
  await app.click('.app-track'); await app.click('[aria-label="Start timer"]');
  const discard = clickHandler(app.element('[aria-label="Discard timer"]'));
  await app.click('[aria-label="Discard timer"]'); await app.click('[aria-label="Start timer"]');
  await act(async () => discard()); expect(document.querySelector('[aria-label="Pause timer"]')).not.toBeNull();
});
// 기능 : 완료 요청 도중 닫기는 초안과 일회 실패를 보존하고 재열기 후 한 행만 저장한다.
it('cancels Done on close before pending renders and preserves fail-once', async () => {
  await app.navigate('/app/tasks?task=studio-a%3Atask-initial-chat-2'); await app.settle();
  await app.click('[aria-label="Recorded task time"]'); await app.click('[aria-label="Start task timer"]');
  await app.navigate('/app'); await app.choose('.app-local-tools>.preview-tools:last-child select', 'write-error');
  await app.click('.app-track'); await app.settle(1100); await app.click('[aria-label="Pause timer"]');
  await act(async () => { app.element('.time-done').click(); app.element('.app-track').click(); });
  await app.settle(250); await app.click('.app-track'); await app.click('.time-done');
  await app.waitFor(() => expect(app.element('.time-error').textContent).toContain('preserved'));
  await app.click('.time-done'); await app.waitFor(() => expect(document.querySelector('[aria-label="Start timer"]')).not.toBeNull());
  await app.navigate('/app/time-tracking'); await app.settle(); expect(document.querySelectorAll('[data-time-entry-id*="time-timer"]')).toHaveLength(1);
});
// 기능 : 조합 종료 직후 Enter·이전 옵션 선택을 차단하고 같은 프로젝트의 초안은 유지한다.
it('isolates picker openings and composition confirmation', async () => {
  await app.click('.app-track'); await app.click('[aria-label="Start timer"]'); await app.settle();
  const selector = '.time-picker:first-of-type input'; await app.click(selector);
  const old = clickHandler(app.element('.time-picker:first-of-type [role=option]'));
  await act(async () => app.element(selector).dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})));
  await app.click(selector); await act(async () => old()); expect(app.element(selector).getAttribute('aria-expanded')).toBe('true');
  await act(async () => { const input=app.element(selector); input.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true})); input.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true})); input.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true})); });
  expect(app.element(selector).getAttribute('aria-expanded')).toBe('true');
  await act(async () => app.element(selector).dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true})));
  expect(app.element(selector).getAttribute('aria-expanded')).toBe('false');
});
// 기능 : 시나리오 변경 직후 이전 시작을 거부하고 현재 방문은 재실행할 수 있다.
it('rejects old controls immediately on a scenario change', async () => {
  await app.click('.app-track'); const start=clickHandler(app.element('[aria-label="Start timer"]'));
  await act(async () => { const field=app.element<HTMLSelectElement>('.app-local-tools>.preview-tools:last-child select'); field.value='slow'; field.dispatchEvent(new Event('change',{bubbles:true})); start(); });
  await app.click('.app-track'); expect(document.querySelector('[aria-label="Start timer"]')).not.toBeNull();
  await app.click('[aria-label="Start timer"]'); expect(document.querySelector('[aria-label="Pause timer"]')).not.toBeNull();
});
// 기능 : 작업 시간 영역을 닫는 순간 제거될 시작 제어가 실행을 만들지 못한다.
it('rejects a task timer start immediately after collapsing its time area', async () => {
  await app.navigate('/app/tasks?task=studio-a%3Atask-initial-chat-2'); await app.settle();
  await app.click('[aria-label="Recorded task time"]'); const start=clickHandler(app.element('[aria-label="Start task timer"]'));
  await act(async () => { app.element('[aria-label="Recorded task time"]').click(); start(); });
  expect(app.element('.app-track').textContent).toBe('Track Time');
  await app.click('[aria-label="Recorded task time"]'); await app.click('[aria-label="Start task timer"]');
  expect(app.element('.app-track').textContent).not.toBe('Track Time');
});
// 기능 : 같은 구간의 요율·메모 편집을 모두 보존하고 다음 렌더 뒤 옛 입력은 거부한다.
it('preserves immediate timer field edits without accepting superseded inputs', async () => {
  await app.click('.app-track'); await app.click('[aria-label="Start timer"]'); await app.settle();
  // 기능 : 편집 제어의 변경 함수를 보관한다.
  function change(node: HTMLElement): (event:{target:{value:string}})=>void { return (node as unknown as Record<string,{onChange:(event:{target:{value:string}})=>void}>)[Object.keys(node).find(key=>key.startsWith('__reactProps$'))!]!.onChange; }
  const rate=change(app.element('[aria-label="Rate"]')); const note=change(app.element('[aria-label="Time notes"]'));
  await act(async () => { rate({target:{value:'50'}}); note({target:{value:'Newest note'}}); });
  expect(app.element<HTMLInputElement>('[aria-label="Rate"]').value).toBe('50'); expect(app.element<HTMLTextAreaElement>('[aria-label="Time notes"]').value).toBe('Newest note');
  await act(async()=>rate({target:{value:'1'}})); expect(app.element<HTMLInputElement>('[aria-label="Rate"]').value).toBe('50');
});
// 기능 : 작업 완료로 제거되는 버튼의 초점을 후속 시간 제어로 복구한다.
it.each(['task-untitled','task-initial-chat-2'])('preserves focus after Done for %s',async task=>{
  await app.navigate(`/app/tasks?task=studio-a%3A${task}`); await app.settle();
  if(task!=='task-untitled') await app.click('[aria-label="Recorded task time"]');
  await app.click('[aria-label="Start task timer"]'); await app.settle(1050); await app.click('[aria-label="Pause task timer"]');
  const done=app.element('.task-timer>button:nth-of-type(2)'); await act(async()=>done.focus()); await app.click('.task-timer>button:nth-of-type(2)'); await app.settle();
  await app.waitFor(() => expect(document.activeElement === app.element(task==='task-untitled'?'[aria-label="Recorded task time"]':'[aria-label="Start task timer"]')).toBe(true));
});
// 기능 : 작업 완료 대기 중 다른 입력으로 옮긴 초점을 다시 타이머로 가져오지 않는다.
it('keeps focus moved to the title while the task timer completes', async()=>{
  await app.navigate('/app/tasks?task=studio-a%3Atask-untitled');await app.settle();
  await app.click('[aria-label="Start task timer"]');await app.settle(1050);await app.click('[aria-label="Pause task timer"]');
  await act(async()=>app.element('.task-timer>button:nth-of-type(2)').focus());await app.click('.task-timer>button:nth-of-type(2)');
  const title=app.element('[aria-label="Task title"]');await act(async()=>title.focus());await app.settle();expect(document.activeElement===title).toBe(true);
});
