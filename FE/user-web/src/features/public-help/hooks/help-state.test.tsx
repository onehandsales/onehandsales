import { act } from "react";
import { createRoot } from "react-dom/client";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { PreviewContext } from "@/features/preview/data/preview-context";
import { createPreviewRuntime } from "@/mocks/create-preview-runtime";
import { HelpContext } from "../data/help-context";
import { useHelpFeedback } from "./use-help-feedback";
import { createHelpReader } from "../data/help-reader";
import { safeHelpOrigin } from "../data/help-navigation";

// 기능 : 시간 제어를 후속 검증에 남기지 않는다.
afterEach(() => vi.useRealTimers());

// 기능 : 범위 변경 뒤 React 정리 전의 타이머·버튼도 저장 호출을 만들지 않는지 확인한다.
it.each(["user", "workspace", "reset"])("rejects stale feedback before effects clean up on %s", async kind => {
  vi.useFakeTimers(); const runtime = createPreviewRuntime(); runtime.setSession("preview-a");
  const state = runtime.getSnapshot(); const save = vi.fn(); let feedback!: ReturnType<typeof useHelpFeedback>;
  // 기능 : 이전 렌더 snapshot을 유지해 정리 전 명령 경계를 독립적으로 관찰한다.
  function Probe() { feedback = useHelpFeedback("4409019"); return null; }
  const router = createMemoryRouter([{ path: "*", element: <PreviewContext.Provider value={{ runtime, state }}><HelpContext.Provider value={{ reactions: {}, save, isEntryCurrent: (key: string): boolean => router.state.location.key === key }}><Probe /></HelpContext.Provider></PreviewContext.Provider> }]);
  const host = document.createElement("div"); const root = createRoot(host);
  try {
    await act(async () => root.render(<RouterProvider router={router} />));
    await act(async () => feedback.submit("positive")); const oldSubmit = feedback.submit;
    if (kind === "user") runtime.setSession("preview-b");
    else if (kind === "workspace") runtime.setWorkspace(state.session!.workspaces.find(item => item.id !== state.workspaceId)!.id);
    else runtime.reset();
    await act(async () => { oldSubmit("negative"); await vi.advanceTimersByTimeAsync(200); });
    expect(save).not.toHaveBeenCalled(); expect(vi.getTimerCount()).toBe(0);
  } finally { await act(async () => root.unmount()); router.dispose(); }
});

// 기능 : 취소된 조회가 실패를 소비하지 않고 같은 검색의 재시도에서 정상 ID를 반환하는지 확인한다.
it("does not consume a read failure on abort and keeps retry within its revision", async () => {
  vi.useFakeTimers(); const read = createHelpReader();
  const input = { query: "portal", collectionId: "96965", scenario: "read-error", revision: 7 } as const;
  const controller = new AbortController(); const cancelled = read(input, controller.signal);
  const cancellation = expect(cancelled).rejects.toMatchObject({ name: "AbortError" }); controller.abort(); await cancellation;
  expect(vi.getTimerCount()).toBe(0);
  const failure = expect(read(input, new AbortController().signal)).rejects.toThrow("could not be loaded");
  await vi.advanceTimersByTimeAsync(80); await failure;
  const retry = read(input, new AbortController().signal); await vi.advanceTimersByTimeAsync(80);
  expect((await retry).map(item => item.id)).toContain("4409019");
  const next = expect(read({ ...input, revision: 8 }, new AbortController().signal)).rejects.toThrow("could not be loaded");
  await vi.advanceTimersByTimeAsync(80); await next;
});

// 기능 : 중첩 복귀에서 외부 URL·경로 우회·제어 문자는 거부하고 표본 내부 URL의 ID와 상태를 보존한다.
it("validates local help return URLs without rewriting real IDs or queries", () => {
  for (const invalid of ["https://evil.test", "//evil.test", "/help/../../app", "/help/%2e%2e/app", "/help\\evil", "/help\n", "/help/articles/%5cignored", "/app/clients?tab=other", { path: "/help" }]) expect(safeHelpOrigin(invalid)).toBeNull();
  for (const valid of ["/support?keep=1#faq", "/help/collections/96965?q=portal#results", "/help/articles/4409019", "/app/clients?tab=portal&client=ClientAbC#selected"]) expect(safeHelpOrigin(valid)).toBe(valid);
});
