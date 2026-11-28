import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, Folder, Menu } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import type { ContractData } from "../model/contract-types";
import { contractBasicsIssue, initialContractBasics, selectContractClient } from "../model/contract-basics";
import { ContractBasicFields, ContractScopeFields, contractLocationHint, contractScopeHint } from "./contract-basic-fields";

// 기능 : 계약 선택과 단계별 초안을 저장된 계약과 분리하고 취소·이탈 시 폐기한다.
export function ContractWizard({ data, projectId, onClose }: { data: ContractData; projectId: string; onClose(): void }) {
  const [draft, setDraft] = useState(() => initialContractBasics(data, projectId)); const [step, setStep] = useState(0);
  const [suggested, setSuggested] = useState(false); const [error, setError] = useState(""); const [hint, setHint] = useState(contractLocationHint);
  const composing = useRef(false); const heading = useRef<HTMLHeadingElement>(null); const errorRef = useRef<HTMLParagraphElement>(null);
  const project = data.projects.find(row => row.id === draft.projectId);
  // 기능 : 단계 이동 후 제목에 초점을 두고 조합·오류 상태를 새 입력 단계로 정리한다.
  useEffect(function focusStep() { composing.current = false; setError(""); heading.current?.focus(); }, [step]);
  // 기능 : 검증 실패 시 오류를 읽고 현재 입력 초안을 그대로 수정하게 한다.
  useEffect(function focusIssue() { if (error) errorRef.current?.focus(); }, [error]);
  // 기능 : Continue는 현재 단계만 검증하며 실제 계약이나 고객·프로젝트를 생성하지 않는다.
  function next() { if (composing.current || step >= 3) return; const issue = contractBasicsIssue(draft, data, step); if (issue) { setError(issue); return; } setHint(step === 1 ? contractScopeHint : contractLocationHint); setStep(step + 1); }
  const formEvents = { onCompositionStart: () => { composing.current = true; }, onCompositionEnd: () => { composing.current = false; } };
  if (step === 0) return <Dialog title="New Contract" className="contract-create" onClose={onClose}><form {...formEvents} onSubmit={event => { event.preventDefault(); next(); }} onKeyDown={event => { if (event.key === "Enter" && (composing.current || event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault(); }}>
    <div className="contract-create-fields"><label>Template<select aria-label="Contract Template" value={draft.templateId} onChange={event => setDraft({ ...draft, templateId: event.target.value })}><option value="">Select…</option>{data.templates.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}</select></label>
      <div className="contract-suggested"><button type="button" aria-expanded={suggested} onClick={() => setSuggested(!suggested)}>Suggested Templates <span>{suggested ? "⌃" : "⌄"}</span></button>{suggested && <div>{data.templates.filter(row => row.name !== "General").map(row => <button type="button" key={row.id} onClick={() => setDraft({ ...draft, templateId: row.id })}>{row.name}</button>)}</div>}</div>
      <label>Client<select aria-label="Contract Client" value={draft.clientId} onChange={event => setDraft(selectContractClient(draft, event.target.value, data))}><option value="">Select…</option>{data.clients.clients.map(row => <option key={row.id} value={row.id}>{row.displayName}</option>)}</select></label>
      {draft.clientId.endsWith(":client-sample") && <p className="contract-sample-note">Send your contract to your sample client and it will be signed automatically.<small>Recorded sample message. This local preview does not send or automatically sign contracts.</small></p>}
      <label>Project<select aria-label="Contract Project" value={draft.projectId} onChange={event => { const id = event.currentTarget.value; setDraft(value => value.projectId === id ? value : { ...value, projectId: id }); }}><option value="">Select…</option>{data.projects.filter(row => row.clientId === draft.clientId).map(row => <option key={row.id} value={row.id}>{row.name}</option>)}</select></label>
      {error && <p ref={errorRef} tabIndex={-1} className="contract-error" role="alert">{error}</p>}
    </div><footer><button type="submit" className="contract-primary">Create Contract</button><button type="button" className="contract-link" onClick={onClose}>Cancel</button></footer>
  </form></Dialog>;
  return <div className="contract-wizard" data-client-id={draft.clientId} data-project-id={draft.projectId} data-template-id={draft.templateId}>
    <header className="contract-toolbar"><button type="button" aria-label="Exit contract setup" onClick={onClose}><Menu size={21} /></button><button type="button" onClick={onClose}><ChevronLeft size={18} />Contracts</button><Link to={`/app/projects/${encodeURIComponent(draft.projectId)}`}><Folder size={20} />{project?.name ?? "Project unavailable"}</Link></header>
    <main className="contract-step"><header><h1 ref={heading} tabIndex={-1}>{["", "BASIC INFO", "SCOPE OF WORK", "PAYMENT"][step]}</h1><span>{step} OF 4</span></header>
      <form {...formEvents} onSubmit={event => { event.preventDefault(); next(); }} onKeyDown={event => { if (event.key === "Enter" && (composing.current || event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault(); }}>
        <div className="contract-step-columns"><div>{step === 1 ? <ContractBasicFields draft={draft} onChange={setDraft} onHint={setHint} onError={setError} /> : step === 2 ? <ContractScopeFields draft={draft} onChange={setDraft} onHint={setHint} onError={setError} /> : <p className="contract-handoff" role="status">Your inputs are ready for payment settings. No contract has been saved. Payment settings will be connected in G41.</p>}{error && <p ref={errorRef} tabIndex={-1} className="contract-error" role="alert">{error}</p>}</div>{step < 3 && <aside className="contract-hint">{hint}</aside>}</div>
        <footer className="contract-step-actions">{step < 3 && <button type="submit" className="contract-primary">Continue</button>}<button type="button" className="contract-link" onClick={() => setStep(step - 1)}>‹ {step === 1 ? "CHANGE SELECTION" : "GO BACK"}</button></footer>
      </form>
    </main>
  </div>;
}
