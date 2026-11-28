import { useLayoutEffect, useRef, useState, type FormEvent } from "react";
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
// 기능 : 한 모달 안에서 상위 설정·하위 작성 화면을 전환하며 상위 초안과 초점 복귀를 보존한다.
function ProposalAutomationSettings({ proposal, onClose, onSaved }: { proposal: Proposal; onClose: () => void; onSaved: (message: string) => void }) {
  const editor = useAutomationReminder(proposal.id, proposal.archivedAt !== null);
  const { query, settings, save, editable } = editor; const [child, setChild] = useState<AutomationEvent[] | null>(null);
  const content = useRef<HTMLDivElement>(null); const createButton = useRef<HTMLButtonElement>(null); const addButton = useRef<HTMLButtonElement>(null);
  const returnTo = useRef<"create" | "add" | null>(null);
  const wasChild = useRef(false); const ready = !!settings;
  // 기능 : 작성 화면 제목과 취소 후 원래 추가 버튼으로 초점을 이동하고 조회 중이면 준비될 때 복귀한다.
  useLayoutEffect(function focusScreen() {
    const heading = content.current?.closest("dialog")?.querySelector<HTMLElement>("[data-dialog-heading]");
    if (child) { if (!wasChild.current) heading?.focus(); }
    else if (returnTo.current) {
      const target = returnTo.current === "create" ? createButton.current ?? addButton.current : addButton.current;
      if (target) { target.focus(); returnTo.current = null; } else heading?.focus();
    }
    wasChild.current = !!child;
  }, [child, ready]);
  // 기능 : 추가 버튼의 복귀 위치를 기록하고 상위 설정 초안을 유지한 채 하위 입력을 연다.
  function openRule(origin: "create" | "add") { if (!query.data) return; returnTo.current = origin; setChild(query.data.events); }
  // 기능 : 하위 닫기는 작성 초안만 폐기하고 상위 닫기에서만 문서 화면으로 복귀한다.
  function closeScreen() { if (child) setChild(null); else onClose(); }
  // 기능 : 상위 저장 의도를 hook에 전달하고 확인된 기본 설정 결과만 알린다.
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (await editor.submit()) { onSaved("Automation settings saved. Local preview only; no reminder sent."); onClose(); }
  }
  // 기능 : 하위 저장 확정은 미저장 상위 초안을 버리고 원본처럼 문서로 복귀한다.
  function ruleSaved() { onSaved("Your automation has been successfully created. Local rule saved; nothing sent or booked."); onClose(); }
  return <Dialog title={child ? "New Proposal Automation" : "Proposal Automation Settings"} className={`automation-dialog ${child ? "automation-rule-dialog" : "automation-settings-dialog"}`} onClose={closeScreen}>
    <div ref={content}>{child ? <ProposalAutomationForm proposal={proposal} events={child} onSaved={ruleSaved}/> : query.isError ? <p role="alert">{query.error.message}<button onClick={() => void query.refetch()}>Retry automations</button></p> : !settings ? <p role="status">Loading automations…</p> : <form onSubmit={event => void submit(event)}>
      <section className="automation-settings-body"><h3>Standard Automations</h3><label className="automation-standard"><input type="checkbox" checked={editor.reminder} disabled={!editable || save.pending || !!save.error} onChange={event => editor.change(event.target.checked)}/>Send my client a reminder email the day before this proposal expires.</label>
        <h3>Custom Automations</h3>{settings.rules.length ? <AutomationRuleList settings={settings} events={query.data!.events}/> : <div className="automation-empty"><p>No automated actions added to this yet.</p><button type="button" className="proposal-link" ref={createButton} disabled={!editable || save.pending} onClick={() => openRule("create")}>Create New Automation</button></div>}
        {proposal.archivedAt !== null && <p>Archived proposal · Automation is read-only.</p>}
      </section>
      {save.error && <p role="alert">{save.error}</p>}
      <footer className="automation-footer"><button type="button" className="proposal-link" ref={addButton} disabled={!editable || save.pending} onClick={() => openRule("add")}><Workflow size={18} aria-hidden="true"/>Add New Automation</button><button type="submit" className="proposal-primary" disabled={!editable || save.pending}>{save.pending ? "Saving…" : "Save Changes"}</button></footer>
    </form>}</div>
  </Dialog>;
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
