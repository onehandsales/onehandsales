import { act } from "react";
import { QueryObserver } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { router } from "./router";
import { setupPreviewApp } from "@/test/preview-app";

let refetch: ReturnType<typeof vi.spyOn>;
// 기능 : 실제 조회는 유지하고 이전 제어가 추가 조회를 시작하는지만 기록한다.
beforeEach(() => { refetch = vi.spyOn(QueryObserver.prototype, "refetch"); });
const { element, navigate, choose, settle, waitFor } = setupPreviewApp("/app/tasks", true);
// 기능 : 제거된 오류 버튼의 이전 이벤트를 직접 실행한다.
function oldRetry(node: HTMLElement) { return (node as unknown as Record<string, { onClick: () => void }>)[Object.keys(node).find(key => key.startsWith("__reactProps$"))!]!.onClick; }
// 기능 : 오류가 실제 표시된 작업 목록 또는 패널의 재시도 제어를 찾는다.
function retryButton(panel: boolean) { return [...document.querySelectorAll<HTMLButtonElement>(panel ? "dialog button" : ".task-board-content button")].find(node => node.textContent === (panel ? "Retry task details" : "Retry tasks"))!; }

// 기능 : 조회 재시도는 실패가 남은 같은 방문에서만 실행되고 복구 후에는 폐기된다.
describe("G25 read retry lifetime", () => {
  // 기능 : 시나리오 변경 직후에는 이전 실패 버튼이 새 조회 범위를 실행하지 않는다.
  it('rejects retry before scope cleanup', async () => {
    await choose('[aria-label="Task scenario"]', 'read-error'); await waitFor(() => expect(retryButton(false)).toBeDefined());
    const retry = oldRetry(retryButton(false)); refetch.mockClear();
    await act(async () => { const scenario = element<HTMLSelectElement>('[aria-label="Task scenario"]'); scenario.value = 'normal'; scenario.dispatchEvent(new Event('change', {bubbles:true})); retry(); expect(refetch).not.toHaveBeenCalled(); });
  });
  // 기능 : 패널 닫기 직후 정리 전에도 이전 오류 버튼의 추가 조회를 차단한다.
  it('rejects retry immediately after panel close', async () => {
    await navigate('/app/tasks?task=studio-a:task-initial-chat-1'); await settle();
    await choose('[aria-label="Task scenario"]', 'denied'); await waitFor(() => expect(retryButton(true)).toBeDefined());
    const retry = oldRetry(retryButton(true)); refetch.mockClear();
    await act(async () => { element('dialog .dialog__close').click(); retry(); expect(refetch).not.toHaveBeenCalled(); });
  });
  for (const panel of [false, true]) {
    // 기능 : 현재 실패의 재시도는 복구하되 빠른 중복과 성공 후 이전 버튼은 조회를 만들지 않는다.
    it(`accepts one retry and rejects it after recovery (${panel ? "panel" : "board"})`, async () => {
      if (panel) { await navigate("/app/tasks?task=studio-a:task-initial-chat-1"); await settle(); }
      await choose('[aria-label="Task scenario"]', panel ? "denied" : "read-error");
      await waitFor(() => expect(retryButton(panel)).toBeDefined());
      const retry = oldRetry(retryButton(panel)); refetch.mockClear();
      await act(async () => { retry(); retry(); });
      expect.soft(refetch).toHaveBeenCalledTimes(1);
      if (panel) { await settle(); await choose('[aria-label="Task scenario"]', 'normal'); }
      await waitFor(() => expect(panel ? element('[aria-label="Task title"]') : element('[aria-label="Search tasks"]')).toBeDefined());
      refetch.mockClear(); await act(async () => retry()); await settle();
      expect(refetch).not.toHaveBeenCalled();
    });
    // 기능 : 실제 라우터 이동 직후 렌더 정리 전에도 이전 조회 재시도를 거부한다.
    it(`rejects retry immediately after navigation (${panel ? "panel" : "board"})`, async () => {
      if (panel) { await navigate("/app/tasks?task=studio-a:task-initial-chat-1"); await settle(); }
      await choose('[aria-label="Task scenario"]', panel ? "denied" : "read-error");
      await waitFor(() => expect(retryButton(panel)).toBeDefined());
      const retry = oldRetry(retryButton(panel)); refetch.mockClear();
      await act(async () => { const move = router.navigate('/app/tasks?visit=next'); retry(); expect(refetch).not.toHaveBeenCalled(); await move; });
    });
  }
});
