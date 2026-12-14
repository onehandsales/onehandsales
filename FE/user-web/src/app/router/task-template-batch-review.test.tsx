import { act } from "react";
import { describe, expect, it, vi } from "vitest";
import { router } from "./router";
import { setupPreviewApp } from "@/test/preview-app";

const { element, navigate, click, choose, input, settle, waitFor } = setupPreviewApp("/app/tasks?tab=Templates", true);
// 기능 : 이미 닫힌 미리보기의 제어를 보관해 새 창에 작용하지 않는지 확인한다.
function props(node: HTMLElement): Record<string, () => void> { return (node as unknown as Record<string, Record<string, () => void>>)[Object.keys(node).find(key => key.startsWith("__reactProps$"))!]!; }

// 기능 : 실제 작성·적용 결과가 검색·최근 조회·복귀·미리보기·workspace 경계에 연결되는지 검증한다.
describe("G30-G31 batch search and image connections", () => {
  it("keeps the copied task identity and source through search, return, preview reopening and archive", async () => {
    await click('.task-templates-intro .task-primary'); await input('.template-name-dialog input', 'Batch source'); await click('.template-name-dialog [type=submit]');
    await waitFor(() => expect(document.querySelector('.template-heading')).not.toBeNull());
    const templateId = new URLSearchParams(location.search).get('template')!;
    await click('.template-heading > .task-primary'); await input('input[name="title"]', 'Batch search visit');
    const bitmapClose = vi.fn(); vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ close: bitmapClose }));
    const createUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:batch-review'); const revokeUrl = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    await act(async () => { const field=element<HTMLInputElement>('[aria-label="Template task file"]'); Object.defineProperty(field,'files',{configurable:true,value:[new File(['memory image'],'batch.png',{type:'image/png'})]}); field.dispatchEvent(new Event('change',{bubbles:true})); });
    await waitFor(() => expect(document.querySelector('[aria-label="Preview batch.png"]')).not.toBeNull());
    await click('.template-editor-footer [type=submit]'); await waitFor(() => expect(document.querySelector('[data-template-task-id]')).not.toBeNull());
    const sourceId = element('[data-template-task-id]').dataset.templateTaskId!;
    const origin = '/app/tasks?source=batch#origin'; const originState = { nested: { retained: 'selection' } };
    await act(async () => router.navigate(origin, {state:originState})); await settle();
    await click('[aria-label="Create tasks from template"]'); await waitFor(() => expect(document.querySelector('[aria-label="Template Name"]')).not.toBeNull());
    await choose('[aria-label="Template Name"]',templateId); await choose('[aria-label="Template project"]','studio-a:team-project-1'); await click('.template-apply-footer [type=submit]');
    await waitFor(() => expect(document.querySelector('[data-task-id*="task-from-template-"]')).not.toBeNull());
    await waitFor(() => expect(document.querySelector('.template-apply-dialog')).toBeNull());
    const taskId=element('[data-task-id*="task-from-template-"]').dataset.taskId!; const result=`[data-search-kind="Task"][data-search-id="${taskId}"]`;
    expect(taskId).not.toBe(sourceId); expect(router.state.location.search).toBe('?source=batch'); expect(router.state.location.state).toEqual(originState);
    await click('.global-search-trigger'); await settle(); expect(document.querySelector(result)).toBeNull();
    await input('[aria-label="Search OneHand CRM"]','Batch search visit'); await waitFor(() => expect(document.querySelector(result)).not.toBeNull()); await click(result);
    await waitFor(() => expect(document.querySelector('[aria-label="Preview batch.png"]')).not.toBeNull());
    expect(new URLSearchParams(location.search).get('task')).toBe(taskId);
    expect(router.state.location.state.searchReturn).toMatchObject({pathname:'/app/tasks',search:'?source=batch',hash:'#origin',state:originState});
    const preview=props(element('[aria-label="Preview batch.png"]')).onClick!;
    await click('[aria-label="Preview batch.png"]'); const oldClose=props(element('.template-image-dialog .dialog__close')).onClick!;
    await click('.template-image-dialog .dialog__close'); await click('[aria-label="Preview batch.png"]'); await act(async () => oldClose());
    expect(document.querySelector('.template-image-dialog')).not.toBeNull(); await click('.template-image-dialog .dialog__close');
    await click('.task-dialog .dialog__close'); await settle();
    expect(router.state.location.search).toBe('?source=batch'); expect(router.state.location.hash).toBe('#origin'); expect(router.state.location.state).toEqual(originState);
    await act(async () => preview()); expect(document.querySelector('.template-image-dialog')).toBeNull();
    await click('.global-search-trigger'); await waitFor(() => expect(document.querySelector(result)).not.toBeNull());
    expect(element(result).textContent).toContain('Batch search visit'); await click(result); await settle();
    await click('.task-panel-title .task-actions > button'); await click('.task-panel-title [role="menuitem"]:nth-child(3)'); await waitFor(() => expect(document.querySelector('.task-dialog')).toBeNull());
    await click('.global-search-trigger'); await settle(); expect(document.querySelector(result)).toBeNull();
    await input('[aria-label="Search OneHand CRM"]','Batch search visit'); await waitFor(() => expect(element('.search-status').textContent).toBe('No results found.'));
    await click('.global-search-dialog .dialog__close');
    await navigate(`/app/tasks?tab=Templates&template=${encodeURIComponent(templateId)}`); await settle();
    expect(element('[data-template-task-id]').dataset.templateTaskId).toBe(sourceId); expect(element('[data-template-task-id] summary').textContent).toBe('Batch search visit');
    await choose('.preview-tools label:nth-of-type(2) select','studio-a-two'); await settle(); expect(document.querySelector('.template-heading')).toBeNull();
    await choose('.preview-tools label:nth-of-type(2) select','studio-a'); await settle(); expect(element('[data-template-task-id]').dataset.templateTaskId).toBe(sourceId);
    await navigate('/app/tasks'); await settle(); expect(document.querySelector(`[data-task-id="${taskId}"]`)).toBeNull();
    expect(bitmapClose).toHaveBeenCalledTimes(1); expect(createUrl).toHaveBeenCalled(); expect(revokeUrl.mock.calls.length).toBe(createUrl.mock.calls.length);
  }, 25000);
  it.each(['name', 'task', 'apply'] as const)('preserves focus moved to the support link during %s failure', async kind => {
    if (kind !== 'name') {
      await click('.task-templates-intro .task-primary'); await input('.template-name-dialog input','Focus source'); await click('.template-name-dialog [type=submit]');
      await waitFor(() => expect(document.querySelector('.template-heading')).not.toBeNull());
    }
    let dialog = '.template-name-dialog';
    if (kind === 'apply') {
      const id=new URLSearchParams(location.search).get('template')!;
      await click('.template-heading > .task-primary'); await input('input[name="title"]','Focus task'); await click('.template-editor-footer [type=submit]');
      await waitFor(() => expect(document.querySelector('[data-template-task-id]')).not.toBeNull()); await navigate('/app/tasks'); await settle();
      await choose('[aria-label="Task scenario"]','write-error'); await click('[aria-label="Create tasks from template"]');
      await waitFor(() => expect(document.querySelector('[aria-label="Template Name"]')).not.toBeNull());
      await choose('[aria-label="Template Name"]',id); await choose('[aria-label="Template project"]','studio-a:team-project-1'); dialog='.template-apply-dialog';
    } else {
      await choose('[aria-label="Template scenario"]','write-error');
      await click(kind === 'name' ? '.task-templates-intro .task-primary' : '.template-heading > .task-primary');
      dialog=kind === 'name' ? '.template-name-dialog' : '.template-editor-dialog'; await input(`${dialog} input`, 'Focus draft');
    }
    await act(async () => element(`${dialog} [type=submit]`).focus()); await click(`${dialog} [type=submit]`);
    const support=element(`${dialog} .template-dialog-support a`); await act(async () => support.focus());
    await waitFor(() => expect(document.querySelector(`${dialog} [role=alert]`)).not.toBeNull());
    expect(document.activeElement).toBe(support);
  });
});
