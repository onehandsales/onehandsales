import { act } from "react";
import { QueryObserver } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { router } from "./router";
import { setupPreviewApp } from "@/test/preview-app";

let refetch: ReturnType<typeof vi.spyOn>;
// 기능 : 적용 선택지 observer가 만들어지기 전에 실제 재시도 호출을 기록한다.
beforeEach(() => { refetch = vi.spyOn(QueryObserver.prototype, "refetch"); });
const { element, navigate, click, choose, input, settle, waitFor } = setupPreviewApp("/app/tasks?tab=Templates", true);
const generated = '[data-task-id*="task-from-template-"]';
// 기능 : 정리 전 이전 React 제어를 보관해 실제 이벤트 경합을 재현한다.
function props(node: HTMLElement): Record<string, (...args: unknown[]) => unknown> { return (node as unknown as Record<string, Record<string, (...args: unknown[]) => unknown>>)[Object.keys(node).find(key => key.startsWith("__reactProps$"))!]!; }
// 기능 : 실제 작성한 구성 작업을 전체 보드에서 적용할 수 있게 준비한다.
async function openApplication(readError = false) {
  await click('.task-templates-intro .task-primary'); await input('.template-name-dialog input', 'Reusable'); await click('.template-name-dialog [type=submit]');
  await waitFor(() => expect(document.querySelector('.template-heading')).not.toBeNull()); const id = new URLSearchParams(location.search).get('template')!;
  await click('.template-heading > .task-primary'); await input('input[name="title"]', 'Copied task'); await click('.template-editor-footer [type=submit]');
  await waitFor(() => expect(document.querySelector('[data-template-task-id]')).not.toBeNull());
  if (readError) await choose('[aria-label="Template scenario"]','read-error');
  await navigate('/app/tasks'); await settle(); await click('[aria-label="Create tasks from template"]'); await settle();
  if (!readError) { await choose('[aria-label="Template Name"]', id); await choose('[aria-label="Template project"]', 'studio-a:team-project-2'); }
  return id;
}
// 기능 : 적용 방문·선택·요청·조회·초점이 다른 의도로 넘어가지 않는지 확인한다.
describe('G31 application lifetimes', () => {
  it('rejects an old close immediately after navigation', async () => {
    await openApplication(); const close = props(element('.template-apply-dialog .dialog__close')).onClick!;
    await act(async () => { const move = router.navigate('/app/tasks?visit=next#retained', { state: { retained:true } }); close(); await move; }); await settle();
    expect(router.state.location.search).toBe('?visit=next'); expect(router.state.location.hash).toBe('#retained'); expect(router.state.location.state).toEqual({ retained:true });
  });
  it('rejects submit before the task scenario cleanup and permits the new intent', async () => {
    await openApplication(); const submit = props(element('.template-apply-dialog form')).onSubmit!;
    await act(async () => { const field = element<HTMLSelectElement>('[aria-label="Task scenario"]'); field.value = 'slow'; field.dispatchEvent(new Event('change',{bubbles:true})); void submit({preventDefault(){}}); });
    await settle(1600); expect(document.querySelectorAll(generated)).toHaveLength(0);
    await click('.template-apply-footer [type=submit]'); await waitFor(() => expect(document.querySelectorAll(generated)).toHaveLength(1),4000);
  }, 12000);
  it('retries only the failed choice reader and rejects the recovered retry', async () => {
    await openApplication(true);
    const retry = props(element('.template-apply-state button')).onClick!; refetch.mockClear();
    await act(async () => { retry(); retry(); }); expect(refetch).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(document.querySelector('[aria-label="Template Name"]')).not.toBeNull());
    refetch.mockClear(); await act(async () => { retry(); }); expect(refetch).not.toHaveBeenCalled();
    await act(async () => { const move=router.navigate('/app/tasks?next=visit'); retry(); await move; }); expect(refetch).not.toHaveBeenCalled();
  });
  it('keeps the newest synchronous selection and locks changes during submission', async () => {
    await openApplication(); const select=props(element('[aria-label="Template project"]')).onChange!; const submit=props(element('.template-apply-dialog form')).onSubmit!;
    await act(async () => { select({currentTarget:{value:'studio-a:team-project-1'}}); void submit({preventDefault(){}}); select({currentTarget:{value:'studio-a:team-project-2'}}); void submit({preventDefault(){}}); });
    await waitFor(() => expect(document.querySelectorAll(generated)).toHaveLength(1)); expect(element(generated).textContent).toContain('Consulting Project');
  });
  it('does not let a previous Cancel creation stop the next attempt or steal external focus', async () => {
    await openApplication(); await choose('[aria-label="Task scenario"]','slow'); await click('.template-apply-footer [type=submit]');
    const cancel=props(element('.template-apply-cancel')).onClick!;
    await act(async () => { element('#main-content').focus(); cancel(); }); expect(document.activeElement).toBe(element('#main-content'));
    await click('.template-apply-footer [type=submit]'); await act(async () => { cancel(); });
    await waitFor(() => expect(document.querySelectorAll(generated)).toHaveLength(1),4000);
  }, 12000);
  it('rejects old selection and close after reopening and preserves the current selection', async () => {
    const id=await openApplication(); const select=props(element('[aria-label="Template Name"]')).onChange!; const close=props(element('.template-apply-dialog .dialog__close')).onClick!;
    await click('.template-apply-dialog .dialog__close'); await settle(); await click('[aria-label="Create tasks from template"]'); await settle(); await choose('[aria-label="Template Name"]',id);
    await act(async () => { select({currentTarget:{value:''}}); close(); });
    expect(element<HTMLSelectElement>('[aria-label="Template Name"]').value).toBe(id);
  });
});
