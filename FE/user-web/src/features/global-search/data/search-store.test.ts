import { describe, expect, it } from "vitest";
import { createPreviewRuntime } from "@/mocks/create-preview-runtime";
import { PreviewError } from "@/features/preview";
import { createSearchStore } from "./create-search-store";
import type { SearchItem } from "../model/search-types";

// 기능 : 업무 원본과 동일 ID의 검색 참조를 분리해 변경·권한·수명을 검증한다.
function setup() {
  const runtime = createPreviewRuntime(); runtime.setSession("preview-a"); let denied = false; let failed = false;
  const rows: SearchItem[] = ["Invoice", "Project"].map(kind => ({ kind: kind as SearchItem["kind"], id: "same-id", title: "동명 Rebranding", relation: "Doe Company", detail: "Drafted", path: "/app/projects/same-id", terms: "1001" }));
  const store = createSearchStore(runtime, [{ subscribe: () => () => {}, read: async () => { if (denied) throw new PreviewError("denied", "Access removed"); if (failed) throw new Error("Read failed"); return rows; } }]); const disconnect = store.connect();
  // 기능 : 실행 시점의 사용자·작업공간 문맥을 구한다.
  function scope() { const s = runtime.getSnapshot(); return { actorId: s.session!.id, workspaceId: s.workspaceId!, revision: s.revision }; }
  return { runtime, store, rows, scope, disconnect, deny: () => { denied = true; }, fail: (value: boolean) => { failed = value; } };
}
describe("G71 search references", () => {
  it("limits recent references, isolates workspaces, rejects old success and clears Reset", async () => {
    const s = setup(); const initial = s.scope();
    for (let index = 0; index < 22; index++) { const row = { ...s.rows[0]!, id: `id-${index}` }; s.rows.push(row); s.store.viewed(initial, row.kind, row.id, `entry-${index}`); }
    const recent = await s.store.read(initial, "", new AbortController().signal); expect(recent).toHaveLength(20); expect(recent[0]?.id).toBe("id-21");
    const version = s.store.getSnapshot(); s.store.viewed(initial, "Invoice", "id-21", "entry-21"); expect(s.store.getSnapshot()).toBe(version);
    s.runtime.setWorkspace("studio-a-two"); expect(await s.store.read(s.scope(), "", new AbortController().signal)).toEqual([]);
    expect(() => s.store.viewed(initial, "Invoice", "id-0", "late")).toThrow("scope changed");
    s.runtime.setWorkspace("studio-a"); expect(await s.store.read(s.scope(), "", new AbortController().signal)).toHaveLength(20);
    s.runtime.reset(); s.runtime.setSession("preview-a"); expect(await s.store.read(s.scope(), "", new AbortController().signal)).toEqual([]); s.disconnect();
  });
  it("rejects a late response after workspace change and an aborted query", async () => {
    const runtime = createPreviewRuntime(); runtime.setSession("preview-a"); const initial = runtime.getSnapshot(); const scope = { actorId: initial.session!.id, workspaceId: initial.workspaceId!, revision: initial.revision };
    let resolve: (rows: SearchItem[]) => void = () => {}; const store = createSearchStore(runtime, [{ subscribe: () => () => {}, read: () => new Promise<SearchItem[]>(done => { resolve = done; }) }]); const disconnect = store.connect(); const abort = new AbortController(); const request = store.read(scope, "", abort.signal); const rejected = expect(request).rejects.toMatchObject({ name: "AbortError" }); runtime.setSession("preview-b"); resolve([]); await rejected;
    const current = runtime.getSnapshot(); const next = store.read({ actorId: current.session!.id, workspaceId: current.workspaceId!, revision: current.revision }, "", abort.signal); const cancelled = expect(next).rejects.toMatchObject({ name: "AbortError" }); abort.abort(); resolve([]); await cancelled; disconnect();
  });
  it("distinguishes types and number/relationship matching without creating recent visits", async () => { const s = setup(); expect(await s.store.read(s.scope(), " ＲＥＢＲＡＮＤＩＮＧ ", new AbortController().signal)).toHaveLength(2); expect(await s.store.read(s.scope(), "1001", new AbortController().signal)).toHaveLength(2); expect(await s.store.read(s.scope(), "Doe", new AbortController().signal)).toHaveLength(2); expect(await s.store.read(s.scope(), "", new AbortController().signal)).toEqual([]); s.disconnect(); });
  it("records successful visits once per entry, refreshes display and hides deleted references", async () => { const s = setup(); const scope = s.scope(); s.store.viewed(scope, "Project", "same-id", "a"); s.store.viewed(scope, "Invoice", "same-id", "b"); s.store.viewed(scope, "Invoice", "same-id", "b"); expect((await s.store.read(scope, "", new AbortController().signal)).map(r => r.kind)).toEqual(["Invoice", "Project"]); s.store.viewed(scope, "Project", "same-id", "a"); s.rows[1]!.title = "Changed title"; expect((await s.store.read(scope, "", new AbortController().signal))[0]!.title).toBe("Changed title"); s.rows.splice(1, 1); expect(await s.store.read(scope, "", new AbortController().signal)).toHaveLength(1); s.deny(); await expect(s.store.read(scope, "", new AbortController().signal)).rejects.toMatchObject({ kind: "denied" }); s.disconnect(); });
  it("keeps read failure distinct and discards previous identity and logout lifetime", async () => { const s = setup(); const scope = s.scope(); s.store.viewed(scope, "Project", "same-id", "a"); s.fail(true); await expect(s.store.read(scope, "", new AbortController().signal)).rejects.toThrow("Read failed"); s.fail(false); expect(await s.store.read(scope, "", new AbortController().signal)).toHaveLength(1); s.runtime.setSession("preview-b"); await expect(s.store.read(scope, "", new AbortController().signal)).rejects.toMatchObject({ name: "AbortError" }); expect(await s.store.read(s.scope(), "", new AbortController().signal)).toEqual([]); s.runtime.setSession(null); s.runtime.setSession("preview-a"); expect(await s.store.read(s.scope(), "", new AbortController().signal)).toEqual([]); s.disconnect(); });
});
