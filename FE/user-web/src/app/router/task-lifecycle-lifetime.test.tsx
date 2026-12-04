import { act } from "react";
import { describe, expect, it, vi } from "vitest";
import { router } from "./router";
import { setupPreviewApp } from "@/test/preview-app";
const task = 'studio-a:task-initial-chat-1';
const card = `[data-task-id="${task}"]`;
const trigger = `${card} .task-actions>button`;
const { element, click, choose, settle } = setupPreviewApp('/app/tasks', true);
// 기능 : 닫힌 제어의 이전 이벤트를 직접 보관해 정리 전 경계를 검증한다.
function oldClick(node: HTMLElement) { return (node as unknown as Record<string, { onClick: () => void }>)[Object.keys(node).find(key => key.startsWith('__reactProps$'))!]!.onClick; }
// 기능 : 대상 작업의 메뉴와 삭제 확인을 순서대로 연다.
async function confirm() { await click(trigger); await click(`${card} [role="menuitem"]:nth-child(4)`); }
// 기능 : 보관·삭제·로컬 안내의 방문과 열림 수명을 검증한다.
describe('G29 action lifetime', () => {
  // 기능 : 빠른 토글과 닫힌 메뉴의 보관은 마지막 열림 의도와 저장 원본을 보존한다.
  it('uses the last toggle and rejects a previous archive option', async () => {
    await act(async () => { element(trigger).click(); element(trigger).click(); });
    expect(document.querySelector(`${card} [role="menu"]`)).toBeNull();
    await click(trigger); const archive = oldClick(element(`${card} [role="menuitem"]:nth-child(3)`));
    await click(trigger); await click(trigger); await act(async () => archive()); await settle();
    expect(document.querySelector(card)).not.toBeNull(); expect(element(trigger).getAttribute('aria-expanded')).toBe('true');
  });
  // 기능 : 이전 확인과 진행 취소는 재열린 삭제의 새 요청에 영향을 주지 않는다.
  it('rejects old confirm and cancel after reopening', async () => {
    await choose('[aria-label="Task scenario"]', 'slow'); await settle(1700);
    await confirm(); const submit = oldClick(element('.task-delete-confirm')); await click('.task-delete-confirm');
    const cancel = oldClick(element('.task-delete-cancel')); await click('.task-delete-cancel');
    await confirm(); await act(async () => submit()); expect(element('.task-delete-confirm').textContent).toBe('Delete Task');
    await click('.task-delete-confirm'); await act(async () => cancel());
    expect(document.querySelector('.task-delete-dialog')).not.toBeNull(); await settle(1700);
    expect(document.querySelector(card)).toBeNull();
  });
  // 기능 : 실제 이력 변경 직후 이전 보관을 실행해도 현재 원본이 유지된다.
  it('rejects archive immediately after actual navigation', async () => {
    await click(trigger); const archive = oldClick(element(`${card} [role="menuitem"]:nth-child(3)`));
    await act(async () => { const move = router.navigate('/app/tasks?visit=new'); archive(); await move; });
    await settle(); expect(document.querySelector(card)).not.toBeNull();
  });
  // 기능 : 삭제 후 예약 초점은 라우터 이동 직후 정리 전에도 새 화면을 건드리지 않는다.
  it('rejects removed-card focus after an actual route change', async () => {
    let focusSurvivor: FrameRequestCallback | undefined;
    const original = window.requestAnimationFrame.bind(window);
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => { if (callback.name === 'focusSurvivor') { focusSurvivor = callback; return 987654; } return original(callback); });
    await confirm(); await click('.task-delete-confirm'); await settle(); expect(focusSurvivor).toBeDefined();
    const board = element('.task-board'); const focus = vi.spyOn(board, 'focus');
    await act(async () => { (document.activeElement as HTMLElement).blur(); const move = router.navigate('/app/tasks?entry=after-delete'); focusSurvivor!(0); expect(focus).not.toHaveBeenCalled(); await move; });
  });
  // 기능 : 실패한 이전 저장의 취소 버튼은 같은 확인창의 다음 재시도를 취소하지 않는다.
  it('rejects a failed attempt cancel during the next deletion', async () => {
    await choose('[aria-label="Task scenario"]', 'write-error'); await settle(); await confirm(); await click('.task-delete-confirm');
    const cancel = oldClick(element('.task-delete-cancel')); await settle();
    expect(document.querySelector('.task-delete-dialog [role="alert"]')).not.toBeNull();
    await click('.task-delete-confirm'); await act(async () => cancel()); await settle();
    expect(document.querySelector(card)).toBeNull();
  });
  // 기능 : 메뉴 바깥으로 옮긴 초점은 닫기 처리에 의해 탈취되지 않는다.
  it('preserves external focus when the menu closes', async () => {
    await click(trigger); const outside = element('[aria-label="Search tasks"]');
    await act(async () => { outside.focus(); outside.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true })); });
    expect(document.activeElement).toBe(outside); expect(document.querySelector(`${card} [role="menu"]`)).toBeNull();
  });
  // 기능 : 메모리 클립보드의 지연 완료와 이전 닫기는 새 안내에 적용되지 않는다.
  it('discards clipboard completion and close from an earlier notice', async () => {
    let finish!: () => void;
    const writeText = vi.fn(() => new Promise<void>(resolve => { finish = resolve; }));
    const descriptor = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    try {
      await click(trigger); await click(`${card} [role="menuitem"]:nth-child(2)`);
      const copy = '.task-actions dialog .dialog__content>button:first-of-type';
      const close = oldClick(element('.task-actions dialog .dialog__close'));
      await act(async () => { element(copy).click(); element(copy).click(); }); expect(writeText).toHaveBeenCalledTimes(1);
      await click('.task-actions dialog .dialog__close'); await click(trigger); await click(`${card} [role="menuitem"]:nth-child(2)`);
      await act(async () => { finish(); close(); });
      expect(document.querySelector('.task-actions dialog')).not.toBeNull();
      expect(element('.task-actions dialog [role="status"]').textContent).not.toContain('Local link copied.');
    } finally { if (descriptor) Object.defineProperty(navigator, 'clipboard', descriptor); else Reflect.deleteProperty(navigator, 'clipboard'); }
  });
});
