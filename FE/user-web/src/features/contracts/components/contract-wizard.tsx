import { Button } from "@/components/ui/button";
import { LanguageSelector } from "@/components/ui/language-selector";
import { useLocale } from "@/lib/i18n/use-locale";
import { Dialog } from "@/components/ui/dialog";
import { ChevronLeft,Folder } from "lucide-react";
import { useEffect,useId,useRef,useState } from "react";
import { Link,useLocation,useNavigate } from "react-router-dom";
import { useContractComposition } from "../hooks/use-contract-composition";
import { useContractDraft } from "../hooks/use-contract-draft";
import { useContractPaymentDraft } from "../hooks/use-contract-payment-draft";
import { useContracts } from "../hooks/use-contracts";
import { contractBasicsIssue,selectContractClient } from "../model/contract-basics";
import { contractPaymentDateField,validateContractPayment } from "../model/contract-payment";
import { contractIssueLabel } from "../model/contract-presentation";
import type { ContractData } from "../model/contract-types";
import { ContractBasicFields,ContractScopeFields } from "./contract-basic-fields";
import { ContractInvoiceFields,ContractPaymentFields } from "./contract-payment-fields";

const stepLabels = ["contract.new", "contract.basic", "contract.scope", "contract.payment", "contract.invoiceSetup"] as const;
const templateLabels = { "contract-template:design": "contract.templateDesign", "contract-template:general": "contract.templateGeneral", "contract-template:blank": "contract.templateBlank" } as const;

