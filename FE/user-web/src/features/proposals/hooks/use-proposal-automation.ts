import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { usePreviewEnvironment } from "@/features/preview";
import { useAutomationStore } from "../data/proposal-automation-context";
import { automationIssue, initialAutomation, type AutomationInput } from "../model/proposal-automation";

// 기능 : 문서별 조회와 실행 문맥을 격리하며 이전 문서 결과를 placeholder로 남기지 않는다.
export function useProposalAutomation(id: string) {
  const { state: preview } = usePreviewEnvironment(); const { store, state } = useAutomationStore();
  if (!preview.session || !preview.workspaceId) throw new Error("Automation workspace required");
  const scope = { actorId: preview.session.id, workspaceId: preview.workspaceId, revision: preview.revision };
  const query = useQuery({ queryKey: ["proposal-automation", scope.actorId, scope.workspaceId, scope.revision, id, state.scenario, state.accessRevision, state.version], queryFn: ({ signal }) => store.read(scope, id, signal), retry: false, gcTime: 0 });
  return { ...query, store, scope, state, editable: preview.session.role === "owner" && state.scenario !== "denied" };
}
// 기능 : 저장 중복·취소·IME 및 실패 재시도의 최초 입력/의도를 hook에서 소유한다.
export function useAutomationSave() {
  const request = useRef<AbortController | null>(null); const composing = useRef(false);
  const [pending, setPending] = useState(false); const [error, setError] = useState("");
  const attempt = useRef<{ id: string; input: AutomationInput } | null>(null); const [locked, setLocked] = useState(false);
  // 기능 : 화면 이탈 시 진행 요청과 늦은 성공 표시를 폐기한다.
  useEffect(function lifetime() { return function cleanup() { request.current?.abort(); }; }, []);
  // 기능 : 조합 중 제출과 동기 중복 클릭을 막고 오류를 초안에 남긴다.
  async function run<T>(operation: (signal: AbortSignal) => Promise<T>): Promise<T | undefined> {
    if (request.current || composing.current) return;
    const controller = new AbortController(); request.current = controller; setPending(true); setError("");
    try { const result = await operation(controller.signal); if (!controller.signal.aborted) return result; }
    catch (reason) { if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Unable to save automation."); }
    finally { if (request.current === controller) { request.current = null; if (!controller.signal.aborted) setPending(false); } }
  }
  // 기능 : 첫 저장의 유효 입력을 고정하며 실패 후 재시도에서 그대로 재사용한다.
  function prepare(input: AutomationInput) {
    if (composing.current) return null;
    if (attempt.current) return attempt.current;
    const issue = automationIssue(input); if (issue) { setError(issue); return null; }
    attempt.current = { id: crypto.randomUUID(), input: { ...input } }; setLocked(true); return attempt.current;
  }
  // 기능 : 사용자가 입력 수정을 선택하면 실패한 의도를 명시적으로 끝낸다.
  function edit() { if (request.current) return; attempt.current = null; setLocked(false); setError(""); }
  return { run, prepare, edit, pending, error, locked, composing };
}

// 기능 : 규칙 입력 초안·검증·최초 재시도 snapshot·저장 결과 재조회를 한 hook에서 소유한다.
export function useAutomationRule(id: string, readOnly: boolean) {
  const query = useProposalAutomation(id); const save = useAutomationSave(); const [draft, setDraft] = useState(initialAutomation);
  const editable = query.editable && !readOnly;
  // 기능 : 동일 규칙 ID와 실제 저장 문구를 확인한 결과만 화면에 전달한다.
  async function submit() {
    if (!editable || query.isError) return;
    const attempt = save.prepare(draft); if (!attempt) return;
    return save.run(async signal => {
      const receipt = await query.store.create(query.scope, id, attempt.input, attempt.id, signal);
      const saved = query.store.current(query.scope, id).rules.find(rule => rule.id === receipt.id);
      if (!saved || saved.eventTypeId !== attempt.input.eventTypeId || saved.message !== attempt.input.message || saved.header !== attempt.input.header) throw new Error("Saved automation could not be verified. Retry the original save.");
      return saved;
    });
  }
  return { query, save, draft, setDraft, editable, submit };
}
// 기능 : 상위 리마인더 초안과 실패 재시도 값을 하위 규칙 저장으로부터 독립시킨다.
export function useAutomationReminder(id: string, readOnly: boolean) {
  const query = useProposalAutomation(id); const save = useAutomationSave();
  const [draft, setDraft] = useState<{ reminder: boolean; revision: number } | null>(null);
  const attempt = useRef<{ id: string; reminder: boolean; revision: number } | null>(null);
  const settings = query.data?.settings; const editable = query.editable && !readOnly;
  // 기능 : 첫 변경의 기준 revision과 입력을 보존하고 같은 값 선택으로 초기화하지 않는다.
  function change(reminder: boolean) { if (settings && !save.pending && !save.error) setDraft({ reminder, revision: draft?.revision ?? settings.revision }); }
  // 기능 : 실패 전 입력을 고정하여 상위 저장 재시도에서 변경된 조회값이 섞이지 않게 한다.
  async function submit() {
    if (!settings || !editable || save.composing.current) return;
    attempt.current ??= { id: crypto.randomUUID(), reminder: draft?.reminder ?? settings.reminder, revision: draft?.revision ?? settings.revision };
    const input = attempt.current;
    return save.run(async signal => {
      const saved = await query.store.saveReminder(query.scope, id, input.revision, input.reminder, input.id, signal);
      if (query.store.current(query.scope, id).reminder !== saved.reminder) throw new Error("Saved settings could not be verified. Retry the original save.");
      return saved;
    });
  }
  return { query, settings, save, editable, reminder: draft?.reminder ?? settings?.reminder ?? true, change, submit };
}
