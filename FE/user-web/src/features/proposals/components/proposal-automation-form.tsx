import { type FormEvent } from "react";
import { ArrowRight } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { useAutomationRule } from "../hooks/use-proposal-automation";
import { automationLength, type AutomationEvent } from "../model/proposal-automation";
import type { Proposal } from "../model/proposal-types";

// 기능 : 원본 문서 한정 규칙 입력을 표시하고 하위 저장 의도를 hook에 전달한다.
export function ProposalAutomationForm({ proposal, events, onClose, onSaved }: { proposal: Proposal; events: AutomationEvent[]; onClose: () => void; onSaved: () => void }) {
  const editor = useAutomationRule(proposal.id, proposal.archivedAt !== null);
  const { query, save, draft, setDraft, editable } = editor;
  const options = query.data?.events ?? events; const unavailable = !!draft.eventTypeId && !options.some(row => row.id === draft.eventTypeId && row.available);
  // 기능 : 폼 제출 의도를 hook에 전달하고 검증된 저장 결과에서만 창을 닫는다.
  async function submit(event: FormEvent) { event.preventDefault(); if (!unavailable && await editor.submit()) onSaved(); }
  return <Dialog className="automation-dialog automation-rule-dialog" title="New Proposal Automation" onClose={onClose}>
    <p className="automation-description">This will only apply to this proposal. You may want to add a <span className="automation-global" title="Global automation is outside this local preview.">global automation</span> instead.</p>
    <form aria-describedby={save.error ? "automation-rule-error" : undefined} onSubmit={event => void submit(event)} onCompositionStart={() => { save.composing.current = true; }} onCompositionEnd={() => { save.composing.current = false; }} onKeyDown={event => { if (event.key === "Enter" && (save.composing.current || event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault(); }}>
      <fieldset disabled={!editable || save.locked || save.pending}>
        <div className="automation-trigger"><label>Trigger<select value={draft.trigger} onChange={() => undefined}><option value="proposal-accepted">When this proposal is accepted</option></select></label><ArrowRight aria-hidden="true" size={18}/><label>Automatic Action<select value={draft.action} onChange={() => undefined}><option value="schedule-event">Schedule an event using Bonsai</option></select></label></div>
        <div className="automation-rule-fields"><div><label>Event Type<select aria-label="Automation Event Type" value={draft.eventTypeId} onChange={event => setDraft({ ...draft, eventTypeId: event.target.value })}><option value="">Select...</option>{unavailable && !options.some(row => row.id === draft.eventTypeId) && <option value={draft.eventTypeId}>Unavailable event type</option>}{options.map(row => <option key={row.id} value={row.id} disabled={!row.available}>{row.name}{options.filter(item => item.name === row.name).length > 1 ? ` · ${row.id}` : ""}{!row.available ? " · Unavailable" : ""}</option>)}</select></label><label>Header Text<input aria-label="Automation Header Text" value={draft.header} onChange={event => setDraft({ ...draft, header: event.target.value })}/></label><label>Message<textarea aria-label="Automation Message" aria-describedby="automation-message-count" value={draft.message} onChange={event => setDraft({ ...draft, message: event.target.value })}/></label><p id="automation-message-count" className="automation-count">{automationLength(draft.message)}/175</p></div><aside>Let your clients schedule an event with you after the trigger is performed.</aside></div>
      </fieldset>
      {!options.length && <p role="status">No saved event types. Create one in Scheduling before adding this rule.</p>}
      {unavailable && <p role="alert">This event type is unavailable. Select an available type.</p>}
      {query.isError && <p role="alert">{query.error.message}<button type="button" onClick={() => void query.refetch()}>Retry event types</button></p>}
      {save.error && <p id="automation-rule-error" role="alert">{save.error}</p>}
      <footer className="automation-footer">{save.locked && !save.pending && <button type="button" onClick={save.edit}>Edit inputs</button>}<button className="proposal-primary" type="submit" disabled={!editable || save.pending || query.isError || unavailable}>{save.pending ? "Saving…" : save.locked ? "Retry Save Automation" : "Save Automation"}</button></footer>
    </form>
  </Dialog>;
}
