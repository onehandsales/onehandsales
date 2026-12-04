import { act } from "react";
import { describe, expect, it } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
const task = 'studio-a:task-initial-chat-1';
const { element, click, input, settle, navigate, choose, waitFor } = setupPreviewApp(`/app/tasks?task=${task}`, true);
// 기능 : 닫기 전에 보관한 실제 제어 이벤트를 다음 열림에 다시 전달한다.
function handler(node: HTMLElement) { return (node as unknown as Record<string, { onClick: () => void; onSubmit: (event: { preventDefault: () => void }) => void }>)[Object.keys(node).find(key => key.startsWith('__reactProps$'))!]!; }
// 기능 : 하위 생성과 공유 담당자 메뉴의 이전 이벤트 및 조합 확정 경계를 검사한다.
describe('G26 lifetime', () => {
  // 기능 : 새 하위 입력도 즉시 잠기며 진행 취소 후 재열기에서는 정상 저장할 수 있다.
  it('locks new subtask input and releases it after cancel', async () => {
    await choose('[aria-label="Task scenario"]','slow'); await settle(1700);
    await click('.task-subtasks > .task-add'); await input('[aria-label="New subtask title"]','Submitted child');
    const node = element<HTMLInputElement>('[aria-label="New subtask title"]');
    const previous = (node as unknown as Record<string, { onChange: (event: { currentTarget: { value: string } }) => void }>)[Object.keys(node).find(key => key.startsWith('__reactProps$'))!]!.onChange;
    await act(async()=> { element('.subtask-input-row').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})); previous({currentTarget:{value:'Unaccepted edit'}}); });
    expect(node.value).toBe('Submitted child'); await click('.subtask-cancel');
    await choose('[aria-label="Task scenario"]','normal'); await settle();
    await click('.task-subtasks > .task-add'); await input('[aria-label="New subtask title"]','After cancel'); await click('.subtask-input-row button'); await settle();
    expect(document.querySelectorAll('.subtask-item')).toHaveLength(1); expect(element<HTMLInputElement>('.subtask-title').value).toBe('After cancel');
  });
  // 기능 : 하위 제목 저장 직후 아직 활성 상태인 이전 입력 이벤트도 제출 snapshot을 바꾸지 않는다.
  it('locks the submitted subtask title before the pending render', async () => {
    await settle(); await click('.task-subtasks > .task-add'); await input('[aria-label="New subtask title"]','Saved child'); await click('.subtask-input-row button'); await settle();
    await input('.subtask-title','Submitted child');
    const node = element<HTMLInputElement>('.subtask-title');
    const previous = (node as unknown as Record<string, { onChange: (event: { currentTarget: { value: string } }) => void }>)[Object.keys(node).find(key => key.startsWith('__reactProps$'))!]!.onChange;
    await act(async()=> { node.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true})); previous({currentTarget:{value:'Unaccepted edit'}}); });
    expect(node.value).toBe('Submitted child'); await settle();
    expect(element<HTMLInputElement>('.subtask-title').value).toBe('Submitted child');
  });
  // 기능 : 취소 직후 이전 저장은 하위 항목이나 새 입력행을 변경하지 않는다.
  it('rejects old create after cancel and reopen', async () => {
    await settle(); await click('.task-subtasks > .task-add'); await input('[aria-label="New subtask title"]','Old child');
    const old = handler(element('.subtask-input-row')).onSubmit;
    await act(async () => { element('.subtask-cancel').click(); old({ preventDefault() {} }); });
    await click('.task-subtasks > .task-add'); await input('[aria-label="New subtask title"]','New draft'); await settle();
    expect(document.querySelectorAll('.subtask-item')).toHaveLength(0);
    expect(element<HTMLInputElement>('[aria-label="New subtask title"]').value).toBe('New draft');
  });
  // 기능 : 조합 종료와 같은 구간의 제출은 저장하지 않으며 다음 명시 Save는 정상 실행한다.
  it('blocks composition-finalizing submission', async () => {
    await settle(); await click('.task-subtasks > .task-add'); await input('[aria-label="New subtask title"]','Composed child');
    await act(async () => { const node=element('[aria-label="New subtask title"]'); node.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true})); node.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true})); element('.subtask-input-row').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})); });
    await settle(); expect(document.querySelectorAll('.subtask-item')).toHaveLength(0);
    await click('.subtask-input-row button'); await settle(); expect(document.querySelectorAll('.subtask-item')).toHaveLength(1);
  });
  // 기능 : 이전 열림의 담당자 선택은 다시 열린 메뉴나 저장된 담당자를 바꾸지 않는다.
  it('rejects a closed assignee option after reopening', async () => {
    await settle(); const initial = element('[aria-label="Task assignee"]').textContent; await click('[aria-label="Task assignee"]');
    const old=handler(element('.task-assignee-menu [role="option"]')).onClick;
    await click('[aria-label="Task assignee"]'); await click('[aria-label="Task assignee"]'); await act(async()=>old()); await settle();
    expect(document.querySelector('.task-assignee-menu')).not.toBeNull();
    await navigate(`/app/tasks?task=${task}&visit=2`); await settle(); expect(element('[aria-label="Task assignee"]').textContent).toBe(initial);
  });
  // 기능 : 실패 후 새 제목을 편집하면 이전 재시도와 취소가 최신 초안을 덮지 않는다.
  it('invalidates old failed row actions after new editing', async () => {
    await settle(); await click('.task-subtasks > .task-add'); await input('[aria-label="New subtask title"]','Saved child'); await click('.subtask-input-row button'); await settle();
    await choose('[aria-label="Task scenario"]','write-error'); await settle(); await input('.subtask-title','Failed child');
    await act(async()=>element('.subtask-title').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true})));
    await waitFor(()=>expect(document.querySelector('.subtask-error button')).not.toBeNull());
    const retry=handler(element('.subtask-error button')).onClick; const reload=handler(element('.subtask-error button:last-child')).onClick;
    await input('.subtask-title','Latest draft'); await act(async()=>{retry();reload();}); await settle();
    expect(element<HTMLInputElement>('.subtask-title').value).toBe('Latest draft');
    await navigate(`/app/tasks?task=${task}&again=1`); await settle(); expect(element<HTMLInputElement>('.subtask-title').value).toBe('Saved child');
  });
  // 기능 : 담당자 선택 뒤 다른 입력으로 이동한 초점을 예약 복귀가 빼앗지 않는다.
  it('keeps external focus after a selection', async () => {
    await settle(); await click('[aria-label="Task assignee"]');
    await act(async()=>{element('.task-assignee-menu [role="option"]').click();element('[aria-label="Comment body"]').focus();});
    await settle(); expect(document.activeElement?.getAttribute('aria-label')).toBe('Comment body');
  });
});
