import { describe, expect, it } from "vitest";
import { createPreviewRuntime } from "@/mocks/create-preview-runtime";
import { searchOrigin } from "./search-return";

describe("G71 search return validation", () => {
  const runtime = createPreviewRuntime(); runtime.setSession("preview-a");
  const state = runtime.getSnapshot();
  const origin = { documentId: "document", revision: state.revision, actorId: state.session!.id, workspaceId: state.workspaceId!, pathname: "/APP/projects/Mixed%3AID", search: "?keep=Case%2FValue", hash: "#Anchor", state: { nested: { source: true } } };
  it("preserves ID encoding, case, query, hash and nested state", () => {
    expect(searchOrigin(origin, state, "document")).toEqual(origin);
    expect(searchOrigin({ ...origin, pathname: "/APP/" }, state, "document")?.pathname).toBe("/app");
  });
  it("rejects external, similar-prefix, traversal and malformed paths", () => {
    for (const pathname of ["https://example.com/app", "//example.com/app", "/application", "/app/../support", "/app/%2e%2e/support", "/app/a/../b", "/app/\\other", "/app/%", "/app/?create=task", "/app/ x"]) expect(searchOrigin({ ...origin, pathname }, state, "document")).toBeNull();
    for (const value of [null, "constructor", {}, { ...origin, search: "create=task" }, { ...origin, hash: "anchor" }]) expect(searchOrigin(value, state, "document")).toBeNull();
  });
  it("rejects prior document, actor, workspace and Reset revisions", () => {
    for (const change of [{ documentId: "new" }, { revision: state.revision + 1 }, { actorId: "other" }, { workspaceId: "other" }]) expect(searchOrigin({ ...origin, ...change }, state, "document")).toBeNull();
  });
});
