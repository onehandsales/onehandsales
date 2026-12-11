import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n/use-locale";
import { useProposalComposition } from "../hooks/use-proposal-composition";
import { useEffect, useRef, useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview";
import { useProposalStore } from "../data/proposal-context";
import { useProposalMutation } from "../hooks/use-proposal-mutation";
import { proposalDraftField, selectProposalClient, selectProposalProject } from "../model/proposal-values";
import type { Proposal, ProposalData, ProposalDraft, ProposalTemplate } from "../model/proposal-types";
import { ProposalTemplateBrowser } from "./proposal-template-browser";

// 기능 : 고객·프로젝트 초안과 템플릿 선택을 유지하고 최종 확인에서만 생성한다.
export function ProposalCreate({data,scope,projectId,onClose,onCreated}:{data:ProposalData;scope:PreviewScope;projectId?:string;onClose():void;onCreated(row:Proposal):void}){
  const { t } = useLocale();
  const {store}=useProposalStore();const mutation=useProposalMutation();const [template,setTemplate]=useState<ProposalTemplate|null>(null);const [browsing,setBrowsing]=useState(true);const [submission]=useState(()=>crypto.randomUUID());const composition=useProposalComposition(mutation.entry.key,mutation.current);const form=useRef<HTMLFormElement>(null);const [issue,setIssue]=useState<ReturnType<typeof proposalDraftField>>(null);const owner=useRef<Element|null>(null);const savedId=useRef<string|null>(null);const [committedId,setCommittedId]=useState<string|null>(null);const mode=useRef(0);const view=mode.current;
  const [draft,setDraft]=useState<ProposalDraft>(()=>{const project=data.projects.find(row=>row.id===projectId);return {templateId:"",clientId:project?.clientId??"",clientName:"",clientEmail:"",projectId:project?.id??"new",projectName:""};});
  const latest=useRef(draft);
  // 기능 : 연속 필드 변경을 최신 초안에 누적하며 진행 요청과 이전 화면의 입력을 막는다.
  function change(next:ProposalDraft){if(!mutation.current()||mutation.locked()||mode.current!==view||savedId.current)return;latest.current=next;setDraft(next);setIssue(null);}
  // 기능 : 생성 열기와 탐색 전환을 분리해 이전 Cancel·Select를 차단한다.
  function close(){if(mode.current!==view||!mutation.close())return;onClose();}
  // 기능 : 저장 전 템플릿 변경만 허용하고 고객·프로젝트 입력을 보존한다.
  function select(row:ProposalTemplate){if(!mutation.current()||mutation.locked()||mode.current!==view||savedId.current)return;change({...latest.current,templateId:row.id});setTemplate(row);mode.current++;setBrowsing(false);}
  // 기능 : 현재 탐색만 닫고 입력 단계로 돌아온다.
  function returnToDraft(){if(!mutation.current()||mode.current!==view)return;mode.current++;setBrowsing(false);}
  // 기능 : 저장 전 새 탐색 세대에서 이전 입력 제어를 폐기한다.
  function browse(){if(!mutation.current()||mutation.locked()||mode.current!==view||savedId.current)return;mode.current++;setBrowsing(true);}
  // 기능 : 최초 유효 전체 입력을 고정하고 저장 후 재조회 실패에서는 같은 ID만 다시 읽는다.
  async function create(){
    if(!mutation.current()||mutation.locked()||mode.current!==view||composition.blocked()||committedId!==savedId.current)return;
    const snapshot = { ...latest.current };
    const error = savedId.current ? null : proposalDraftField(snapshot);
    if (error) {
      setIssue(error);
      const field = form.current?.elements.namedItem(error.field);
      if (field instanceof HTMLElement) field.focus();
      return;
    }
    owner.current=document.activeElement;const row=await mutation.run(async signal=>{if(!savedId.current){const saved=await store.create(scope,snapshot,submission,signal);if(signal.aborted||!mutation.current())throw new DOMException("Aborted","AbortError");savedId.current=saved.id;setCommittedId(saved.id);}const found=store.current(scope,savedId.current);if(!found)throw new Error("Saved proposal could not be found. Retry reads the saved ID.");return found;});
    if(row&&mutation.current()){mutation.close();onCreated(row);}
  }
  // 기능 : 실패한 요청의 소유 초점만 오류로 옮기고 외부 입력 초점을 보존한다.
  useEffect(function focusFailure(){if(!mutation.error||!owner.current)return;const previous=owner.current;owner.current=null;if(mutation.current()&&(document.activeElement===previous||document.activeElement===document.body))form.current?.querySelector<HTMLElement>('[role="alert"]')?.focus();},[mutation.error,mutation]);
  // 기능 : 오류 표시를 언어나 필드 문구가 바뀌어도 같은 입력 이름에 연결한다.
  function field(name: keyof ProposalDraft) {
    return { name, "aria-invalid": issue?.field === name || undefined, "aria-describedby": issue?.field === name ? "proposal-create-error" : undefined };
  }

  if(browsing)return <ProposalTemplateBrowser onSelect={select} onClose={template?returnToDraft:close}/>;
  return <Dialog title={t({ key: "proposal.createTitle" })} className="proposal-create" onClose={close}>
    <form ref={form} noValidate aria-describedby={issue || mutation.error ? "proposal-create-error" : undefined}
      onSubmit={event => { event.preventDefault(); void create(); }} onCompositionStart={composition.start} onCompositionEnd={composition.end}
      onKeyDown={event => { if (event.keyCode === 229) composition.confirm(); if (event.key === "Enter" && (event.nativeEvent.isComposing || composition.blocked() || event.keyCode === 229)) event.preventDefault(); }}>
      <fieldset disabled={mutation.pending || !!committedId}>
        <div className="proposal-selected-template"><strong>{template?.name}</strong>
          <Button variant="quiet" onClick={browse}>{t({ key: "proposal.changeTemplate" })}</Button>
        </div>
        <label>{t({ key: "proposal.client" })}
          <select {...field("clientId")} aria-label={t({ key: "proposal.clientSelect" })} value={draft.clientId}
            onChange={event => change(selectProposalClient(latest.current, event.target.value))}>
            <option value="">{t({ key: "proposal.choose" })}</option><option value="new">{t({ key: "proposal.newClient" })}</option>
            {data.clients.clients.map(row => <option key={row.id} value={row.id}>{row.displayName}</option>)}
          </select>
        </label>
        {draft.clientId === "new" && <div className="proposal-nested-client">
          <label>{t({ key: "proposal.clientName" })}<input {...field("clientName")} aria-label={t({ key: "proposal.clientNameField" })}
            value={draft.clientName} maxLength={200} onChange={event => change({ ...latest.current, clientName: event.target.value })} /></label>
          <label>{t({ key: "proposal.clientEmail" })}<input {...field("clientEmail")} aria-label={t({ key: "proposal.clientEmailField" })}
            inputMode="email" value={draft.clientEmail} maxLength={254} onChange={event => change({ ...latest.current, clientEmail: event.target.value })} /></label>
        </div>}
        {draft.clientId && draft.clientId !== "new" && <label>{t({ key: "proposal.project" })}
          <select {...field("projectId")} aria-label={t({ key: "proposal.projectSelect" })} value={draft.projectId}
            onChange={event => change(selectProposalProject(latest.current, event.target.value))}>
            <option value="new">{t({ key: "proposal.newProject" })}</option>
            {data.projects.filter(row => row.clientId === draft.clientId).map(row => <option key={row.id} value={row.id}>{row.name}</option>)}
          </select>
        </label>}
        {draft.projectId === "new" && <label>{t({ key: "proposal.projectName" })}<input {...field("projectName")}
          aria-label={t({ key: "proposal.projectNameField" })} value={draft.projectName} maxLength={200}
          onChange={event => change({ ...latest.current, projectName: event.target.value })} /></label>}
        {(draft.clientId === "new" || draft.projectId === "new") && <p className="proposal-local-note">{t({ key: "proposal.nestedHint" })}</p>}
      </fieldset>
      {committedId && !mutation.error && <p role="status">{t({ key: "proposal.createdLookup" })}</p>}
      {(issue || mutation.error) && <p id="proposal-create-error" tabIndex={-1} role="alert" className="proposal-error">
        {t({ key: issue?.key ?? (committedId ? "proposal.createdLookup" : "proposal.failed") })}
      </p>}
      <div className="proposal-create-actions">
        <Button type="submit" className="proposal-primary" pending={mutation.pending}
          pendingLabel={{ key: committedId ? "proposal.loading" : "proposal.creating" }}>
          {t({ key: committedId ? "proposal.retryLookup" : "proposal.create" })}
        </Button>
        <Button variant="secondary" className="proposal-link" onClick={close}>{t({ key: "common.cancel" })}</Button>
      </div>
    </form>
  </Dialog>;
}
