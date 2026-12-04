import { useContext, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { usePreviewEnvironment } from "@/features/preview";
import { useProjectStore } from "../data/project-context";
import { ProjectEntryContext } from "../model/project-entry-context";
import { readProjectView } from "../model/project-view";

// 기능 : 연속 검색의 자체 URL 반영은 합치고 외부 방문·실행 범위가 바뀐 입력은 즉시 거부한다.
export function useProjectDirectory() {
  const location = useLocation(); const navigate = useNavigate(); const source = useContext(ProjectEntryContext);
  if (!source) throw new Error("Project entry source is required.");
  const { state: preview, runtime } = usePreviewEnvironment(); const { state, store } = useProjectStore();
  const previous = useRef<Cursor | null>(null); const mounted = useRef(true);
  const [epoch, restart] = useReducer((value: number) => value + 1, 0);
  type Cursor = { key: string; revision: number; scenario: number; epoch: number; params: URLSearchParams; active: boolean; writing: boolean; composing: boolean };
  // 기능 : 자체 URL 반영은 입력 수명을 이어받고 새로운 방문은 별도 cursor로 시작한다.
  const cursor = useMemo(function resolveCursor() {
    const old = previous.current;
    const next = old?.active && old.epoch === epoch && old.key === location.key && old.revision === preview.revision && old.scenario === state.contextRevision ? old : { key: location.key, revision: preview.revision, scenario: state.contextRevision, epoch, params: new URLSearchParams(location.search), active: true, writing: false, composing: false };
    previous.current = next; return next;
  }, [location.key, location.search, preview.revision, state.contextRevision, epoch]);
  const [draft, setDraft] = useState<{ cursor: Cursor; value: string } | null>(null);
  // 기능 : StrictMode 재설정은 허용하고 실제 화면 이탈 후 이벤트는 거부한다.
  useEffect(function bindMount() { mounted.current = true; return function cleanup() { mounted.current = false; }; }, []);
  // 기능 : 실제 라우터가 외부로 이동하면 렌더 정리보다 먼저 이전 입력 수명을 닫는다.
  useEffect(function watchDirectory() {
    // 기능 : 자체 조회 URL 변경을 제외한 방문 변경은 돌아오더라도 이전 이벤트로 사용할 수 없게 한다.
    function invalidate() { if (cursor.writing) return; if (source!.getKey() !== cursor.key) cursor.active = false; else if (!cursor.active) restart(); }
    const release = source!.subscribe(invalidate); invalidate(); return release;
  }, [source, cursor]);
  // 기능 : 현재 방문과 사용자·조회 시나리오에서 발생한 조작만 허용한다.
  function isCurrent() { return mounted.current && cursor.active && source!.getKey() === cursor.key && runtime.getSnapshot().revision === cursor.revision && store.getSnapshot().contextRevision === cursor.scenario; }
  // 기능 : 마지막 확정 조건에 다음 변경을 합치고 외부 query·hash·state를 유지한다.
  function update(values: Record<string, string>, replace = false) {
    if (!isCurrent()) return;
    if ("q" in values) setDraft({ cursor, value: values.q });
    else { cursor.composing = false; setDraft(null); }
    const next = new URLSearchParams(cursor.params);
    for (const [key, value] of Object.entries(values)) { if (value) next.set(key, value); else next.delete(key); }
    if (next.toString() === cursor.params.toString()) return;
    const preserved = { ...location.state }; delete preserved.createdProjectId; delete preserved.createdStage;
    cursor.params = next; cursor.writing = true;
    try { void navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { replace, preventScrollReset: true, state: preserved }); cursor.key = source!.getKey(); }
    finally { cursor.writing = false; }
  }
  // 기능 : 조합 초안은 화면에만 두고 일반 입력은 기존 즉시 검색 계약으로 반영한다.
  function change(value: string) { if (!isCurrent()) return; setDraft({ cursor, value }); if (!cursor.composing) update({ q: value }, true); }
  // 기능 : 현재 입력의 조합 시작을 기억한다.
  function start() { if (isCurrent()) cursor.composing = true; }
  // 기능 : 같은 방문의 마지막 조합 값만 확정하고 뒤따르는 일반 입력과 합친다.
  function finish(value: string) { if (!isCurrent() || !cursor.composing) return; cursor.composing = false; setDraft({ cursor, value }); update({ q: value }, true); }
  // 기능 : 연속 보기 선택도 마지막 확정 조건을 기준으로 판단한다.
  function view(value: "board" | "list") { if (readProjectView(cursor.params).view !== value) update({ view: value }); }
  // 기능 : 연속 정렬 클릭은 마지막 방향을 기준으로 전환한다.
  function sort(key: "title" | "start") { const options = readProjectView(cursor.params); update({ sort: key, dir: options.sort === key && options.direction === "asc" ? "desc" : "asc" }); }
  return { isCurrent, update, change, start, finish, view, sort, scopeKey: `${preview.revision}:${state.contextRevision}`, value: draft?.cursor === cursor ? draft.value : new URLSearchParams(location.search).get("q") ?? "" };
}
