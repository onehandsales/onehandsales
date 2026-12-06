import { act } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import * as scheduling from "@/features/scheduling";
import { router } from "@/app/router/router";
import { setupPreviewApp } from "@/test/preview-app";
const factory = scheduling.createSchedulingStore;
let store: ReturnType<typeof factory>; let runtime: Parameters<typeof factory>[0];
let now = Date.UTC(2024, 1, 1);
// 기능 : 저장 유형과 공개 조회에 고정 시계를 주입하고 실제 사용되는 저장소만 관찰한다.
beforeEach(() => { now = Date.UTC(2024, 1, 1); vi.spyOn(scheduling, "createSchedulingStore").mockImplementation((...args) => { const result = factory(args[0], () => now); const read = result.read; vi.spyOn(result, "read").mockImplementation((...input) => { store = result; runtime = args[0]; return read(...input); }); return result; }); });
const app = setupPreviewApp("/app/scheduling", true);
// 기능 : 공개 조회 준비에만 내부 소유자 범위를 사용한다.
function scope() { const value = runtime.getSnapshot(); return { actorId: value.session!.id, workspaceId: value.workspaceId!, revision: value.revision }; }
// 기능 : 실제 이력 변경과 React 정리 사이에 이전 제어를 실행한다.
function handler(node: HTMLElement, name = "onClick") { const key = Object.keys(node).find(key => key.startsWith("__reactProps"))!; return (node as unknown as Record<string, Record<string, (event?: unknown) => void>>)[key]![name]!; }
// 기능 : 예약 없이 기존 유형 하나를 저장하고 공개 날짜 조회를 준비한다.
async function open() { let id = ""; await act(async () => { await store.linkCalendar(scope(), { provider: "google", accountId: "sample-primary", consent: true }, "prepare", new AbortController().signal); const draft = store.newDraft(scope()); draft.name = "Public review"; draft.slug = "public-review"; draft.advanced.lead = "0"; id = (await store.createType(scope(), draft, "type", new AbortController().signal)).id; }); const path = `/book/studio-a/${encodeURIComponent(id)}/public-review`; await app.navigate(`${path}?month=2024-02&date=2024-02-02&from=review#kept`); await app.waitFor(() => expect(document.querySelector(".booking-slot-list button")).not.toBeNull()); return { id, path }; }
// 기능 : 새 이력 직후 이전 날짜·월·시간대·슬롯 제어가 URL 또는 선택을 변경하지 않는다.
it("rejects prior public controls before history cleanup", async () => {
  const { path } = await open(); const month = handler(app.element('[aria-label="Next month"]')); const day = handler(app.element('[aria-label="2024-02-15"]')); const zone = handler(app.element('[aria-label="Booking time zone"]'), "onChange"); const slot = handler(app.element(".booking-slot-list button"));
  await act(async () => { const navigation = router.navigate(`${path}?month=2024-02&date=2024-02-02&from=new#kept`, { state: { returnTo: "same" } }); month(); day(); zone({ target: { value: "UTC" } }); slot(); await navigation; });
  expect(router.state.location.search).toContain("from=new"); expect(router.state.location.search).not.toContain("zone=UTC"); expect(router.state.location.search).toContain("date=2024-02-02"); expect(router.state.location.state).toEqual({ returnTo: "same" });
  await app.settle(); expect(document.querySelector(".booking-selection-note")).toBeNull();
});
// 기능 : 월 조회 실패는 빈 슬롯과 구분하고 Retry 동안 이전 Retry·슬롯을 차단한다.
it("separates month error and retry progress, keeping owned and external focus", async () => {
  await open(); const read = store.readPublicMonth; let fail = true;
  vi.spyOn(store, "readPublicMonth").mockImplementation(async (...args) => { const data = await read(...args); if (fail) throw new Error("month lookup failed"); return data; });
  await act(async () => app.element('[aria-label="Booking time zone"]').focus()); await app.choose('[aria-label="Booking time zone"]', "UTC");
  await app.waitFor(() => expect(app.element(".booking-slots").textContent).toContain("month lookup failed")); expect(document.querySelector(".booking-slot-list button")).toBeNull();
  const retry = app.element<HTMLButtonElement>(".booking-slots [role=alert] button"); const oldRetry = handler(retry); await act(async () => { retry.focus(); retry.click(); }); await app.settle(20);
  expect(app.element(".booking-slots").textContent).toContain("Loading"); expect(document.activeElement?.getAttribute("role")).toBe("status");
  await app.waitFor(() => expect(document.activeElement?.textContent).toBe("Retry available times")); fail = false; await app.click(".booking-slots [role=alert] button"); await app.waitFor(() => expect(document.querySelector(".booking-slot-list button")).not.toBeNull());
  const count = vi.mocked(store.readPublicMonth).mock.calls.length; await act(async () => oldRetry()); expect(vi.mocked(store.readPublicMonth).mock.calls.length).toBe(count);
});
// 기능 : 외부 초점은 날짜 변경·재조회가 빼앗지 않으며 이전 선택은 publish 직후 차단한다.
it("preserves external focus and rejects previous slots on saved-type publish", async () => {
  const { id, path } = await open(); const external = app.element(".booking-preview-tools summary"); await act(async () => { external.focus(); await router.navigate(`${path}?month=2024-02&date=2024-02-15`); }); await app.settle(); expect(document.activeElement).toBe(external);
  const slot = handler(app.element(".booking-slot-list button")); const current = store.current(scope(), id)!;
  await act(async () => { await store.saveType(scope(), id, current.revision, { ...current.draft, duration: "60" }, "publish", new AbortController().signal); slot(); });
  expect(document.querySelector(".booking-selection-note")).toBeNull(); await app.waitFor(() => expect(app.element(".booking-duration").textContent).toBe("60 minutes")); expect(document.activeElement).toBe(external);
});
// 기능 : 잘못된 주소의 이전 Reset은 현재 주소를 바꾸지 않고 slug 복구는 query/hash/state를 보존한다.
it("guards reset and canonical slug without losing foreign URL state", async () => {
  const { path } = await open(); await app.navigate(`${path}?month=bad&date=bad&from=old#old`); const reset = handler(app.element('[role=alert] button'));
  await act(async () => { const navigation = router.navigate(`${path.replace('public-review', 'old-slug')}?month=2024-02&date=2024-02-15&from=current#kept`, { state: { returnTo: "project" } }); reset(); await navigation; });
  await app.waitFor(() => expect(router.state.location.pathname).toBe(path)); expect(router.state.location.search).toContain("date=2024-02-15"); expect(router.state.location.search).toContain("from=current"); expect(router.state.location.hash).toBe("#kept"); expect(router.state.location.state).toEqual({ returnTo: "project" });
});
// 기능 : 이동으로 취소된 공개 조회는 일회 실패를 소비하지 않고 현재 실패만 재시도한다.
it("aborts replaced reads without consuming failure, and restores owned row-query focus", async () => {
  const { path } = await open(); const read = vi.spyOn(store, "readPublic");
  await app.choose('[aria-label="Booking scenario"]', "read-error"); await app.settle(20);
  const pending = read.mock.calls.at(-1)![2]; await app.navigate(`${path}?month=2024-02&date=2024-02-15&fresh=yes`); expect(pending.aborted).toBe(true);
  await app.waitFor(() => expect(app.element('[data-booking-query]').textContent).toContain("Please retry"));
  const retry = app.element<HTMLButtonElement>('[data-booking-query] button'); const oldRetry = handler(retry);
  await act(async () => { retry.focus(); retry.click(); }); await app.settle(20); expect(document.activeElement).toBe(app.element('[data-booking-query]')); expect(document.activeElement?.getAttribute("role")).toBe("status");
  await app.waitFor(() => expect(document.querySelector(".booking-slot-list button")).not.toBeNull()); expect(document.activeElement).toBe(app.element(".booking-information h1"));
  const count = read.mock.calls.length; await act(async () => oldRetry()); expect(read.mock.calls.length).toBe(count);
});
// 기능 : 분 경계·방문 종료에서 이전 슬롯과 시계 콜백은 폐기하고 시간대 선택 초점은 보존한다.
it("invalidates minute-old slots and clears the visit timer without moving external focus", async () => {
  const { path } = await open(); const timers = vi.spyOn(globalThis, "setInterval"); const clear = vi.spyOn(globalThis, "clearInterval");
  await app.navigate(`${path}?month=2024-02&date=2024-02-02&clock=yes`); await app.settle();
  const clock = timers.mock.calls.find(call => call[1] === 15000)![0] as () => void; const slot = handler(app.element(".booking-slot-list button")); const zone = app.element('[aria-label="Booking time zone"]');
  await act(async () => { zone.focus(); now += 60000; slot(); clock(); }); await app.settle(); expect(document.querySelector(".booking-selection-note")).toBeNull(); expect(document.activeElement).toBe(zone);
  await app.navigate("/app/scheduling"); const before = router.state.location.key; await act(async () => clock()); expect(router.state.location.key).toBe(before); expect(clear).toHaveBeenCalled();
});
