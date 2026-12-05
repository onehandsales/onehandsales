import { useLayoutEffect, useRef, type FormEvent, type KeyboardEvent } from "react";
import { ArrowRight } from "lucide-react";
import { useAutomationRule } from "../hooks/use-proposal-automation";
import { automationLength, type AutomationEvent } from "../model/proposal-automation";
import type { Proposal } from "../model/proposal-types";

// 기능 : 단일 자동화 모달 안에 규칙 입력을 표시하고 하위 저장 의도를 hook에 전달한다.
export function ProposalAutomationForm({ proposal, events, screen, onSaved }: { proposal: Proposal; events: AutomationEvent[]; screen: AbortSignal; onSaved: () => void }) {
  const editor = useAutomationRule(proposal.id, proposal.archivedAt !== null, screen);
  const { query, save, draft, change, editable } = editor;
  const options = query.prepared?.events ?? events; const unavailable = !!draft.eventTypeId && !options.some(row => row.id === draft.eventTypeId && row.available);
  const form = useRef<HTMLFormElement>(null); const owner = useRef<Element | null>(null); const status = useRef<HTMLDivElement>(null); const retryFocus = useRef(false);
  const ready = query.isCurrent() && !query.isError;
  // 기능 : 현재 폼이 소유한 제출 초점만 첫 오류나 저장 오류로 이동한다.
  useLayoutEffect(function focusResult() { if (!save.current()) return; const active = document.activeElement; if (owner.current && !save.pending) { const prior = owner.current; owner.current = null; if (save.error && (active === prior || active === document.body)) form.current?.querySelector<HTMLElement>('[aria-invalid="true"]:not(:disabled), #automation-rule-error')?.focus(); } if (retryFocus.current && !query.isFetching) { retryFocus.current = false; if (active === status.current) { if (query.isError) status.current?.querySelector('button')?.focus(); else form.current?.closest('dialog')?.querySelector<HTMLElement>('[data-dialog-heading]')?.focus(); } } });
  // 기능 : 현재 폼의 첫 제출만 전달하고 검증된 저장 결과에서만 창을 닫는다.
  async function submit(event: FormEvent) { event.preventDefault(); if (!save.current() || save.busy()) return; const active = document.activeElement; owner.current = form.current?.contains(active) ? active : null; if (await editor.submit()) onSaved(); }
  // 기능 : 현재 실패한 선택지 조회만 재시도하며 진행 상태에 소유 초점을 유지한다.
  function retry() { if (!save.current() || !query.isError || !query.isCurrent()) return; if (status.current?.contains(document.activeElement)) { retryFocus.current = true; status.current.focus(); } void query.retry(); }
  // 기능 : 조합 확정 키가 같은 처리 구간의 폼 제출로 이어지지 않게 막는다.
  function keyDown(event: KeyboardEvent) { if (event.key === "Enter" && (save.composition.blocked() || event.nativeEvent.isComposing || event.keyCode === 229)) { save.composition.confirm(); event.preventDefault(); } }
  return <>
    <p className="automation-description">This will only apply to this proposal. You may want to add a <span className="automation-global" title="Global automation is outside this local preview.">global automation</span> instead.</p>
    <form ref={form} aria-describedby={save.error ? "automation-rule-error" : undefined} onSubmit={event => void submit(event)} onCompositionStart={save.composition.start} onCompositionEnd={save.composition.end} onKeyDown={keyDown}>
      <fieldset disabled={!editable || !ready || editor.locked || save.pending}>
        <div className="automation-trigger"><label>Trigger<select value={draft.trigger} onChange={() => undefined}><option value="proposal-accepted">When this proposal is accepted</option></select></label><ArrowRight aria-hidden="true" size={18}/><label>Automatic Action<select value={draft.action} onChange={() => undefined}><option value="schedule-event">Schedule an event using Bonsai</option></select></label></div>
        <div className="automation-rule-fields"><div><label>Event Type<select aria-label="Automation Event Type" aria-invalid={editor.field === "eventTypeId" || undefined} aria-describedby={editor.field === "eventTypeId" ? "automation-rule-error" : undefined} value={draft.eventTypeId} onChange={event => change({ eventTypeId: event.target.value })}><option value="">Select...</option>{unavailable && !options.some(row => row.id === draft.eventTypeId) && <option value={draft.eventTypeId}>Unavailable event type</option>}{options.map(row => <option key={row.id} value={row.id} disabled={!row.available}>{row.name}{options.filter(item => item.name === row.name).length > 1 ? ` · ${row.id}` : ""}{!row.available ? " · Unavailable" : ""}</option>)}</select></label><label>Header Text<input aria-label="Automation Header Text" aria-invalid={editor.field === "header" || undefined} aria-describedby={`automation-header-count${editor.field === "header" ? " automation-rule-error" : ""}`} value={draft.header} onChange={event => change({ header: event.target.value })}/><span id="automation-header-count" className="automation-count">{automationLength(draft.header)}/175</span></label><label>Message<textarea aria-label="Automation Message" aria-invalid={editor.field === "message" || undefined} aria-describedby={`automation-message-count${editor.field === "message" ? " automation-rule-error" : ""}`} value={draft.message} onChange={event => change({ message: event.target.value })}/></label><p id="automation-message-count" className="automation-count">{automationLength(draft.message)}/175</p></div><aside>Let your clients schedule an event with you after the trigger is performed.</aside></div>
      </fieldset>
      {!options.length && <p role="status">No saved event types. Create one in Scheduling before adding this rule.</p>}
      {unavailable && <p role="alert">This event type is unavailable. Select an available type.</p>}
      <div ref={status} tabIndex={-1} className="automation-query-status">{query.isFetching ? <p role="status">Loading event types…</p> : query.isError ? <p role="alert">{query.error.message}<button type="button" onClick={retry}>Retry event types</button></p> : null}</div>
      {editor.committed && <p role="status">Automation saved locally. Checking the saved rule ID; nothing sent or booked.</p>}
      {save.error && <p id="automation-rule-error" role="alert" tabIndex={-1}>{save.error}</p>}
      <footer className="automation-footer">{editor.locked && !editor.committed && !save.pending && <button type="button" onClick={editor.edit}>Edit inputs</button>}<button className="proposal-primary" type="submit" disabled={save.pending || (!editor.committed && (!editable || !ready))}>{save.pending ? editor.committed ? "Checking saved automation…" : "Saving…" : editor.committed ? "Retry saved automation" : editor.locked ? "Retry Save Automation" : "Save Automation"}</button></footer>
    </form>
  </>;
}
