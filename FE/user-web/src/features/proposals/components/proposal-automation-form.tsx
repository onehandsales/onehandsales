import { useLayoutEffect, useRef, type FormEvent, type KeyboardEvent, type FocusEvent } from "react";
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
  const ready = query.isCurrent() && !query.isError; const editFocus = useRef<Element | null>(null);
  const fieldFocus = useRef<Element | null>(null);
  // 기능 : 현재 폼이 소유한 제출 초점만 첫 오류나 저장 오류로 이동한다.
  useLayoutEffect(function focusResult() { if (!save.current()) return; const active = document.activeElement; if (owner.current && !save.pending) { const prior = owner.current; owner.current = null; if (save.error && (active === prior || active === document.body)) form.current?.querySelector<HTMLElement>('[aria-invalid="true"]:not(:disabled), #automation-rule-error')?.focus(); } if (retryFocus.current && !query.isFetching) { retryFocus.current = false; if (active === status.current) { if (query.isError) status.current?.querySelector('button')?.focus(); else form.current?.closest('dialog')?.querySelector<HTMLElement>('[data-dialog-heading]')?.focus(); } } });
  // 기능 : 제거된 Edit 버튼의 소유 초점만 편집 재개 입력으로 옮기고 외부 초점은 보존한다.
  useLayoutEffect(function restoreEditedInput() {
    const prior = editFocus.current; if (!prior) return;
    if (!save.current() || (document.activeElement !== prior && document.activeElement !== document.body && document.activeElement?.isConnected)) { editFocus.current = null; return; }
    const target = form.current?.querySelector<HTMLSelectElement>('[aria-label="Automation Event Type"]');
    if (ready && editable && !editor.locked && target && !target.matches(':disabled')) { editFocus.current = null; target.focus(); }
    else if (!query.isFetching && (query.isError || (ready && !editable))) { editFocus.current = null; const destination = query.isError ? status.current?.querySelector('button') : form.current?.closest('dialog')?.querySelector<HTMLElement>('[data-dialog-heading]'); destination?.focus(); }
    else { status.current?.focus(); editFocus.current = status.current; }
  });
  // 기능 : 현재 입력이 조회 오류·읽기 전용으로 비활성화되면 소유 초점을 오류나 제목으로 끝낸다.
  useLayoutEffect(function finishUnavailableFocus() {
    const prior = fieldFocus.current; if (!save.current() || !prior) return;
    const active = document.activeElement;
    if (active !== prior && active !== document.body) { fieldFocus.current = null; return; }
    if (prior.matches(':disabled') && !query.isFetching && (query.isError || (ready && !editable))) {
      fieldFocus.current = null;
      const target = query.isError ? status.current?.querySelector('button') : form.current?.closest('dialog')?.querySelector<HTMLElement>('[data-dialog-heading]');
      target?.focus();
    }
  });
  // 기능 : 현재 폼 안의 입력만 조회·권한 전환 시 복구할 초점 소유자로 기록한다.
  function rememberFieldFocus(event: FocusEvent<HTMLFormElement>) { if (save.current()) fieldFocus.current = event.target.closest('fieldset') ? event.target : null; }
  // 기능 : 폼 밖으로 이동한 초점은 이전 조회·권한 전환의 복구 대상에서 제외한다.
  function releaseFieldFocus(event: FocusEvent<HTMLFormElement>) { if (event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) fieldFocus.current = null; }
  // 기능 : 현재 실패 의도를 끝낸 경우에만 입력 재개 초점을 예약한다.
  function editInputs() { const active = document.activeElement; if (editor.edit()) editFocus.current = form.current?.contains(active) ? active : null; }
  // 기능 : 현재 폼의 첫 제출만 전달하고 검증된 저장 결과에서만 창을 닫는다.
  async function submit(event: FormEvent) { event.preventDefault(); if (!save.current() || save.busy()) return; const active = document.activeElement; owner.current = form.current?.contains(active) ? active : null; if (await editor.submit()) onSaved(); }
  // 기능 : 현재 실패한 선택지 조회만 재시도하며 진행 상태에 소유 초점을 유지한다.
  function retry() { if (!save.current() || !query.isError || !query.isCurrent()) return; if (status.current?.contains(document.activeElement)) { retryFocus.current = true; status.current.focus(); } void query.retry(); }
  // 기능 : 조합 확정 키가 같은 처리 구간의 폼 제출로 이어지지 않게 막는다.
  function keyDown(event: KeyboardEvent) { if (event.key === "Enter" && (save.composition.blocked() || event.nativeEvent.isComposing || event.keyCode === 229)) { save.composition.confirm(); event.preventDefault(); } }
  return <>
    <p className="automation-description">This will only apply to this proposal. You may want to add a <span className="automation-global" title="Global automation is outside this local preview.">global automation</span> instead.</p>
    <form ref={form} aria-describedby={save.error ? "automation-rule-error" : undefined} onFocusCapture={rememberFieldFocus} onBlurCapture={releaseFieldFocus} onSubmit={event => void submit(event)} onCompositionStart={save.composition.start} onCompositionEnd={save.composition.end} onKeyDown={keyDown}>
      <fieldset disabled={!editable || !ready || editor.locked || save.pending}>
        <div className="automation-trigger"><label>Trigger<select value={draft.trigger} onChange={() => undefined}><option value="proposal-accepted">When this proposal is accepted</option></select></label><ArrowRight aria-hidden="true" size={18}/><label>Automatic Action<select value={draft.action} onChange={() => undefined}><option value="schedule-event">Schedule an event using Bonsai</option></select></label></div>
        <div className="automation-rule-fields"><div><label>Event Type<select aria-label="Automation Event Type" aria-invalid={editor.field === "eventTypeId" || undefined} aria-describedby={editor.field === "eventTypeId" ? "automation-rule-error" : undefined} value={draft.eventTypeId} onChange={event => change({ eventTypeId: event.target.value })}><option value="">Select...</option>{unavailable && !options.some(row => row.id === draft.eventTypeId) && <option value={draft.eventTypeId}>Unavailable event type</option>}{options.map(row => <option key={row.id} value={row.id} disabled={!row.available}>{row.name}{options.filter(item => item.name === row.name).length > 1 ? ` · ${row.id}` : ""}{!row.available ? " · Unavailable" : ""}</option>)}</select></label><label>Header Text<input aria-label="Automation Header Text" aria-invalid={editor.field === "header" || undefined} aria-describedby={`automation-header-count${editor.field === "header" ? " automation-rule-error" : ""}`} value={draft.header} onChange={event => change({ header: event.target.value })}/><span id="automation-header-count" className="automation-count">{automationLength(draft.header)}/175</span></label><label>Message<textarea aria-label="Automation Message" aria-invalid={editor.field === "message" || undefined} aria-describedby={`automation-message-count${editor.field === "message" ? " automation-rule-error" : ""}`} value={draft.message} onChange={event => change({ message: event.target.value })}/></label><p id="automation-message-count" className="automation-count">{automationLength(draft.message)}/175</p></div><aside>Let your clients schedule an event with you after the trigger is performed.</aside></div>
      </fieldset>
      {!options.length && <p role="status">No saved event types. Create one in Scheduling before adding this rule.</p>}
      {unavailable && <p role="alert">This event type is unavailable. Select an available type.</p>}
      <div ref={status} tabIndex={-1} className="automation-query-status">{query.isFetching ? <p role="status">Loading event types…</p> : query.isError ? <p role="alert">{query.error.message}<button type="button" onClick={retry}>Retry event types</button></p> : null}</div>
      {editor.committed && <p role="status">Automation saved locally. Checking the saved rule ID; nothing sent or booked.</p>}
      {save.error && <p id="automation-rule-error" role="alert" tabIndex={-1}>{save.error}</p>}
      <footer className="automation-footer">{editor.locked && !editor.committed && !save.pending && <button type="button" disabled={!editable || !ready} onClick={editInputs}>Edit inputs</button>}<button className="proposal-primary" type="submit" disabled={save.pending || (!editor.committed && (!editable || !ready))}>{save.pending ? editor.committed ? "Checking saved automation…" : "Saving…" : editor.committed ? "Retry saved automation" : editor.locked ? "Retry Save Automation" : "Save Automation"}</button></footer>
    </form>
  </>;
}
