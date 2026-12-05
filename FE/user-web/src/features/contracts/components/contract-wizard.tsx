import { useEffect, useId, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ChevronLeft, Folder, Menu } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import type { ContractData } from "../model/contract-types";
import { contractBasicsIssue, selectContractClient } from "../model/contract-basics";
import { useContracts } from "../hooks/use-contracts";
import { useContractDraft } from "../hooks/use-contract-draft";
import { useContractComposition } from "../hooks/use-contract-composition";
import { contractPaymentDateField, validateContractPayment } from "../model/contract-payment";
import { useContractPaymentDraft } from "../hooks/use-contract-payment-draft";
import { ContractPaymentFields, ContractInvoiceFields } from "./contract-payment-fields";
import { ContractBasicFields, ContractScopeFields, contractLocationHint, contractScopeHint } from "./contract-basic-fields";

// 기능 : 계약 선택과 단계별 초안을 저장된 계약과 분리하고 취소·이탈 시 폐기한다.
export function ContractWizard({ data, projectId, onClose }: { data: ContractData; projectId: string; onClose(): void }) {
  const query = useContracts();
  const controller = useContractDraft(data, projectId, () => query.isCurrent() && !query.isFetching && !query.isError && query.editable);
  const { draft, step, mutation, change: setDraft } = controller;
  const composition = useContractComposition(`${query.entry.key}:${controller.stageKey}`, controller.current);
  const errorId = useId(); const formRef = useRef<HTMLFormElement>(null); const focusOwner = useRef<Element | null>(null); const focusedStep = useRef(-1);
  const [suggested, setSuggested] = useState(false); const suggestionEpoch = useRef(0); const suggestionToken = suggestionEpoch.current; const [error, setError] = useState(""); const [hint, setHint] = useState(contractLocationHint);
  const heading = useRef<HTMLHeadingElement>(null); const errorRef = useRef<HTMLParagraphElement>(null);
  const paymentDraft = useContractPaymentDraft(controller.editable); const { payment, change: setPayment } = paymentDraft; const navigate=useNavigate();
  const location = useLocation();
  // 기능 : 비동기 저장 실패에서도 보존된 초안의 오류에 초점을 옮긴다.
  useEffect(function focusSaveError(){if(mutation.error && controller.current() && (document.activeElement === focusOwner.current || document.activeElement === document.body)) errorRef.current?.focus();},[mutation.error, controller]);
  const project = data.projects.find(row => row.id === draft.projectId);
  // 기능 : 단계 이동 후 제목에 초점을 두고 조합·오류 상태를 새 입력 단계로 정리한다.
  useEffect(function focusStep() { if (focusedStep.current === controller.stageKey) return; focusedStep.current = controller.stageKey; setError(""); if (controller.current() && (document.activeElement === focusOwner.current || document.activeElement === document.body)) heading.current?.focus(); }, [step, controller]);
  // 기능 : 검증 실패 시 오류를 읽고 현재 입력 초안을 그대로 수정하게 한다.
  useEffect(function focusIssue() {
    if (!error || !controller.current()) return;
    const labels = error.includes("template") ? ["Contract Template"] : error.includes("client from") ? ["Contract Client"] : error.includes("project belonging") ? ["Contract Project"] : error.includes("California") ? ["Contract state"] : error.includes("company type") ? ["Contract business type"] : error.includes("party names") ? [!draft.clientName.trim() ? "Contract client name" : draft.throughCompany ? "Contract company name" : "Contract representative name"] : error.includes("scope of work") ? ["Contract scope of work"] : error.includes("file") ? ["Attach statement of work"] : error.includes("hourly rate") ? ["Contract hourly rate"] : error.includes("deposit") ? ["Contract deposit"] : error.includes("payment terms") ? ["Contract payment days"] : error.includes("late fee") ? ["Contract late fee"] : error.includes("date") ? [contractPaymentDateField(payment)] : [];
    const field = formRef.current?.querySelector<HTMLElement>(`[aria-label="${labels[0] ?? ""}"]`);
    if (field) { field.setAttribute("aria-invalid", "true"); field.setAttribute("aria-describedby", errorId); }
    if (document.activeElement === focusOwner.current || document.activeElement === document.body) (field ?? errorRef.current)?.focus();
    // 기능 : 오류가 바뀌거나 단계가 닫히면 이전 필드 설명을 정리한다.
    return function clearIssue() { field?.removeAttribute("aria-invalid"); field?.removeAttribute("aria-describedby"); };
  }, [error, controller, draft, errorId, payment]);
  // 기능 : 현재 단계의 닫기만 초안과 진행 요청을 폐기한다.
  function close() { if (!controller.current() || !mutation.close()) return; onClose(); }
  // 기능 : 이전 단계로 이동할 때 초점 소유권과 단계 세대를 함께 변경한다.
  function back() { if (!controller.editable() || paymentDraft.committed.current) return; paymentDraft.resetIntent(); focusOwner.current = document.activeElement; controller.move(step - 1); }
  // 기능 : 현재 단계의 안내만 변경한다.
  function showHint(value: string) { if (controller.current()) setHint(value); }
  // 기능 : 첨부 오류는 현재 단계에서만 표시한다.
  function showError(value: string) { if (controller.editable()) { focusOwner.current = document.activeElement; setError(value); } }
  // 기능 : 단계 입력을 검증하고 최종 확인에서만 계약을 생성한 뒤 목록 복귀 문맥을 유지한다.
  async function next() {
    // 1. 조합·중복 제출을 막고 현재 단계의 입력을 검증한다.
    if(!controller.editable() || paymentDraft.committed.current || composition.blocked()) return;
    focusOwner.current = document.activeElement;
    const draft = controller.latest.current;
    const issue=contractBasicsIssue(draft,data,Math.min(step,2));if(issue){setError(issue);return;}
    if(step>=3){try{validateContractPayment(paymentDraft.latest.current);}catch(reason){setError((reason as Error).message);return;}}
    if (step === 4) {
      // 2. 저장 성공을 확인한 뒤 생성 플래그만 제거하고 같은 계약의 상세로 이동한다.
      const snapshot = paymentDraft.snapshot(draft);
      const row = await mutation.run(async signal => { const saved = await query.store.create(query.scope, snapshot.basics, snapshot.payment, snapshot.id, signal); paymentDraft.committed.current = saved; return saved; });
      if (row) {
        const params = new URLSearchParams(location.search);
        params.delete("create");
        void navigate({ pathname: `/app/contracts/${encodeURIComponent(row.id)}`, search: params.toString(), hash: location.hash }, { state: location.state });
      }
      return;
    }
    // 3. 최종 확인 전 이동은 입력 초안만 유지하며 저장하지 않는다.
    setHint(step===1?contractScopeHint:step===2?"A deposit is usually 20–50% of the total contract budget. If you don't want a deposit, just enter 0.":contractLocationHint);controller.move(step+1);
  }
  // 기능 : 추천 목록의 열기 세대를 동기로 소비하여 재열린 패널의 이전 제어를 차단한다.
  function toggleSuggested() { if (!controller.editable() || suggestionToken !== suggestionEpoch.current) return; suggestionEpoch.current++; setSuggested(!suggested); }
  // 기능 : 현재 열린 추천 패널에서만 템플릿 선택을 초안에 반영한다.
  function selectSuggested(id: string) { if (!suggested || suggestionToken !== suggestionEpoch.current) return; setDraft(current => ({ ...current, templateId: id })); }
  const formEvents = { onCompositionStart: composition.start, onCompositionEnd: composition.end };
  if (step === 0) return <Dialog title="New Contract" className="contract-create" onClose={close}><form ref={formRef} aria-describedby={error ? errorId : undefined} {...formEvents} onSubmit={event => { event.preventDefault(); next(); }} onKeyDown={event => { if (event.key === "Enter" && (composition.blocked() || event.nativeEvent.isComposing || event.keyCode === 229)) { composition.confirm(); event.preventDefault(); } }}>
    <fieldset disabled={query.isFetching || query.isError || !query.editable} className="contract-step-fieldset"><div className="contract-create-fields"><label>Template<select aria-label="Contract Template" value={draft.templateId} onChange={event => setDraft(current => ({ ...current, templateId: event.target.value }))}><option value="">Select…</option>{data.templates.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}</select></label>
      <div className="contract-suggested"><button type="button" aria-expanded={suggested} onClick={toggleSuggested}>Suggested Templates <span>{suggested ? "⌃" : "⌄"}</span></button>{suggested && <div>{data.templates.filter(row => row.name !== "General").map(row => <button type="button" key={row.id} onClick={() => selectSuggested(row.id)}>{row.name}</button>)}</div>}</div>
      <label>Client<select aria-label="Contract Client" value={draft.clientId} onChange={event => setDraft(current => selectContractClient(current, event.target.value, data))}><option value="">Select…</option>{data.clients.clients.map(row => <option key={row.id} value={row.id}>{row.displayName}</option>)}</select></label>
      {draft.clientId.endsWith(":client-sample") && <p className="contract-sample-note">Send your contract to your sample client and it will be signed automatically.<small>Recorded sample message. This local preview does not send or automatically sign contracts.</small></p>}
      <label>Project<select aria-label="Contract Project" value={draft.projectId} onChange={event => { const id = event.currentTarget.value; setDraft(value => value.projectId === id ? value : { ...value, projectId: id }); }}><option value="">Select…</option>{data.projects.filter(row => row.clientId === draft.clientId).map(row => <option key={row.id} value={row.id}>{row.name}</option>)}</select></label>
      {error && <p id={errorId} ref={errorRef} tabIndex={-1} className="contract-error" role="alert">{error}</p>}
    </div></fieldset><footer><button disabled={query.isFetching || query.isError || !query.editable} type="submit" className="contract-primary">Create Contract</button><button type="button" className="contract-link" onClick={close}>Cancel</button></footer>
  </form></Dialog>;
  return <div className="contract-wizard" data-client-id={draft.clientId} data-project-id={draft.projectId} data-template-id={draft.templateId}>
    <header className="contract-toolbar"><button type="button" aria-label="Exit contract setup" onClick={close}><Menu size={21} /></button><button type="button" onClick={close}><ChevronLeft size={18} />Contracts</button><Link onClick={event => { if (!controller.current()) event.preventDefault(); }} state={location.state} to={`/app/projects/${encodeURIComponent(draft.projectId)}`}><Folder size={20} />{project?.name ?? "Project unavailable"}</Link></header>
    <main className="contract-step"><header><h1 ref={heading} tabIndex={-1}>{["", "BASIC INFO", "SCOPE OF WORK", "PAYMENT", "INVOICING SETTINGS"][step]}</h1><span>{step} OF 4</span></header>
      <form ref={formRef} aria-describedby={error ? errorId : undefined} {...formEvents} onSubmit={event => { event.preventDefault(); next(); }} onKeyDown={event => { if (event.key === "Enter" && (composition.blocked() || event.nativeEvent.isComposing || event.keyCode === 229)) { composition.confirm(); event.preventDefault(); } }}>
        <fieldset disabled={mutation.pending || query.isFetching || query.isError || !query.editable} className="contract-step-fieldset"><div className={step===4 ? "contract-invoice-layout" : "contract-step-columns"}><div>{step === 1 ? <ContractBasicFields draft={draft} onChange={setDraft} onHint={showHint} onError={showError} /> : step === 2 ? <ContractScopeFields draft={draft} onChange={setDraft} onHint={showHint} onError={showError} /> : step === 3 ? <ContractPaymentFields draft={payment} onChange={setPayment} error={error} /> : <ContractInvoiceFields draft={payment} onChange={setPayment} />}{(error || mutation.error) && <p id={errorId} ref={errorRef} tabIndex={-1} className="contract-error" role="alert">{error || mutation.error}</p>}</div>{step < 4 && <aside className="contract-hint">{hint}</aside>}</div>
        <footer className="contract-step-actions"><button type="submit" className="contract-primary">{mutation.pending ? "Creating…" : step === 3 ? "Create Contract" : "Continue"}</button>{step === 3 && <small>By creating a contract, you accept our <span>Terms of Use</span>. Local preview only.</small>}<button type="button" className="contract-link" onClick={back}>‹ {step === 1 ? "CHANGE SELECTION" : "GO BACK"}</button></footer></fieldset>
      </form>
    </main>
  </div>;
}
