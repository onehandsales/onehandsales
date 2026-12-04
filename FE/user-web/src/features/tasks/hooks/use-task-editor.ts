import { useEffect, useRef, useState } from "react";
import { useTasks } from "./use-tasks";
import { useTaskEntry } from "./use-task-entry";
import { useTaskComposition } from "./use-task-composition";
import type { Task, TaskDraft } from "../model/task-types";
// 기능 : 패널의 필드 snapshot과 저장 원본을 분리하고 현재 방문에서만 저장·재시도를 허용한다.
export function useTaskEditor(initial: TaskDraft, existing: Task | null, onCreated: (task: Task) => void) {
  const query = useTasks(); const entry = useTaskEntry(); const composition = useTaskComposition(entry.key, entry.isCurrent);
  const [draft, setDraft] = useState<TaskDraft>(initial); const draftRef = useRef(initial); const saved = useRef(existing);
  const [pending, setPending] = useState(false); const [error, setError] = useState(""); const request = useRef<AbortController | null>(null); const submissionId = useRef(crypto.randomUUID());
  const failure = useRef<object | null>(null); const renderedFailure = failure.current;
  const errorFocus = useRef<Element | null>(null);
  // 기능 : 현재 방문의 입력만 초안에 반영하며 진행 중 snapshot을 변경하지 않는다.
  function change<K extends keyof TaskDraft>(key: K, value: TaskDraft[K]) {
    if (!entry.isCurrent() || request.current) return draftRef.current;
    if (failure.current) failure.current = {};
    const next = { ...draftRef.current, [key]: value }; if (key === "projectId") next.assigneeId = null;
    draftRef.current = next; setDraft(next); return next;
  }
  // 기능 : 한 번의 필드 확정만 실행하고 첫 저장은 같은 방문의 실제 작업 ID로 인계한다.
  async function commit(input = draftRef.current, force = false) {
    if (!entry.isCurrent() || request.current || composition.blocked()) return;
    if (saved.current && (["title", "projectId", "status", "assigneeId", "dueDate", "description"] as const).every(key => input[key] === saved.current![key])) return;
    if (!force && !saved.current && (!input.title.trim() || !input.projectId)) return;
    const controller = new AbortController(); const signal = AbortSignal.any([controller.signal, entry.signal()]); const focusOrigin = document.activeElement; request.current = controller; failure.current = null; setPending(true); setError("");
    try {
      const result = saved.current ? await query.store.edit(query.scope, saved.current.id, saved.current.revision, input, signal) : await query.store.create(query.scope, input, submissionId.current, signal);
      if (signal.aborted || !entry.isCurrent() || request.current !== controller) return;
      const created = !saved.current; saved.current = result; draftRef.current = result; setDraft(result); if (created) onCreated(result);
    } catch (reason) { if (!signal.aborted && entry.isCurrent()) { failure.current = {}; errorFocus.current = focusOrigin; setError(reason instanceof Error ? reason.message : "Unable to save task."); } }
    finally { if (request.current === controller) { request.current = null; setPending(false); } }
  }
  // 기능 : 현재 요청을 취소하며 이미 저장된 필드와 재시도할 초안은 보존한다.
  function cancel() { if (!entry.isCurrent()) return; request.current?.abort(); request.current = null; failure.current = null; setPending(false); setError(""); }
  // 기능 : 현재 실패와 이후 편집 의도에 속한 제어만 재실행하거나 폐기한다.
  function hasCurrentFailure() { return entry.isCurrent() && !!renderedFailure && failure.current === renderedFailure && !request.current; }
  // 기능 : 이전 실패의 재시도가 새 입력이나 성공 원본을 저장하지 못하게 한다.
  function retry() { if (hasCurrentFailure()) void commit(undefined, true); }
  // 기능 : 명시적 재조회에서만 현재 저장값으로 충돌 초안을 교체한다.
  function reload() { if (!hasCurrentFailure() || !saved.current) return; const latest = query.store.current(query.scope, saved.current.id); if (!latest) { setError("This task is no longer available."); return; } cancel(); saved.current = latest; draftRef.current = latest; setDraft(latest); }
  useEffect(function bindLifetime() {
    failure.current = null; errorFocus.current = null; setPending(false); setError("");
    // 기능 : 요청과 입력 수명을 정리하되 StrictMode의 다음 실행을 허용한다.
    return function cleanup() { request.current?.abort(); request.current = null; };
  }, [entry.key]);
  return { draft, change, commit, cancel, retry, reload, hasCurrentFailure, pending, error, errorFocus: errorFocus.current, composition, entry };
}
