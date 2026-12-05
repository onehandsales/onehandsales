import { useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ChangeEvent, type MouseEvent, type FocusEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import { Workflow } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { usePreviewEnvironment } from "@/features/preview";
import { useAutomationStore } from "../data/proposal-automation-context";
import { useAutomationEntry } from "../hooks/use-automation-query";
import { useAutomationReminder } from "../hooks/use-proposal-automation";
import type { AutomationEvent, AutomationScenario, AutomationSettings } from "../model/proposal-automation";
import type { Proposal } from "../model/proposal-types";
import { ProposalAutomationForm } from "./proposal-automation-form";

// 기능 : 자동화 모달 수명을 계정·작업공간·시나리오·브라우저 이력에 연결한다.
export function ProposalAutomationEntry({ proposal, onClose, onSaved }: { proposal: Proposal; onClose: () => void; onSaved: (message: string) => void }) {
  const { state: preview } = usePreviewEnvironment(); const { state } = useAutomationStore(); const location = useLocation();
  return <ProposalAutomationSettings key={`${preview.revision}:${location.key}:${proposal.id}:${state.accessRevision}`} proposal={proposal} onClose={onClose} onSaved={onSaved}/>;
}
// 기능 : 단일 Dialog의 화면 전환을 동기 구분하여 상위 초안·취소·현재 진입점 초점을 보존한다.
function ProposalAutomationSettings({ proposal, onClose, onSaved }: { proposal: Proposal; onClose: () => void; onSaved: (message: string) => void }) {
  const editor = useAutomationReminder(proposal.id, proposal.archivedAt !== null);
  const { query, settings, save, editable } = editor;
  const [child, setChild] = useState<{ events: AutomationEvent[]; controller: AbortController; key: number } | null>(null);
  const screen = useRef(0); const renderedScreen = screen.current; const childRef = useRef(child); childRef.current = child;
  const content = useRef<HTMLDivElement>(null); const status = useRef<HTMLDivElement>(null); const createButton = useRef<HTMLButtonElement>(null); const addButton = useRef<HTMLButtonElement>(null);
  const returnTo = useRef<{ origin: 'create' | 'add'; owner: Element | null } | null>(null);
  const lastContentFocus = useRef<Element | null>(null);
  const submitFocus = useRef<Element | null>(null); const retryFocus = useRef(false); const wasChild = useRef(false);
  const ready = query.isCurrent() && !query.isError; const disabled = !editable || !ready || save.pending || editor.committed;
  // 기능 : 실제 현재 화면의 제어만 소비하고 이미 전환된 이전 콜백을 거부한다.
  function currentScreen() { return save.current() && screen.current === renderedScreen; }
  // 기능 : 모달 안의 소유 초점만 제목·재시도·원래 추가 버튼으로 복구한다.
  useLayoutEffect(function focusScreen() {
    if (!save.current()) return;
    const dialog = content.current?.closest('dialog'); const heading = dialog?.querySelector<HTMLElement>('[data-dialog-heading]'); const active = document.activeElement;
    if (!child && !returnTo.current && query.isError && active === document.body && lastContentFocus.current && !lastContentFocus.current.isConnected) status.current?.querySelector('button')?.focus();
    if (child && !wasChild.current && (active === document.body || dialog?.contains(active))) heading?.focus();
    else if (!child && returnTo.current) {
      const target = returnTo.current;
      if (active !== target.owner && active !== document.body && active?.isConnected) returnTo.current = null;
      else { const button = target.origin === 'create' ? createButton.current ?? addButton.current : addButton.current; if (ready && button && !button.disabled) { button.focus(); returnTo.current = null; } else { status.current?.focus(); target.owner = status.current; } }
    }
    if (submitFocus.current && !save.pending) { const owner = submitFocus.current; submitFocus.current = null; if (save.error && (active === owner || active === document.body)) content.current?.querySelector<HTMLElement>('[data-save-error]')?.focus(); }
    if (retryFocus.current && !query.isFetching) { retryFocus.current = false; if (active === status.current) { if (query.isError) status.current?.querySelector('button')?.focus(); else heading?.focus(); } }
    wasChild.current = !!child;
  });
  // 기능 : 조회 오류로 사라질 수 있는 현재 내용 초점의 소유자를 기록한다.
  function rememberContentFocus(event: FocusEvent<HTMLDivElement>) { if (currentScreen()) lastContentFocus.current = event.target; }
  // 기능 : 사용자가 내용 밖으로 옮긴 초점은 후속 조회가 복구 대상으로 삼지 않는다.
  function releaseContentFocus(event: FocusEvent<HTMLDivElement>) { if (event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) lastContentFocus.current = null; }
  // 기능 : 현재 준비된 선택지만 하위 화면으로 전달하며 렌더 전 중복 열기를 차단한다.
  function openRule(origin: 'create' | 'add') { if (!currentScreen() || childRef.current || save.busy() || disabled || !query.data) return; const next = { events: query.data.events, controller: new AbortController(), key: ++screen.current }; returnTo.current = { origin, owner: null }; childRef.current = next; setChild(next); }
  // 기능 : 하위 취소는 즉시 요청을 폐기하고 상위 닫기는 현재 모달 열기를 한 번만 종료한다.
  function closeScreen() {
    if (!currentScreen()) return;
    if (child) { const active = document.activeElement; const dialog = content.current?.closest('dialog'); if (returnTo.current && (active === document.body || dialog?.contains(active))) returnTo.current.owner = active; else returnTo.current = null; child.controller.abort(); screen.current++; childRef.current = null; setChild(null); }
    else if (save.close()) onClose();
  }
  // 기능 : 상위 확정 결과만 안내하며 하위 전환 중 이전 제출은 저장하지 않는다.
  async function submit(event: FormEvent) { event.preventDefault(); if (!currentScreen() || childRef.current || save.busy()) return; const active = document.activeElement; submitFocus.current = content.current?.contains(active) ? active : null; if (await editor.submit()) { if (!currentScreen()) return; onSaved('Automation settings saved. Local preview only; no reminder sent.'); if (save.close()) onClose(); } }
  // 기능 : 같은 하위 열기의 저장 성공만 상위 미저장 초안을 폐기하고 문서로 돌아간다.
  function ruleSaved() { if (!currentScreen() || childRef.current !== child || child?.controller.signal.aborted) return; onSaved('Your automation has been successfully created. Local rule saved; nothing sent or booked.'); child?.controller.abort(); if (save.close()) onClose(); }
  // 기능 : 현재 실패 조회의 초점을 진행 상태에 남기며 외부 초점은 보존한다.
  function retry() { if (!currentScreen() || !query.isError || !query.isCurrent()) return; if (status.current?.contains(document.activeElement)) { retryFocus.current = true; status.current.focus(); } void query.retry(); }
  // 기능 : 상위 화면의 현재 체크만 리마인더 입력으로 전달한다.
  function changeReminder(event: ChangeEvent<HTMLInputElement>) { if (currentScreen() && !childRef.current) editor.change(event.target.checked); }
  // 기능 : 상위 폼도 조합 종료·229 확정의 중복 제출을 차단한다.
  function keyDown(event: KeyboardEvent) { if (event.key === 'Enter' && (save.composition.blocked() || event.nativeEvent.isComposing || event.keyCode === 229)) { save.composition.confirm(); event.preventDefault(); } }
  return <Dialog title={child ? 'New Proposal Automation' : 'Proposal Automation Settings'} className={`automation-dialog ${child ? 'automation-rule-dialog' : 'automation-settings-dialog'}`} onClose={closeScreen}>
    <div ref={content} onFocusCapture={rememberContentFocus} onBlurCapture={releaseContentFocus}>{child ? <ProposalAutomationForm key={child.key} proposal={proposal} events={child.events} screen={child.controller.signal} onSaved={ruleSaved}/> : <>
      <div ref={status} tabIndex={-1} className="automation-query-status">{query.isFetching ? <p role="status">Loading automations…</p> : query.isError ? <p role="alert">{query.error.message}<button type="button" onClick={retry}>Retry automations</button></p> : null}</div>
      {settings && (!query.isError || editor.committed) && <form onSubmit={event => void submit(event)} onCompositionStart={save.composition.start} onCompositionEnd={save.composition.end} onKeyDown={keyDown}>
        <section className="automation-settings-body"><h3>Standard Automations</h3><label className="automation-standard"><input type="checkbox" checked={editor.reminder} disabled={disabled || !!save.error} onChange={changeReminder}/>Send my client a reminder email the day before this proposal expires.</label>
          <h3>Custom Automations</h3>{settings.rules.length ? <AutomationRuleList settings={settings} events={query.prepared?.events ?? []} isCurrent={() => currentScreen() && !childRef.current && query.isCurrent() && !query.isError && !save.busy()}/> : <div className="automation-empty"><p>No automated actions added to this yet.</p><button type="button" className="proposal-link" ref={createButton} disabled={disabled} onClick={() => openRule('create')}>Create New Automation</button></div>}
          {proposal.archivedAt !== null && <p>Archived proposal · Automation is read-only.</p>}
        </section>
        {editor.committed && <p role="status">Settings saved locally. Checking the saved setting; no reminder sent.</p>}
        {save.error && <p role="alert" tabIndex={-1} data-save-error>{save.error}</p>}
        <footer className="automation-footer"><button type="button" className="proposal-link" ref={addButton} disabled={disabled} onClick={() => openRule('add')}><Workflow size={18} aria-hidden="true"/>Add New Automation</button><button type="submit" className="proposal-primary" disabled={save.pending || (!editor.committed && (!editable || !ready))}>{save.pending ? editor.committed ? 'Checking saved settings…' : 'Saving…' : editor.committed ? 'Retry saved settings' : 'Save Changes'}</button></footer>
      </form>}
    </>}</div>
  </Dialog>;
}
// 기능 : 저장 ID와 현재 유형 참조만 표시하고 이전 방문의 공개 링크를 차단한다.
function AutomationRuleList({ settings, events, isCurrent }: { settings: AutomationSettings; events: AutomationEvent[]; isCurrent: () => boolean }) {
  // 기능 : 이전 조회·방문의 링크는 기본 이동 전에 차단한다.
  function navigate(event: MouseEvent<HTMLAnchorElement>) { if (!isCurrent()) event.preventDefault(); }
  return <ul className="automation-rules">{settings.rules.map(rule => { const event = events.find(row => row.id === rule.eventTypeId && row.available); return <li key={rule.id} data-rule-id={rule.id} data-event-type-id={rule.eventTypeId}><strong>{rule.header}</strong><p>When this proposal is accepted → Schedule an event using Bonsai</p><p className="automation-message">{rule.message}</p>{event ? <Link to={event.path} onClick={navigate}>{event.name} · View Booking Page</Link> : <p role="status">Referenced event type unavailable · {rule.eventTypeId}</p>}<small>Saved locally · Execution not enabled</small></li>; })}</ul>;
}
// 기능 : 현재 방문에서만 목 시나리오를 변경하고 이전 제어가 새 입력을 폐기하지 못하게 한다.
export function ProposalAutomationControls({ onScenarioChange }: { onScenarioChange: () => void }) {
  const { store, state } = useAutomationStore(); const entry = useAutomationEntry();
  // 기능 : 현재 범위의 시나리오 의도만 반영하고 안내를 초기화한다.
  function changeScenario(event: ChangeEvent<HTMLSelectElement>) { if (!entry.current()) return; store.setScenario(event.target.value as AutomationScenario); onScenarioChange(); }
  return <details className="client-tools"><summary>Automation preview controls</summary><label>Automation scenario<select aria-label="Automation scenario" value={state.scenario} onChange={changeScenario}>{['normal', 'slow', 'read-error', 'write-error', 'empty', 'denied', 'unavailable-event'].map(value => <option key={value}>{value}</option>)}</select></label></details>;
}
