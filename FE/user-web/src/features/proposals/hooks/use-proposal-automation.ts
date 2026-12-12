import { useLocale } from "@/lib/i18n/use-locale";
import { useRef, useState } from "react";
import { automationIssue, initialAutomation, type AutomationInput, type AutomationSettings, type ProposalAutomation } from "../model/proposal-automation";
import { useProposalAutomation } from "./use-automation-query";
import { useAutomationSave } from "./use-automation-save";

// 기능 : 마지막 전체 입력·첫 제출 의도·확정 규칙 ID를 분리하여 재시도는 같은 결과만 조회한다.
export function useAutomationRule(id: string, readOnly: boolean, screen: AbortSignal) {
  const { t } = useLocale();
  const query = useProposalAutomation(id); const save = useAutomationSave(screen);
  const [draft, setDraft] = useState(() => ({ ...initialAutomation(), header: t({ key: "proposalDelivery.defaultRuleHeader" }), message: t({ key: "proposalDelivery.defaultRuleMessage" }) })); const latest = useRef(draft);
  const attempt = useRef<{ id: string; input: AutomationInput } | null>(null);
  const receipt = useRef<ProposalAutomation | null>(null); const [committed, setCommitted] = useState(false);
  const generation = useRef(0); const renderedGeneration = generation.current;
  const [locked, setLocked] = useState(false); const [field, setField] = useState<keyof AutomationInput | null>(null);
  const editable = query.editable && !readOnly;
  // 기능 : 입력은 현재 조회에서만 받고 연속 변경은 직전 전체 입력에 합친다.
  function change(patch: Partial<AutomationInput>) { if (renderedGeneration !== generation.current || !save.current() || save.busy() || attempt.current || !editable || !query.isCurrent() || query.isError) return; latest.current = { ...latest.current, ...patch }; setDraft(latest.current); setField(null); save.issue(""); }
  // 기능 : 실패한 미확정 의도만 폐기하고 저장이 확정된 규칙은 다시 작성하지 않는다.
  function edit() { if (renderedGeneration !== generation.current || !save.current() || save.busy() || receipt.current || !query.isCurrent() || query.isError || !editable) return false; generation.current++; attempt.current = null; setLocked(false); setField(null); save.issue(""); return true; }
  // 기능 : 유효 제출을 동기 고정하고 저장 성공 후에는 같은 규칙 ID 검증만 재시도한다.
  async function submit() {
    if (renderedGeneration !== generation.current || !save.current() || save.busy() || save.composition.blocked()) return;
    if (!receipt.current && (!editable || !query.isCurrent() || query.isError)) return;
    if (!attempt.current) {
      const input = { ...latest.current }; const issue = automationIssue(input);
      const unavailable = !!input.eventTypeId && !query.data?.events.some(row => row.id === input.eventTypeId && row.available);
      if (issue || unavailable) { setField(!input.eventTypeId || unavailable ? 'eventTypeId' : !input.header.trim() || Array.from(input.header).length > 175 ? 'header' : 'message'); save.issue(issue || 'This event type is unavailable. Select an available type.'); return; }
      generation.current++; attempt.current = { id: crypto.randomUUID(), input }; setLocked(true);
    }
    const intent = attempt.current;
    // 기능 : 저장 응답을 먼저 보존하고 후속 검증 실패는 동일 ID 조회로만 복구한다.
    async function persist(signal: AbortSignal) {
      if (!receipt.current) { receipt.current = await query.store.create(query.scope, id, intent.input, intent.id, signal); if (save.current()) setCommitted(true); }
      signal.throwIfAborted(); const saved = query.store.current(query.scope, id).rules.find(rule => rule.id === receipt.current!.id);
      if (!saved || saved.eventTypeId !== intent.input.eventTypeId || saved.message !== intent.input.message || saved.header !== intent.input.header) throw new Error('Automation saved. Unable to verify its saved ID; retry the lookup.');
      return saved;
    }
    return save.run(persist);
  }
  return { query, save, draft, change, edit, editable, submit, locked, committed, field };
}
// 기능 : 상위 리마인더 초안·기준 revision·확정 결과를 하위 규칙 저장과 분리한다.
export function useAutomationReminder(id: string, readOnly: boolean) {
  const query = useProposalAutomation(id); const save = useAutomationSave();
  const [draft, setDraft] = useState<{ reminder: boolean; revision: number } | null>(null); const latest = useRef(draft);
  const attempt = useRef<{ id: string; reminder: boolean; revision: number } | null>(null);
  const receipt = useRef<AutomationSettings | null>(null); const [committed, setCommitted] = useState(false);
  const settings = query.prepared?.settings; const editable = query.editable && !readOnly;
  // 기능 : 최초 변경 revision을 유지하며 연속 체크와 즉시 제출에 마지막 선택을 전달한다.
  function change(reminder: boolean) { if (!save.current() || save.busy() || attempt.current || !editable || !settings || !query.isCurrent() || query.isError) return; latest.current = { reminder, revision: latest.current?.revision ?? settings.revision }; setDraft(latest.current); }
  // 기능 : 실패는 최초 입력을 재시도하고 확정 뒤 검증 실패는 다시 저장하지 않는다.
  async function submit() {
    if (!save.current() || save.busy() || save.composition.blocked()) return;
    if (!receipt.current && (!settings || !editable || !query.isCurrent() || query.isError)) return;
    attempt.current ??= { id: crypto.randomUUID(), reminder: latest.current?.reminder ?? settings!.reminder, revision: latest.current?.revision ?? settings!.revision };
    const input = attempt.current;
    // 기능 : 상위 저장 확정값과 현재 조회를 비교하되 재조회 오류에서 재저장하지 않는다.
    async function persist(signal: AbortSignal) {
      if (!receipt.current) { receipt.current = await query.store.saveReminder(query.scope, id, input.revision, input.reminder, input.id, signal); if (save.current()) setCommitted(true); }
      signal.throwIfAborted(); const current = query.store.current(query.scope, id);
      if (current.reminder !== receipt.current.reminder) throw new Error('Settings saved, but the current setting changed. Close and reopen to inspect it.');
      return receipt.current;
    }
    return save.run(persist);
  }
  return { query, settings, save, editable, committed, reminder: draft?.reminder ?? settings?.reminder ?? true, change, submit };
}
