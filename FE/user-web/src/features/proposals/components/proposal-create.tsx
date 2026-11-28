import { useRef, useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview";
import { useProposalStore } from "../data/proposal-context";
import { useProposalMutation } from "../hooks/use-proposal-mutation";
import { selectProposalClient, selectProposalProject } from "../model/proposal-values";
import type { Proposal, ProposalData, ProposalDraft, ProposalTemplate } from "../model/proposal-types";
import { ProposalTemplateBrowser } from "./proposal-template-browser";

// 기능 : 고객·프로젝트 초안과 템플릿 선택을 유지하고 최종 확인에서만 생성한다.
export function ProposalCreate({data,scope,projectId,onClose,onCreated}:{data:ProposalData;scope:PreviewScope;projectId?:string;onClose():void;onCreated(row:Proposal):void}){
  const {store}=useProposalStore();const mutation=useProposalMutation();const [template,setTemplate]=useState<ProposalTemplate|null>(null);const [browsing,setBrowsing]=useState(true);const [submission]=useState(()=>crypto.randomUUID());const composing=useRef(false);
  const [draft,setDraft]=useState<ProposalDraft>(()=>{const project=data.projects.find(row=>row.id===projectId);return {templateId:"",clientId:project?.clientId??"",clientName:"",clientEmail:"",projectId:project?.id??"new",projectName:""};});
  // 기능 : 편집기를 닫으면 아직 저장하지 않은 생성 작업을 중단한다.
  function close(){mutation.cancel();onClose();}
  // 기능 : 템플릿 변경은 고객·프로젝트 입력을 보존한다.
  function select(row:ProposalTemplate){setTemplate(row);setDraft(value=>({...value,templateId:row.id}));setBrowsing(false);}
  // 기능 : 생성 결과 ID를 재조회한 후 편집 화면으로 인계한다.
  async function create(){const row=await mutation.run(async signal=>{const saved=await store.create(scope,draft,submission,signal);const found=store.current(scope,saved.id);if(!found)throw new Error("Saved proposal could not be found.");return found;});if(row)onCreated(row);}
  if(browsing)return <ProposalTemplateBrowser onSelect={select} onClose={template?()=>setBrowsing(false):close}/>;
  return <Dialog title="Create a Proposal" className="proposal-create" onClose={close}>
    <form onSubmit={event=>{event.preventDefault();if(!composing.current)void create();}} onCompositionStart={()=>{composing.current=true;}} onCompositionEnd={()=>{composing.current=false;}} onKeyDown={event=>{if(event.key==="Enter"&&(event.nativeEvent.isComposing||composing.current||event.keyCode===229))event.preventDefault();}}>
      <fieldset disabled={mutation.pending}><div className="proposal-selected-template"><strong>{template?.name}</strong><button type="button" className="proposal-link" onClick={()=>setBrowsing(true)}>▦ Change Template</button></div>
        <label>Client<select aria-label="Proposal Client" value={draft.clientId} onChange={event=>setDraft(selectProposalClient(draft,event.target.value))}><option value="">Select...</option><option value="new">+ New Client</option>{data.clients.clients.map(row=><option key={row.id} value={row.id}>{row.displayName}</option>)}</select></label>
        {draft.clientId==="new"&&<div className="proposal-nested-client"><label>Client Name<input aria-label="Proposal Client Name" placeholder="Jane Smith" value={draft.clientName} onChange={event=>setDraft({...draft,clientName:event.target.value})}/></label><label>Client Email<input aria-label="Proposal Client Email" inputMode="email" placeholder="new@email.com" value={draft.clientEmail} onChange={event=>setDraft({...draft,clientEmail:event.target.value})}/></label></div>}
        {draft.clientId&&draft.clientId!=="new"&&<label>Project<select aria-label="Proposal Project" value={draft.projectId} onChange={event=>setDraft(selectProposalProject(draft,event.target.value))}><option value="new">+ New Project</option>{data.projects.filter(row=>row.clientId===draft.clientId).map(row=><option key={row.id} value={row.id}>{row.name}</option>)}</select></label>}
        {draft.projectId==="new"&&<label>New Project Name<input aria-label="Proposal Project Name" placeholder="Consulting Project" value={draft.projectName} onChange={event=>setDraft({...draft,projectName:event.target.value})}/></label>}
      </fieldset>
      {mutation.error&&<p role="alert" className="proposal-error">{mutation.error}</p>}
      <div className="proposal-create-actions"><button type="submit" className="proposal-primary" disabled={mutation.pending}>{mutation.pending?"Creating…":"Create Proposal"}</button><button type="button" className="proposal-link" onClick={close}>Cancel</button></div>
    </form>
  </Dialog>;
}
