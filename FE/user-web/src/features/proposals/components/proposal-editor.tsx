import { ProposalExpiration } from "./proposal-expiration";
import { ProposalSend } from "./proposal-send";
import { proposalDateLabel } from "../model/proposal-delivery";
import { ProposalStyleEditor } from "./proposal-style-editor";
import { useProposals } from "../hooks/use-proposals";
import { useProposalMutation } from "../hooks/use-proposal-mutation";
import type { ProposalStyle } from "../model/proposal-style";
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { CheckCircle2, ChevronLeft, Eye, Folder, Menu, MoreHorizontal } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import type { Proposal } from "../model/proposal-types";
import { proposalAmount } from "../model/proposal-values";
import { ProposalDocument } from "./proposal-document";

// 기능 : 저장된 제안서 ID를 편집·미리보기·프로젝트 복귀에 공통 사용한다.
export function ProposalEditor({proposal:source,projectName}:{proposal:Proposal;projectName:string}){
  const query=useProposals();const mutation=useProposalMutation();const [saved,setSaved]=useState<Proposal|null>(null);const proposal=saved&&saved.revision>source.revision?saved:source;const [style,setStyle]=useState<ProposalStyle|null>(null);
  // 기능 : 저장 직전 문서 revision을 검사하고 스타일만 갱신한 동일 ID를 표시한다.
  async function saveStyle(){const result=await mutation.run(signal=>query.store.saveStyle(query.scope,proposal.id,proposal.revision,style??proposal.style,crypto.randomUUID(),signal));if(result){setSaved(result);setStyle(null);}}
  // 기능 : 스타일 취소는 요청과 화면 초안을 함께 폐기한다.
  function cancelStyle(){mutation.cancel();setStyle(null);}
  const displayed=style?{...proposal,style}:proposal;
  const [preview,setPreview]=useState(false);const [expiration,setExpiration]=useState(false);const [sending,setSending]=useState(false);const [notice,setNotice]=useState("");const location=useLocation();const from=(location.state as {proposalReturnTo?:unknown}|null)?.proposalReturnTo;const back=typeof from==="string"&&(/^\/app\/proposals(?:[?#]|$)/.test(from)||/^\/app\/projects(?:\/|[?#]|$)/.test(from))?from:"/app/proposals";
  return <div className="proposal-editor-screen" data-proposal-id={proposal.id}>
    <header className="proposal-editor-toolbar"><Link aria-label="Workspace proposals" to="/app/proposals"><Menu size={21}/></Link><Link to={back}><ChevronLeft size={18}/> Proposals</Link><Link to={`/app/projects/${encodeURIComponent(proposal.projectId)}`}><Folder size={20}/>{projectName}</Link><span className="proposal-save-state"><CheckCircle2 size={16}/> {mutation.pending?"Saving…":style?"Unsaved changes":"Changes Saved"}</span><div className="proposal-toolbar-spacer"/>{proposal.status==="Drafted"&&<button onClick={()=>setPreview(true)}><Eye size={20}/>Preview</button>}<button disabled title="Automation is outside this preview's current scope.">↟ Automation</button><button className="proposal-primary" disabled={!query.editable||mutation.pending||!!style} onClick={()=>setSending(true)}>{proposal.status==="Sent"?"Send Reminder":"Send Proposal"}</button><button disabled aria-label="Proposal actions"><MoreHorizontal size={22}/></button></header>
    <div className="proposal-editor-body"><div className="proposal-paper-scroll"><ProposalDocument proposal={displayed}/></div><aside className="proposal-inspector"><h2>Overview</h2><div className="proposal-overview"><p>Status <strong className="proposal-status">● {proposal.status}</strong></p><p>Fee Structure <span>Single Option</span></p><p>Amount <span>{proposalAmount(proposal)}</span></p><p>Expiration Date <button className="proposal-link" disabled={!query.editable||mutation.pending||!!style} onClick={()=>setExpiration(true)}>{proposal.expirationDate?proposalDateLabel(proposal.expirationDate):"Set Expiration"}</button></p></div>{proposal.status==="Drafted"?<><h2>Style</h2><ProposalStyleEditor key={proposal.revision} value={style??proposal.style} editable={query.editable} pending={mutation.pending} error={mutation.error} onChange={setStyle} onSave={()=>void saveStyle()} onCancel={cancelStyle}/></>:<><h2>Payments</h2><div className="proposal-overview"><p>Currency <span>USD</span></p></div><details className="proposal-activity"><summary>Activity</summary>{proposal.deliveries.map(row=><p key={row.id} data-delivery-id={row.id}>Mock email recorded · {proposalDateLabel(new Date(row.sentAt).toISOString().slice(0,10))}</p>)}</details></>}</aside></div>
    {notice&&<div role="status" className="proposal-toast">{notice}<button aria-label="Dismiss proposal notice" onClick={()=>setNotice("")}>×</button></div>}
    {expiration&&<ProposalExpiration proposal={proposal} onClose={()=>setExpiration(false)} onSaved={row=>{setSaved(row);setNotice("The expiration date for your proposal has been updated.");}}/>}
    {sending&&<ProposalSend proposal={proposal} onClose={()=>setSending(false)} onSaved={row=>{setSaved(row);setNotice("Your proposal has been sent successfully. Local preview only; no email delivered.");}}/>}
    {preview&&<Dialog className="proposal-preview-dialog" title="Proposal Preview" onClose={()=>setPreview(false)}><ProposalDocument proposal={proposal}/></Dialog>}
  </div>;
}
