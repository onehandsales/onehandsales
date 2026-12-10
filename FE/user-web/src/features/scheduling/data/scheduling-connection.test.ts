import { describe, expect, it } from "vitest";
import { schedulingSetup, schedulingSignal as signal } from "./scheduling-test-setup";
const input = { provider: "google", accountId: "sample-primary", consent: true } as const;
describe("G49 local calendar connections", () => {
  it("creates one connection for concurrent retries and preserves IDs on reconnection", async () => {
    const { store, scope } = schedulingSetup(); const [a, b] = await Promise.all([store.linkCalendar(scope, input, "one", signal()), store.linkCalendar(scope, input, "one", signal())]);
    expect(a.id).toBe(b.id); expect((await store.read(scope, signal())).connections).toHaveLength(1);
    expect((await store.linkCalendar(scope, input, "reconnect", signal())).calendarId).toBe(a.calendarId);
    a.calendars[0]!.label = "changed copy"; expect((await store.read(scope, signal())).connections[0]!.calendars[0]!.label).not.toBe("changed copy");
  });
  it("keeps callback failure empty and binds retries to the original account", async () => {
    const { store, scope } = schedulingSetup(); store.setScenario("callback-error");
    await expect(store.linkCalendar(scope, input, "retry", signal())).rejects.toThrow("calendar connection failed"); expect((await store.read(scope, signal())).connections).toHaveLength(0);
    await expect(store.linkCalendar(scope, { ...input, accountId: "sample-secondary" }, "retry", signal())).rejects.toThrow("original");
    const result = await store.linkCalendar(scope, input, "retry", signal()); expect(result.accountId).toBe(input.accountId);
  });
  it("rejects missing consent and foreign calendar IDs without mutating the selected calendar", async () => {
    const { store, scope } = schedulingSetup(); await expect(store.linkCalendar(scope, { ...input, consent: false }, "none", signal())).rejects.toThrow("Give permission");
    const row = await store.linkCalendar(scope, input, "one", signal()); const other = await store.linkCalendar(scope, { ...input, accountId: "sample-secondary" }, "none", signal());
    await expect(store.selectCalendar(scope, row.id, other.calendarId, signal())).rejects.toThrow("unavailable");
    const selected = await store.selectCalendar(scope, row.id, row.calendars[1]!.id, signal()); expect((await store.selectCalendar(scope, row.id, selected.calendarId, signal())).calendarId).toBe(selected.calendarId);
  });
  it("cancels a pending connection and discards stale scope results", async () => {
    const { store, scope, runtime } = schedulingSetup(); const controller = new AbortController(); const promise = store.linkCalendar(scope, input, "cancel", controller.signal); controller.abort(); await expect(promise).rejects.toMatchObject({ name: "AbortError" });
    const late = store.linkCalendar(scope, input, "late", signal()); runtime.setSession("preview-b"); await expect(late).rejects.toMatchObject({ name: "AbortError" }); runtime.setSession("preview-a"); const current = { ...scope, revision: runtime.getSnapshot().revision }; expect((await store.read(current, signal())).connections).toHaveLength(0);
  });
  it("preserves saved data through logout and restricts denied scope", async () => {
    const { store, scope, runtime } = schedulingSetup(); const row = await store.linkCalendar(scope, input, "one", signal()); runtime.setSession(null); runtime.setSession("preview-a"); const current = { ...scope, revision: runtime.getSnapshot().revision }; expect((await store.read(current, signal())).connections[0]!.id).toBe(row.id); store.setScenario("denied"); await expect(store.read(current, signal())).rejects.toThrow("unavailable");
  });
  it("isolates workspaces and rejects member writes while preserving owner connections", async () => {
    const { store, scope, runtime } = schedulingSetup(); const row = await store.linkCalendar(scope, input, "one", signal());
    const session = runtime.getSnapshot().session!; const second = session.workspaces.find(value => value.id !== scope.workspaceId)!; runtime.setWorkspace(second.id);
    expect((await store.read({ ...scope, workspaceId: second.id, revision: runtime.getSnapshot().revision }, signal())).connections).toHaveLength(0);
    runtime.setWorkspace(scope.workspaceId); runtime.openSession({ ...session, role: "member", memberships: undefined });
    const memberScope = { ...scope, revision: runtime.getSnapshot().revision }; await expect(store.linkCalendar(memberScope, input, "denied", signal())).rejects.toThrow("owner"); expect((await store.read(memberScope, signal())).connections[0]!.id).toBe(row.id);
  });
});
