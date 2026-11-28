import { useState, type FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import { Workflow } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { usePreviewEnvironment } from "@/features/preview";
import { useAutomationStore } from "../data/proposal-automation-context";
import { useAutomationReminder } from "../hooks/use-proposal-automation";
import type { AutomationEvent, AutomationScenario, AutomationSettings } from "../model/proposal-automation";
import type { Proposal } from "../model/proposal-types";
import { ProposalAutomationForm } from "./proposal-automation-form";

// 기능 : 자동화 모달 수명을 계정·작업공간·시나리오·브라우저 이력에 연결한다.
export function ProposalAutomationEntry({ proposal, onClose, onSaved }: { proposal: Proposal; onClose: () => void; onSaved: (message: string) => void }) {
  const { state: preview } = usePreviewEnvironment(); const { state } = useAutomationStore(); const location = useLocation();
  return <ProposalAutomationSettings key={`${preview.revision}:${location.key}:${proposal.id}:${state.scenario}:${state.accessRevision}`} proposal={proposal} onClose={onClose} onSaved={onSaved}/>;
}
// 기능 : 기본 설정 초안과 이미 저장된 규칙을 분리하고 규칙 상세/현재 링크를 표시한다.
function ProposalAutomationSettings({ proposal, onClose, onSaved }: { proposal: Proposal; onClose: () => void; onSaved: (message: string) => void }) {
  const editor = useAutomationReminder(proposal.id, proposal.archivedAt !== null);
  const { query, settings, save, editable } = editor; const [child, setChild] = useState<AutomationEvent[] | null>(null);
  // 기능 : 상위 저장 의도를 hook에 전달하고 확인된 기본 설정 결과만 알린다.
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (await editor.submit()) { onSaved("Automation settings saved. Local preview only; no reminder sent."); onClose(); }
  }
  // 기능 : 하위 저장 확정은 미저장 상위 초안을 버리고 원본처럼 문서로 복귀한다.
  function ruleSaved() { onSaved("Your automation has been successfully created. Local rule saved; nothing sent or booked."); onClose(); }
  return <><Dialog title="Proposal Automation Settings" className="automation-dialog automation-settings-dialog" onClose={onClose}>
    {query.isError ? <p role="alert">{query.error.message}<button onClick={() => void query.refetch()}>Retry automations</button></p> : !settings ? <p role="status">Loading automations…</p> : <form onSubmit={event => void submit(event)}>
      <section className="automation-settings-body"><h3>Standard Automations</h3><label className="automation-standard"><input type="checkbox" checked={editor.reminder} disabled={!editable || save.pending || !!save.error} onChange={event => editor.change(event.target.checked)}/>Send my client a reminder email the day before this proposal expires.</label>
        <h3>Custom Automations</h3>{settings.rules.length ? <AutomationRuleList settings={settings} events={query.data!.events}/> : <div className="automation-empty"><p>No automated actions added to this yet.</p><button type="button" className="proposal-link" disabled={!editable || save.pending} onClick={() => setChild(query.data!.events)}>Create New Automation</button></div>}
        {proposal.archivedAt !== null && <p>Archived proposal · Automation is read-only.</p>}
      </section>
      {save.error && <p role="alert">{save.error}</p>}
      <footer className="automation-footer"><button type="button" className="proposal-link" disabled={!editable || save.pending} onClick={() => setChild(query.data!.events)}><Workflow size={18} aria-hidden="true"/>Add New Automation</button><button type="submit" className="proposal-primary" disabled={!editable || save.pending}>{save.pending ? "Saving…" : "Save Changes"}</button></footer>
    </form>}
  </Dialog>{child && <ProposalAutomationForm proposal={proposal} events={child} onClose={() => setChild(null)} onSaved={ruleSaved}/>}</>;
}
// 기능 : 저장된 규칙 ID·메시지와 현재 유형 참조를 재조회하여 실행 결과와 구분한다.
function AutomationRuleList({ settings, events }: { settings: AutomationSettings; events: { id: string; name: string; path: string; available: boolean }[] }) {
  return <ul className="automation-rules">{settings.rules.map(rule => {
    const event = events.find(row => row.id === rule.eventTypeId && row.available);
    return <li key={rule.id} data-rule-id={rule.id} data-event-type-id={rule.eventTypeId}><strong>{rule.header}</strong><p>When this proposal is accepted → Schedule an event using Bonsai</p><p className="automation-message">{rule.message}</p>{event ? <Link to={event.path}>{event.name} · View Booking Page</Link> : <p role="status">Referenced event type unavailable · {rule.eventTypeId}</p>}<small>Saved locally · Execution not enabled</small></li>;
  })}</ul>;
}
// 기능 : 규칙 저장 장애와 실제 유형 삭제 없는 참조 오류를 재현하는 목 제어를 제공한다.
export function ProposalAutomationControls({ onScenarioChange }: { onScenarioChange: () => void }) {
  const { store, state } = useAutomationStore();
  return <details className="client-tools"><summary>Automation preview controls</summary><label>Automation scenario<select aria-label="Automation scenario" value={state.scenario} onChange={event => { store.setScenario(event.target.value as AutomationScenario); onScenarioChange(); }}>{["normal", "slow", "read-error", "write-error", "empty", "denied", "unavailable-event"].map(value => <option key={value}>{value}</option>)}</select></label></details>;
}
