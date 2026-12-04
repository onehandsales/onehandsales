import { act } from "react";
import { describe, expect, it } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "./router";

const { element, click, choose, input, settle, waitFor } = setupPreviewApp('/app/tasks?tab=Templates', true);
// 기능 : 확인 창의 렌더 전·후에 보관된 이전 이벤트를 재현한다.
function props(node: HTMLElement): Record<string, () => void> { return (node as unknown as Record<string, Record<string, () => void>>)[Object.keys(node).find(key => key.startsWith('__reactProps$'))!]!; }
// 기능 : 상위 편집기와 구별되는 현재 삭제 확인 창의 버튼을 찾는다.
function confirmation() {
  const dialog=Array.from(document.querySelectorAll<HTMLDialogElement>('dialog')).find(node=>node.querySelector('h2')?.textContent==='Delete template task');
  if (!dialog) throw new Error('Missing template deletion confirmation');
  return { dialog, cancel:dialog.querySelector<HTMLButtonElement>('.dialog__content > button')!, confirm:dialog.querySelector<HTMLButtonElement>('.dialog__content > button:last-child')! };
}
// 기능 : 실제 작성·저장한 구성 작업을 다시 열어 삭제 확인을 준비한다.
async function openSavedTask() {
  await click('.task-templates-intro .task-primary'); await input('.template-name-dialog input','Delete lifetime'); await click('.template-name-dialog [type=submit]');
  await waitFor(()=>expect(document.querySelector('.template-heading')).not.toBeNull());
  await click('.template-heading > .task-primary'); await input('input[name="title"]','Keep until confirmed'); await click('.template-editor-footer [type=submit]');
  await waitFor(()=>expect(document.querySelector('[data-template-task-id]')).not.toBeNull());
  const id=element('[data-template-task-id]').dataset.templateTaskId!;
  await click('[data-template-task-id] summary'); await click('.template-task-detail > button'); return id;
}

// 기능 : 삭제 확인의 취소·재열기·실패 소비를 저장된 구성 작업과 함께 검증한다.
describe('G30 deletion confirmation lifetime review',()=>{
  it.each(['normal','write-error'])('cancels deletion before the pending render without consuming %s',async scenario=>{
    const id=await openSavedTask(); await choose('[aria-label="Template scenario"]',scenario); await click('.template-danger');
    const old=confirmation(); const remove=props(old.confirm).onClick!; const cancel=props(old.cancel).onClick!;
    await act(async()=>{remove();cancel();}); await settle(250);
    expect(document.querySelector('.template-editor-dialog')).not.toBeNull();
    expect(element('[data-template-task-id]').dataset.templateTaskId).toBe(id);
    expect(document.querySelector('.template-editor-fields [role=alert]')).toBeNull();
    await click('.template-danger'); await act(async()=>confirmation().confirm.click());
    if(scenario==='write-error') {
      await waitFor(()=>expect(confirmation().dialog.querySelector('[role=alert]')?.textContent).toContain('preserved'));
      expect(element('[data-template-task-id]').dataset.templateTaskId).toBe(id);
      await act(async()=>confirmation().confirm.click());
    }
    await waitFor(()=>expect(document.querySelectorAll('[data-template-task-id]')).toHaveLength(0));
    expect(document.querySelector('.template-heading')).not.toBeNull();
  });
  it('rejects old delete and cancel controls after a new confirmation is opened',async()=>{
    const id=await openSavedTask(); await click('.template-danger'); const old=confirmation(); const remove=props(old.confirm).onClick!; const cancel=props(old.cancel).onClick!;
    await act(async()=>old.cancel.click()); await click('.template-danger');
    await act(async()=>{remove();cancel();}); await settle(250);
    expect(confirmation().dialog.open).toBe(true); expect(element('[data-template-task-id]').dataset.templateTaskId).toBe(id);
    await act(async()=>{confirmation().confirm.click();cancel();});
    await waitFor(()=>expect(document.querySelectorAll('[data-template-task-id]')).toHaveLength(0));
  });
  it.each(['scenario','history'])('abandons a pending deletion across a new %s before cleanup',async boundary=>{
    const id=await openSavedTask(); await choose('[aria-label="Template scenario"]','slow'); await click('.template-danger');
    const old=confirmation(); const remove=props(old.confirm).onClick!; const cancel=props(old.cancel).onClick!;
    await act(async()=>old.confirm.click());
    await act(async()=>{
      if(boundary==='history') { const move=router.navigate(location.pathname+location.search+'&review=new');remove();cancel();await move; }
      else { const field=element<HTMLSelectElement>('[aria-label="Template scenario"]');field.value='normal';field.dispatchEvent(new Event('change',{bubbles:true}));remove();cancel(); }
    });
    await settle(1600); expect(element('[data-template-task-id]').dataset.templateTaskId).toBe(id); expect(document.querySelector('.template-editor-dialog')).not.toBeNull();
    expect(document.querySelectorAll('dialog')).toHaveLength(1); await choose('[aria-label="Template scenario"]','normal');
    await click('.template-danger'); await act(async()=>confirmation().confirm.click());
    await waitFor(()=>expect(document.querySelectorAll('[data-template-task-id]')).toHaveLength(0));
  });
});
