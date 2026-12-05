import { useProposalComposition } from "../hooks/use-proposal-composition";
import { useEffect, useRef, useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview";
import { useProposalStore } from "../data/proposal-context";
import { useProposalMutation } from "../hooks/use-proposal-mutation";
import { proposalDraftIssue, selectProposalClient, selectProposalProject } from "../model/proposal-values";
import type { Proposal, ProposalData, ProposalDraft, ProposalTemplate } from "../model/proposal-types";
import { ProposalTemplateBrowser } from "./proposal-template-browser";

// 기능 : 고객·프로젝트 초안과 템플릿 선택을 유지하고 최종 확인에서만 생성한다.
export function ProposalCreate({data,scope,projectId,onClose,onCreated}:{data:ProposalData;scope:PreviewScope;projectId?:string;onClose():void;onCreated(row:Proposal):void}){
  const {store}=useProposalStore();const mutation=useProposalMutation();const [template,setTemplate]=useState<ProposalTemplate|null>(null);const [browsing,setBrowsing]=useState(true);const [submission]=useState(()=>crypto.randomUUID());const composition=useProposalComposition(mutation.entry.key,mutation.current);const form=useRef<HTMLFormElement>(null);const [issue,setIssue]=useState("");const owner=useRef<Element|null>(null);const savedId=useRef<string|null>(null);const [committedId,setCommittedId]=useState<string|null>(null);const mode=useRef(0);const view=mode.current;
  const [draft,setDraft]=useState<ProposalDraft>(()=>{const project=data.projects.find(row=>row.id===projectId);return {templateId:"",clientId:project?.clientId??"",clientName:"",clientEmail:"",projectId:project?.id??"new",projectName:""};});
  const latest=useRef(draft);
  // 기능 : 연속 필드 변경을 최신 초안에 누적하며 진행 요청과 이전 화면의 입력을 막는다.
  function change(next:ProposalDraft){if(!mutation.current()||mutation.locked()||mode.current!==view||savedId.current)return;latest.current=next;setDraft(next);setIssue("");}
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
    const snapshot={...latest.current};const error=savedId.current?"":proposalDraftIssue(snapshot);
    if(error){setIssue(error);const label=!snapshot.clientId?"Proposal Client":snapshot.clientId==="new"&&(!snapshot.clientName.trim()||snapshot.clientName.trim().length>200)?"Proposal Client Name":snapshot.clientId==="new"&&(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(snapshot.clientEmail.trim())||snapshot.clientEmail.length>254)?"Proposal Client Email":"Proposal Project Name";form.current?.querySelector<HTMLElement>(`[aria-label="${label}"]`)?.focus();return;}
    owner.current=document.activeElement;const row=await mutation.run(async signal=>{if(!savedId.current){const saved=await store.create(scope,snapshot,submission,signal);if(signal.aborted||!mutation.current())throw new DOMException("Aborted","AbortError");savedId.current=saved.id;setCommittedId(saved.id);}const found=store.current(scope,savedId.current);if(!found)throw new Error("Saved proposal could not be found. Retry reads the saved ID.");return found;});
    if(row&&mutation.current()){mutation.close();onCreated(row);}
  }
  // 기능 : 실패한 요청의 소유 초점만 오류로 옮기고 외부 입력 초점을 보존한다.
  useEffect(function focusFailure(){if(!mutation.error||!owner.current)return;const previous=owner.current;owner.current=null;if(mutation.current()&&(document.activeElement===previous||document.activeElement===document.body))form.current?.querySelector<HTMLElement>('[role="alert"]')?.focus();},[mutation.error,mutation]);
  if(browsing)return <ProposalTemplateBrowser onSelect={select} onClose={template?returnToDraft:close}/>;
  return <Dialog title="Create a Proposal" className="proposal-create" onClose={close}>
    <p className="proposal-local-note">New clients and projects are saved when you create the proposal. If a later step fails or is cancelled, already saved clients and projects remain available.</p>
    <form ref={form} aria-describedby={issue||mutation.error?"proposal-create-error":undefined} onSubmit={event=>{event.preventDefault();void create();}} onCompositionStart={composition.start} onCompositionEnd={composition.end} onKeyDown={event=>{if(event.keyCode===229)composition.confirm();if(event.key==="Enter"&&(event.nativeEvent.isComposing||composition.blocked()||event.keyCode===229))event.preventDefault();}}>

      <fieldset disabled={mutation.pending||!!committedId}><div className="proposal-selected-template"><strong>{template?.name}</strong><button type="button" className="proposal-link" onClick={browse}>▦ Change Template</button></div>
        <label>Client<select aria-label="Proposal Client" value={draft.clientId} onChange={event=>change(selectProposalClient(latest.current,event.target.value))}><option value="">Select...</option><option value="new">+ New Client</option>{data.clients.clients.map(row=><option key={row.id} value={row.id}>{row.displayName}</option>)}</select></label>
        {draft.clientId==="new"&&<div className="proposal-nested-client"><label>Client Name<input aria-label="Proposal Client Name" placeholder="Jane Smith" value={draft.clientName} onChange={event=>change({...latest.current,clientName:event.target.value})}/></label><label>Client Email<input aria-label="Proposal Client Email" inputMode="email" placeholder="new@email.com" value={draft.clientEmail} onChange={event=>change({...latest.current,clientEmail:event.target.value})}/></label></div>}
        {draft.clientId&&draft.clientId!=="new"&&<label>Project<select aria-label="Proposal Project" value={draft.projectId} onChange={event=>change(selectProposalProject(latest.current,event.target.value))}><option value="new">+ New Project</option>{data.projects.filter(row=>row.clientId===draft.clientId).map(row=><option key={row.id} value={row.id}>{row.name}</option>)}</select></label>}
        {draft.projectId==="new"&&<label>New Project Name<input aria-label="Proposal Project Name" placeholder="Consulting Project" value={draft.projectName} onChange={event=>change({...latest.current,projectName:event.target.value})}/></label>}
      </fieldset>
      {committedId&&<p role="status">The proposal was created. Retry only the saved proposal lookup.</p>}
      {(issue||mutation.error)&&<p id="proposal-create-error" tabIndex={-1} role="alert" className="proposal-error">{issue||mutation.error}</p>}
      <div className="proposal-create-actions"><button type="submit" className="proposal-primary" disabled={mutation.pending}>{committedId?(mutation.pending?"Loading proposal…":"Retry proposal lookup"):(mutation.pending?"Creating…":"Create Proposal")}</button><button type="button" className="proposal-link" onClick={close}>Cancel</button></div>
    </form>
  </Dialog>;
}
