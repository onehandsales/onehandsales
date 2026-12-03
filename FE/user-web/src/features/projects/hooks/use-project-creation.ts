import { useEffect, useRef, useState, type SetStateAction } from "react";
import type { useProjectEntry } from "./use-project-entry";
import { useProjects } from "./use-projects";
import type { Project, ProjectDraft } from "../model/project-types";
import { projectDraftIssue } from "../model/project-types";
// 기능 : 생성 방문의 초안·제출 ID를 소유하며 실제 이탈 직후 이전 저장과 완료 이동을 차단한다.
export function useProjectCreation(initial: ProjectDraft, onCreated: (project: Project) => void, entry: ReturnType<typeof useProjectEntry>) {
  const { store, scope } = useProjects(); const [draft, updateDraft] = useState(initial); const [pending, setPending] = useState(false); const [error, setError] = useState(""); const request = useRef<AbortController | null>(null); const [submissionId] = useState(() => crypto.randomUUID());
  // 기능 : 폼이 제거되면 자체 요청과 제출 잠금을 정리한다.
  useEffect(function bindRequest() { return function dispose() { request.current?.abort(); request.current = null; }; }, []);
  // 기능 : 성공한 현재 제출만 실제 목적지로 넘기고 재시도 동안 오류 영역의 위치를 유지한다.
  async function submit() { if (!entry.isCurrent() || request.current) return; const issue = projectDraftIssue(draft); if (issue) { setError(issue.message); return; } const controller = new AbortController(); const signal = AbortSignal.any([controller.signal, entry.lifetime.controller.signal]); request.current = controller; setPending(true); setError(""); try { const project = await store.create(scope, draft, submissionId, signal); if (!signal.aborted && request.current === controller && entry.isCurrent()) onCreated(project); } catch (reason) { if (!signal.aborted && entry.isCurrent() && !(reason instanceof DOMException && reason.name === "AbortError")) setError(reason instanceof Error ? reason.message : "Unable to create project."); } finally { if (request.current === controller) { request.current = null; if (entry.isCurrent()) setPending(false); } } }
  // 기능 : 현재 방문의 입력만 반영하고 진행 중 제출 snapshot을 바꾸지 않는다.
  function setDraft(value: SetStateAction<ProjectDraft>) { if (entry.isCurrent() && !request.current) updateDraft(value); }
  // 기능 : 명시적인 닫기에서 렌더 정리 전에 저장을 취소한다.
  function cancel() { if (!entry.isCurrent()) return; request.current?.abort(); request.current = null; setPending(false); }
  return { draft, setDraft, pending, error, submit, cancel };
}