// 기능 : 계약 선택과 단계별 초안을 저장된 계약과 분리하고 취소·이탈 시 폐기한다.
export function ContractWizard({ data, projectId, onClose }: { data: ContractData; projectId: string; onClose(): void }) {
  const { t } = useLocale();
  const query = useContracts();
  const controller = useContractDraft(data, projectId, () => query.isCurrent() && !query.isFetching && !query.isError && query.editable);
  const { draft, step, mutation, change: setDraft } = controller;
  const composition = useContractComposition(`${query.entry.key}:${controller.stageKey}`, controller.current);
  const errorId = useId(); const formRef = useRef<HTMLFormElement>(null); const focusOwner = useRef<Element | null>(null); const focusedStep = useRef(-1);
  const [suggested, setSuggested] = useState(false); const suggestionEpoch = useRef(0); const suggestionToken = suggestionEpoch.current; const [error, setError] = useState(""); const [hint, setHint] = useState<"contract.locationHint" | "contract.companyHint" | "contract.scopeHint" | "contract.depositHint">("contract.locationHint");
  const heading = useRef<HTMLHeadingElement>(null); const errorRef = useRef<HTMLParagraphElement>(null);
  const paymentDraft = useContractPaymentDraft(controller.editable); const { payment, change: setPayment } = paymentDraft; const navigate=useNavigate();
  const location = useLocation();
  // 기능 : 비동기 저장 실패에서도 보존된 초안의 오류에 초점을 옮긴다.
  useEffect(function focusSaveError(){if(mutation.error && controller.current() && (document.activeElement === focusOwner.current || document.activeElement === document.body)) errorRef.current?.focus();},[mutation.error, controller]);
  const project = data.projects.find(row => row.id === draft.projectId);
  // 기능 : 단계 이동 후 제목에 초점을 두고 조합·오류 상태를 새 입력 단계로 정리한다.
  useEffect(function focusStep() {
    if (focusedStep.current === controller.stageKey) return;
    focusedStep.current = controller.stageKey;
    setError("");
    const active = document.activeElement;
    const owner = focusOwner.current;
    if (controller.current() && (active === owner || active === document.body || active?.id === "main-content"
      || (step === 1 && owner && !owner.isConnected))) heading.current?.focus();
  }, [step, controller]);
  // 기능 : 검증 실패 시 오류를 읽고 현재 입력 초안을 그대로 수정하게 한다.
  useEffect(function focusIssue() {
    if (!error || !controller.current()) return;
    const labels = error.includes("template") ? ["Contract Template"] : error.includes("client from") ? ["Contract Client"] : error.includes("project belonging") ? ["Contract Project"] : error.includes("California") ? ["Contract state"] : error.includes("company type") ? ["Contract business type"] : error.includes("party names") ? [!draft.clientName.trim() ? "Contract client name" : draft.throughCompany ? "Contract company name" : "Contract representative name"] : error.includes("scope of work") ? ["Contract scope of work"] : error.includes("file") ? ["Attach statement of work"] : error.includes("hourly rate") ? ["Contract hourly rate"] : error.includes("deposit") ? ["Contract deposit"] : error.includes("payment terms") ? ["Contract payment days"] : error.includes("late fee") ? ["Contract late fee"] : error.includes("date") ? [contractPaymentDateField(payment)] : [];
    const field = formRef.current?.elements.namedItem(labels[0] ?? "");
    if (field instanceof HTMLElement) { field.setAttribute("aria-invalid", "true"); field.setAttribute("aria-describedby", errorId); }
    if (document.activeElement === focusOwner.current || document.activeElement === document.body) (field instanceof HTMLElement ? field : errorRef.current)?.focus();
    // 기능 : 오류가 바뀌거나 단계가 닫히면 이전 필드 설명을 정리한다.
    return function clearIssue() { if (field instanceof HTMLElement) { field.removeAttribute("aria-invalid"); field.removeAttribute("aria-describedby"); } };
  }, [error, controller, draft, errorId, payment]);
  // 기능 : 현재 단계의 닫기만 초안과 진행 요청을 폐기한다.
  function close() { if (!controller.current() || !mutation.close()) return; onClose(); }
  // 기능 : 이전 단계로 이동할 때 초점 소유권과 단계 세대를 함께 변경한다.
  function back() { if (!controller.editable() || paymentDraft.committed.current) return; paymentDraft.resetIntent(); focusOwner.current = document.activeElement; controller.move(step - 1); }
  // 기능 : 현재 단계의 안내만 변경한다.
  function showHint(value: typeof hint) { if (controller.current()) setHint(value); }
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
    setHint(step === 1 ? "contract.scopeHint" : step === 2 ? "contract.depositHint" : "contract.locationHint");controller.move(step+1);
  }
  // 기능 : 추천 목록의 열기 세대를 동기로 소비하여 재열린 패널의 이전 제어를 차단한다.
  function toggleSuggested() { if (!controller.editable() || suggestionToken !== suggestionEpoch.current) return; suggestionEpoch.current++; setSuggested(!suggested); }
  // 기능 : 현재 열린 추천 패널에서만 템플릿 선택을 초안에 반영한다.
  function selectSuggested(id: string) { if (!suggested || suggestionToken !== suggestionEpoch.current) return; setDraft(current => ({ ...current, templateId: id })); }
  // 기능 : 현재 오류 필드를 수정할 때 이전 메시지를 지우고 첨부의 새 오류는 해당 입력에 표시한다.
  function clearEditedError(event: React.FormEvent<HTMLFormElement>) {
    if (event.target instanceof HTMLElement && event.target.getAttribute("aria-invalid") === "true") setError("");
  }
  // 기능 : 조합 확정 키를 단계 이동이나 저장으로 해석하지 않는다.
  function guardEnter(event: React.KeyboardEvent<HTMLFormElement>) {
    if (event.key === "Enter" && (composition.blocked() || event.nativeEvent.isComposing || event.keyCode === 229)) {
      composition.confirm();
      event.preventDefault();
    }
  }
  // 기능 : 카탈로그의 고정 항목을 번역하고 제공되지 않는 본문을 선택 단계에서 알려 준다.
  function templateName(row: ContractData["templates"][number]) {
    const key = templateLabels[row.id as keyof typeof templateLabels];
    const name = key ? t({ key }) : row.name;
    return row.available ? name : t({ key: "contract.unavailableTemplate", values: { name } });
  }
  const formEvents = {
    onCompositionStart: composition.start, onCompositionEnd: composition.end, onKeyDown: guardEnter,
    onChangeCapture: clearEditedError,
  };
  const readOnly = query.isFetching || query.isError || !query.editable;
  const alert = (error || mutation.error) && <p id={errorId} ref={errorRef} tabIndex={-1} className="contract-error" role="alert">
    {t({ key: contractIssueLabel(error || mutation.error) })}
  </p>;

  if (step === 0) return <Dialog title={t({ key: "contract.new" })} className="contract-create" onClose={close}>
    <form ref={formRef} aria-describedby={error ? errorId : undefined} {...formEvents}
      onSubmit={event => { event.preventDefault(); void next(); }}>
      <fieldset disabled={readOnly} className="contract-step-fieldset">
        <div className="contract-create-fields">
          <label>{t({ key: "contract.template" })}<select name="Contract Template" aria-label={t({ key: "contract.templateName" })}
            value={draft.templateId} onChange={event => setDraft(current => ({ ...current, templateId: event.target.value }))}>
            <option value="">{t({ key: "contract.select" })}</option>
            {data.templates.map(row => <option key={row.id} value={row.id}>{templateName(row)}</option>)}
          </select></label>
          <div className="contract-suggested">
            <Button variant="quiet" aria-expanded={suggested} onClick={toggleSuggested}>{t({ key: "contract.suggested" })}</Button>
            {suggested && <div>{data.templates.filter(row => row.name !== "General").map(row =>
              <Button variant="secondary" key={row.id} onClick={() => selectSuggested(row.id)}>{templateName(row)}</Button>)}</div>}
          </div>
          <label>{t({ key: "contract.client" })}<select name="Contract Client" aria-label={t({ key: "contract.clientName" })}
            value={draft.clientId} onChange={event => setDraft(current => selectContractClient(current, event.target.value, data))}>
            <option value="">{t({ key: "contract.select" })}</option>
            {data.clients.clients.map(row => <option key={row.id} value={row.id}>{row.displayName}</option>)}
          </select></label>
          <label>{t({ key: "contract.project" })}<select name="Contract Project" aria-label={t({ key: "contract.projectName" })}
            value={draft.projectId} onChange={event => {
              const id = event.currentTarget.value;
              setDraft(value => value.projectId === id ? value : { ...value, projectId: id });
            }}>
            <option value="">{t({ key: "contract.select" })}</option>
            {data.projects.filter(row => row.clientId === draft.clientId).map(row => <option key={row.id} value={row.id}>{row.name}</option>)}
          </select></label>
          {alert}
        </div>
      </fieldset>
      <footer className="contract-step-actions">
        <Button variant="secondary" onClick={close}>{t({ key: "common.cancel" })}</Button>
        <Button className="contract-primary" disabled={readOnly} type="submit">{t({ key: "contract.create" })}</Button>
      </footer>
    </form>
  </Dialog>;

  return <div className="contract-wizard" data-client-id={draft.clientId} data-project-id={draft.projectId} data-template-id={draft.templateId}>
    <header className="contract-toolbar">
      <Button variant="quiet" aria-label={t({ key: "contract.exit" })} onClick={close}>
        <ChevronLeft size={18} aria-hidden="true" />{t({ key: "page.contracts" })}
      </Button>
      <Link onClick={event => { if (!controller.current()) event.preventDefault(); }} state={location.state}
        to={`/app/projects/${encodeURIComponent(draft.projectId)}`}><Folder size={18} aria-hidden="true" />
        <span>{project?.name ?? t({ key: "contract.projectUnavailable" })}</span></Link>
      <LanguageSelector />
    </header>
    <section className="contract-step" aria-labelledby={`${errorId}-step`}>
      <header>
        <p>{t({ key: "contract.step", values: { step } })}</p>
        <h1 id={`${errorId}-step`} ref={heading} tabIndex={-1}>{t({ key: stepLabels[step]! })}</h1>
      </header>
      <form ref={formRef} aria-describedby={error ? errorId : undefined} {...formEvents}
        onSubmit={event => { event.preventDefault(); void next(); }}>
        <fieldset disabled={mutation.pending || readOnly} className="contract-step-fieldset">
          <div className="contract-step-columns">
            <div>
              {step === 1 ? <ContractBasicFields draft={draft} onChange={setDraft} onHint={showHint} onError={showError} />
                : step === 2 ? <ContractScopeFields draft={draft} onChange={setDraft} onHint={showHint} onError={showError} />
                : step === 3 ? <ContractPaymentFields draft={payment} onChange={setPayment} />
                : <ContractInvoiceFields draft={payment} onChange={setPayment} />}
              {alert}
            </div>
            {step < 4 && <aside className="contract-hint">{t({ key: hint })}</aside>}
          </div>
          <footer className="contract-step-actions">
            <Button variant="secondary" onClick={back}>{t({ key: step === 1 ? "contract.changeSelection" : "contract.back" })}</Button>
            <Button type="submit" className="contract-primary" pending={mutation.pending} pendingLabel={{ key: "common.saving" }}>
              {t({ key: step === 3 ? "contract.reviewPayment" : step === 4 ? "contract.save" : "contract.next" })}
            </Button>
          </footer>
        </fieldset>
      </form>
    </section>
  </div>;
}
