import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ChevronLeft, Folder, Menu } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import type { ContractData } from "../model/contract-types";
import { contractBasicsIssue, initialContractBasics, selectContractClient } from "../model/contract-basics";
import { useContracts } from "../hooks/use-contracts";
import { useContractMutation } from "../hooks/use-contract-mutation";
import { initialContractPayment, validateContractPayment } from "../model/contract-payment";
import { ContractPaymentFields, ContractInvoiceFields } from "./contract-payment-fields";
import { ContractBasicFields, ContractScopeFields, contractLocationHint, contractScopeHint } from "./contract-basic-fields";

// 기능 : 계약 선택과 단계별 초안을 저장된 계약과 분리하고 취소·이탈 시 폐기한다.
export function ContractWizard({ data, projectId, onClose }: { data: ContractData; projectId: string; onClose(): void }) {
  const [draft, setDraft] = useState(() => initialContractBasics(data, projectId)); const [step, setStep] = useState(0);
  const [suggested, setSuggested] = useState(false); const [error, setError] = useState(""); const [hint, setHint] = useState(contractLocationHint);
  const composing = useRef(false); const heading = useRef<HTMLHeadingElement>(null); const errorRef = useRef<HTMLParagraphElement>(null);
  const [payment,setPayment]=useState(initialContractPayment); const [intent]=useState(()=>crypto.randomUUID()); const mutation=useContractMutation(); const query=useContracts(); const navigate=useNavigate();
  const location = useLocation();
  // 기능 : 비동기 저장 실패에서도 보존된 초안의 오류에 초점을 옮긴다.
  useEffect(function focusSaveError(){if(mutation.error)errorRef.current?.focus();},[mutation.error]);
  const project = data.projects.find(row => row.id === draft.projectId);
  // 기능 : 단계 이동 후 제목에 초점을 두고 조합·오류 상태를 새 입력 단계로 정리한다.
  useEffect(function focusStep() { composing.current = false; setError(""); heading.current?.focus(); }, [step]);
  // 기능 : 검증 실패 시 오류를 읽고 현재 입력 초안을 그대로 수정하게 한다.
  useEffect(function focusIssue() { if (error) errorRef.current?.focus(); }, [error]);
  // 기능 : 단계 입력을 검증하고 최종 확인에서만 계약을 생성한 뒤 목록 복귀 문맥을 유지한다.
  async function next() {
    // 1. 조합·중복 제출을 막고 현재 단계의 입력을 검증한다.
    if(composing.current||mutation.pending)return;
    const issue=contractBasicsIssue(draft,data,Math.min(step,2));if(issue){setError(issue);return;}
    if(step>=3){try{validateContractPayment(payment);}catch(reason){setError((reason as Error).message);return;}}
    if (step === 4) {
      // 2. 저장 성공을 확인한 뒤 생성 플래그만 제거하고 같은 계약의 상세로 이동한다.
      const row = await mutation.run(signal => query.store.create(query.scope, draft, payment, intent, signal));
      if (row) {
        const params = new URLSearchParams(location.search);
        params.delete("create");
        void navigate({ pathname: `/app/contracts/${encodeURIComponent(row.id)}`, search: params.toString(), hash: location.hash }, { state: location.state });
      }
      return;
    }
    // 3. 최종 확인 전 이동은 입력 초안만 유지하며 저장하지 않는다.
    setHint(step===1?contractScopeHint:step===2?"A deposit is usually 20–50% of the total contract budget. If you don't want a deposit, just enter 0.":contractLocationHint);setStep(step+1);
  }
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
    <main className="contract-step"><header><h1 ref={heading} tabIndex={-1}>{["", "BASIC INFO", "SCOPE OF WORK", "PAYMENT", "INVOICING SETTINGS"][step]}</h1><span>{step} OF 4</span></header>
      <form {...formEvents} onSubmit={event => { event.preventDefault(); next(); }} onKeyDown={event => { if (event.key === "Enter" && (composing.current || event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault(); }}>
        <fieldset disabled={mutation.pending} className="contract-step-fieldset"><div className={step===4 ? "contract-invoice-layout" : "contract-step-columns"}><div>{step === 1 ? <ContractBasicFields draft={draft} onChange={setDraft} onHint={setHint} onError={setError} /> : step === 2 ? <ContractScopeFields draft={draft} onChange={setDraft} onHint={setHint} onError={setError} /> : step === 3 ? <ContractPaymentFields draft={payment} onChange={setPayment} error={error} /> : <ContractInvoiceFields draft={payment} onChange={setPayment} />}{(error || mutation.error) && <p ref={errorRef} tabIndex={-1} className="contract-error" role="alert">{error || mutation.error}</p>}</div>{step < 4 && <aside className="contract-hint">{hint}</aside>}</div>
        <footer className="contract-step-actions"><button type="submit" className="contract-primary">{mutation.pending ? "Creating…" : step === 3 ? "Create Contract" : "Continue"}</button>{step === 3 && <small>By creating a contract, you accept our <span>Terms of Use</span>. Local preview only.</small>}<button type="button" className="contract-link" onClick={() => setStep(step - 1)}>‹ {step === 1 ? "CHANGE SELECTION" : "GO BACK"}</button></footer></fieldset>
      </form>
    </main>
  </div>;
}
