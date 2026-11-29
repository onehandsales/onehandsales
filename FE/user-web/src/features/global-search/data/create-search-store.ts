import { PreviewError, type PreviewRuntime, type PreviewScope } from "@/features/preview";
import { normalizeSearch, searchIdentity, type SearchItem, type SearchSource, type SearchKind } from "../model/search-types";

// 기능 : 업무 원본을 변경하지 않고 접근 가능한 검색과 사용자별 최근 조회 참조만 관리한다.
export function createSearchStore(runtime: PreviewRuntime, sources: SearchSource[]) {
  let version = 0; let previous = runtime.getSnapshot();
  const listeners = new Set<() => void>(); const recent = new Map<string, string[]>(); const visits = new Map<string, string>();
  // 기능 : 조회 캐시를 갱신할 버전을 발행한다.
  function publish() { version++; listeners.forEach(listener => listener()); }
  // 기능 : 현재 사용자·작업공간을 벗어난 응답과 기록을 거부한다.
  function assertScope(scope: PreviewScope) { const current = runtime.getSnapshot(); if (current.revision !== scope.revision || current.session?.id !== scope.actorId || current.workspaceId !== scope.workspaceId) throw new DOMException("Search scope changed", "AbortError"); }
  // 기능 : 업무 변경과 문맥 변경을 구독하고 로그아웃·Reset에서는 최근 조회를 폐기한다.
  function connect() { const cleanups = sources.map(source => source.subscribe(publish)); cleanups.push(runtime.subscribe(() => { const current = runtime.getSnapshot(); if (!current.session || current.resetGeneration !== previous.resetGeneration) { recent.clear(); visits.clear(); } previous = current; publish(); })); return () => cleanups.forEach(cleanup => cleanup()); }
  // 기능 : 거부된 도메인은 제외하되 읽기 실패를 빈 목록으로 감추지 않는다.
  async function catalog(scope: PreviewScope, signal: AbortSignal) {
    assertScope(scope); const expected = version;
    const results = await Promise.allSettled(sources.map(source => source.read(scope, signal)));
    signal.throwIfAborted(); assertScope(scope);
    if (version !== expected) throw new DOMException("Search source changed", "AbortError");
    const items: SearchItem[] = []; let denied = 0;
    for (const result of results) { if (result.status === "fulfilled") items.push(...result.value); else if (result.reason instanceof PreviewError && result.reason.kind === "denied") denied++; else throw result.reason; }
    if (denied === sources.length) throw new PreviewError("denied", "Search is unavailable in this access scope.");
    return [...new Map(items.map(item => [searchIdentity(item), item])).values()];
  }
  // 기능 : 입력 검색과 최근 조회를 구분하고 최신 원본 표시값만 반환한다.
  async function read(scope: PreviewScope, input: string, signal: AbortSignal) {
    const items = await catalog(scope, signal); const query = normalizeSearch(input);
    if (query) return items.filter(item => normalizeSearch(`${item.title} ${item.relation} ${item.terms}`).includes(query)).sort((a, b) => searchIdentity(a).localeCompare(searchIdentity(b), "en"));
    const ids = recent.get(`${scope.actorId}:${scope.workspaceId}`) ?? [];
    return ids.flatMap(id => { const item = items.find(row => searchIdentity(row) === id); return item ? [item] : []; });
  }
  // 기능 : 실제 상세 성공 신호를 이력 진입별 한 번만 기록하고 업무 활동과 분리한다.
  function viewed(scope: PreviewScope, kind: SearchKind, id: string, entry: string) { assertScope(scope); const key = `${scope.actorId}:${scope.workspaceId}`; const identity = searchIdentity({ kind, id }); if (visits.get(key) === `${identity}:${entry}`) return; visits.set(key, `${identity}:${entry}`); recent.set(key, [identity, ...(recent.get(key) ?? []).filter(value => value !== identity)].slice(0, 20)); publish(); }
  return { connect, read, catalog, viewed, getSnapshot: () => version, subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; } };
}
export type SearchStore = ReturnType<typeof createSearchStore>;
