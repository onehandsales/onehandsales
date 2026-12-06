import { act } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import * as scheduling from "@/features/scheduling";
import { router } from "@/app/router/router";
import { setupPreviewApp } from "@/test/preview-app";
const factory = scheduling.createSchedulingStore;
let store: ReturnType<typeof factory>; let runtime: Parameters<typeof factory>[0];
// 기능 : 실제 앱 저장소의 조회와 쓰기 결과를 관찰한다.
beforeEach(() => { vi.spyOn(scheduling, "createSchedulingStore").mockImplementation((...args) => { const result = factory(...args), read = result.read; vi.spyOn(result, "read").mockImplementation((...input) => { store = result; runtime = args[0]; return read(...input); }); return result; }); });
const app = setupPreviewApp("/app/scheduling?from=list-review#booking", true);
// 기능 : 실제 소유자 실행 범위를 읽는다.
function scope() { const state = runtime.getSnapshot(); return { actorId: state.session!.id, workspaceId: state.workspaceId!, revision: state.revision }; }
// 기능 : React 정리 전 보관된 제어의 실행을 재현한다.
function handler(node: HTMLElement, name = "onClick") { const key = Object.keys(node).find(key => key.startsWith("__reactProps"))!; return (node as unknown as Record<string, Record<string, (event?: unknown) => void>>)[key]![name]!; }
// 기능 : 기존 연결과 유형을 메모리에 준비하고 현재 카드 조회를 기다린다.
async function prepare() { let id = ""; await act(async () => { await store.linkCalendar(scope(), { provider: "google", accountId: "sample-primary", consent: true }, "prepare", new AbortController().signal); const draft = store.newDraft(scope()); draft.name = "Review type"; draft.slug = "review-type"; id = (await store.createType(scope(), draft, "type", new AbortController().signal)).id; }); await app.settle(); return id; }
// 기능 : 새 이력과 정상 publish 직후 이전 링크·복사가 현재 방문을 변경하지 않는다.
it("blocks old card links and clipboard requests before React cleanup and during requery", async () => {
  const id = await prepare(); const writeText = vi.fn().mockResolvedValue(undefined); Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
  const copy = handler(app.element(".event-copy")); const link = handler(app.element(".event-card-links a")); const event = { preventDefault: vi.fn() };
  await act(async () => { const navigation = router.navigate(router.state.location.pathname + router.state.location.search + router.state.location.hash, { state: { returnTo: "review" } }); copy(); link(event); await navigation; });
  expect(writeText).not.toHaveBeenCalled(); expect(event.preventDefault).toHaveBeenCalledOnce(); await app.settle();
  const oldCopy = handler(app.element(".event-copy")); const row = store.current(scope(), id)!;
  await act(async () => { await store.saveType(scope(), id, row.revision, { ...row.draft, slug: "changed" }, "change", new AbortController().signal); oldCopy(); });
  expect(writeText).not.toHaveBeenCalled(); await app.settle(); await app.click(".event-copy"); expect(writeText).toHaveBeenCalledWith(expect.stringContaining("/changed"));
  Reflect.deleteProperty(navigator, "clipboard");
});
// 기능 : 메뉴 재열림과 복사 결과 세대를 구분하고 외부 초점은 유지한다.
it("rejects closed-menu callbacks and old dismissals without stealing external focus", async () => {
  await prepare(); const writeText = vi.fn().mockResolvedValue(undefined); Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
  await app.click(".event-card-menu summary"); const oldEdit = handler(app.element(".event-card-menu button")); await app.click(".event-card-menu summary"); await app.click(".event-card-menu summary");
  await act(async () => oldEdit()); expect(router.state.location.search).not.toContain("scheduleView=edit");
  await app.click(".event-copy"); const dismiss = handler(app.element('[aria-label="Dismiss copy notice"]')); await app.click(".event-copy");
  const external = app.element(".scheduling-tools summary"); await act(async () => { external.focus(); dismiss(); });
  expect(document.querySelector(".event-copy-result")).not.toBeNull(); expect(document.activeElement).toBe(external);
  Reflect.deleteProperty(navigator, "clipboard");
});
// 기능 : 편집 확정 뒤 조회 실패는 같은 ID 재조회로 복구하고 저장을 반복하지 않는다.
it("recovers the committed edit without a second write and closes its current success notice", async () => {
  const id = await prepare(); await app.click(".event-card-menu summary"); await app.click(".event-card-menu button"); await app.settle();
  await app.input('[aria-label="Event Name"]', "Saved review"); const save = vi.spyOn(store, "saveType"); const read = vi.mocked(store.read).getMockImplementation()!; let fail = true;
  vi.spyOn(store, "read").mockImplementation(async (...args) => { const data = await read(...args); if (fail) throw new Error("committed read failed"); return data; });
  await app.click(".event-editor-actions [type=submit]"); await app.waitFor(() => expect(app.element(".event-type-editor").textContent).toContain("committed read failed"));
  expect(store.current(scope(), id)?.draft.name).toBe("Saved review"); expect(save).toHaveBeenCalledOnce(); fail = false;
  await app.click(".event-type-editor [role=alert] button"); await app.waitFor(() => expect(document.querySelector(".scheduling-notice")).not.toBeNull());
  expect(save).toHaveBeenCalledOnce(); expect(app.element(".scheduling-event-type").dataset.eventTypeId).toBe(id);
  await app.click('[aria-label="Dismiss scheduling notice"]'); expect(document.querySelector(".scheduling-notice")).toBeNull();
});
// 기능 : 공유 재열림·현재 slug 변경은 이전 복사 완료와 닫기를 폐기하며 API 부재도 실패로 표시한다.
it("isolates share reopen, current slug and delayed clipboard outcomes", async () => {
  const id = await prepare(); const path = `/app/scheduling?from=list-review&scheduleView=share&eventType=${encodeURIComponent(id)}#booking`;
  let resolve!: () => void; const writeText = vi.fn().mockImplementationOnce(() => new Promise<void>(done => { resolve = done; })).mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
  await app.navigate(path); await app.settle(); const close = handler(app.element(".event-link-share .dialog__close"));
  await app.click(".event-link-share .dialog__content button"); await app.navigate(path); await app.settle();
  await act(async () => { resolve(); close(); }); expect(router.state.location.search).toContain("scheduleView=share"); expect(app.element(".event-link-share").textContent).not.toContain("copied to clipboard");
  const row = store.current(scope(), id)!; const oldCopy = handler(app.element(".event-link-share .dialog__content button"));
  await act(async () => { await store.saveType(scope(), id, row.revision, { ...row.draft, slug: "shared-current" }, "shared", new AbortController().signal); oldCopy(); });
  expect(writeText).toHaveBeenCalledOnce(); await app.settle(); await app.click(".event-link-share .dialog__content button"); expect(writeText).toHaveBeenLastCalledWith(expect.stringContaining("/shared-current"));
  Reflect.deleteProperty(navigator, "clipboard"); await app.click(".event-link-share .dialog__content button"); expect(app.element(".event-link-share [role=alert]").textContent).toContain("Copy failed");
});
