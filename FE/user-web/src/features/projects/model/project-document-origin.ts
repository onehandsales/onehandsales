type ProjectDocumentOrigin = {
  actorId: string; workspaceId: string; projectId: string;
  pathname: string; search: string; hash: string; state: unknown;
};

// 기능 : 현재 사용자·작업공간·프로젝트에서 시작한 문서만 원래 프로젝트 방문으로 복귀시킨다.
export function readProjectDocumentOrigin(state: unknown, scope: { actorId: string; workspaceId: string }, projectId: string): ProjectDocumentOrigin | null {
  if (!state || typeof state !== "object" || !("projectDocumentOrigin" in state)) return null;
  const origin = state.projectDocumentOrigin;
  if (!origin || typeof origin !== "object") return null;
  const value = origin as Partial<ProjectDocumentOrigin>;
  if (value.actorId !== scope.actorId || value.workspaceId !== scope.workspaceId || value.projectId !== projectId || typeof value.pathname !== "string") return null;
  const match = /^\/app\/projects\/([^/]+)\/?$/i.exec(value.pathname);
  try { if (!match || decodeURIComponent(match[1]!) !== projectId) return null; } catch { return null; }
  if (typeof value.search !== "string" || (value.search !== "" && !value.search.startsWith("?")) || typeof value.hash !== "string" || (value.hash !== "" && !value.hash.startsWith("#"))) return null;
  return { actorId: value.actorId, workspaceId: value.workspaceId, projectId, pathname: value.pathname, search: value.search, hash: value.hash, state: value.state };
}
