import { ProposalAutomationEntry, ProposalAutomationControls } from "./proposal-automation-settings";
import { sameProposalStyle } from "../model/proposal-style";
import { ProposalActions } from "./proposal-actions";
import { ProposalExpiration } from "./proposal-expiration";
import { ProposalSend } from "./proposal-send";
import { proposalDateLabel } from "../model/proposal-delivery";
import { ProposalStyleEditor } from "./proposal-style-editor";
import { useProposals } from "../hooks/use-proposals";
import { useProposalMutation } from "../hooks/use-proposal-mutation";
import type { ProposalStyle } from "../model/proposal-style";
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { CheckCircle2, ChevronLeft, Eye, Folder, Menu } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import type { Proposal } from "../model/proposal-types";
import { proposalAmount } from "../model/proposal-values";
import { ProposalDocument } from "./proposal-document";

// 기능 : 같은 제안서 ID를 편집·미리보기에 사용하고 목록·프로젝트 이동에 검색 복귀 문맥을 보존한다.
export function ProposalEditor({proposal:source,projectName}:{proposal:Proposal;projectName:string}){
  const query=useProposals();const mutation=useProposalMutation();const [saved,setSaved]=useState<Proposal|null>(null);const proposal=saved&&saved.revision>source.revision?saved:source;const [style,setStyle]=useState<ProposalStyle|null>(null);
  // 기능 : 선택기 취소로 저장값과 같아진 초안은 미저장 변경에서 해제한다.
  function changeStyle(next:ProposalStyle){setStyle(sameProposalStyle(next,proposal.style)?null:next);}
  // 기능 : 저장 직전 문서 revision을 검사하고 스타일만 갱신한 동일 ID를 표시한다.
  async function saveStyle(){const result=await mutation.run(signal=>query.store.saveStyle(query.scope,proposal.id,proposal.revision,style??proposal.style,crypto.randomUUID(),signal));if(result){setSaved(result);setStyle(null);}}
  // 기능 : 스타일 취소는 요청과 화면 초안을 함께 폐기한다.
  function cancelStyle(){mutation.cancel();setStyle(null);}
  const locked=proposal.status==="Accepted"||proposal.archivedAt!==null;
  const displayed=style?{...proposal,style}:proposal;
  const [automation,setAutomation]=useState(false);const [preview,setPreview]=useState(false);const [expiration,setExpiration]=useState(false);const [sending,setSending]=useState(false);const [notice,setNotice]=useState("");const location=useLocation();const from=(location.state as {proposalReturnTo?:unknown}|null)?.proposalReturnTo;const back=typeof from==="string"&&(/^\/app\/proposals(?:[?#]|$)/.test(from)||/^\/app\/projects(?:\/|[?#]|$)/.test(from))?from:"/app/proposals";
  // 기능 : 새 자동화 작성 의도에서 이전 저장 안내를 폐기한다.
  function openAutomation(){setNotice("");setAutomation(true);}
  return <div className="proposal-editor-screen" data-proposal-id={proposal.id}>
    <header className="proposal-editor-toolbar"><Link aria-label="Workspace proposals" to="/app/proposals" state={{ searchReturn: location.state?.searchReturn }}><Menu size={21}/></Link><Link to={back} state={{ searchReturn: location.state?.searchReturn }}><ChevronLeft size={18}/> Proposals</Link><Link to={`/app/projects/${encodeURIComponent(proposal.projectId)}`} state={{ searchReturn: location.state?.searchReturn }}><Folder size={20}/>{projectName}</Link><span className="proposal-save-state"><CheckCircle2 size={16}/> {mutation.pending?"Saving…":style?"Unsaved changes":"Changes Saved"}</span><div className="proposal-toolbar-spacer"/>{proposal.status==="Drafted"&&!locked&&<button onClick={()=>setPreview(true)}><Eye size={20}/>Preview</button>}<button disabled={mutation.pending||!!style} onClick={openAutomation}>↟ Automation</button>{proposal.status==="Accepted"?<button disabled title="PDF download is outside this preview’s current scope.">Download PDF</button>:<button className="proposal-primary" disabled={!query.editable||mutation.pending||!!style||locked} onClick={()=>setSending(true)}>{proposal.status==="Sent"?"Send Reminder":"Send Proposal"}</button>}<ProposalActions proposal={proposal} disabled={!query.editable||mutation.pending||!!style} onSaved={(row,message)=>{setSaved(row);setNotice(message);}}/></header>
    {proposal.archivedAt!==null&&<p className="proposal-archived" role="status">Archived · Read-only. This proposal is retained in its project.</p>}
    <div className="proposal-editor-body"><div className="proposal-paper-scroll"><ProposalDocument proposal={displayed}/></div><aside className="proposal-inspector"><h2>Overview</h2><div className="proposal-overview"><p>Status <strong className={`proposal-status${proposal.status==="Accepted"?" is-accepted":""}`}>● {proposal.status}</strong></p><p>Fee Structure <span>Single Option</span></p><p>Amount <span>{proposalAmount(proposal)}</span></p>{proposal.status!=="Accepted"&&<p>Expiration Date <button className="proposal-link" disabled={!query.editable||mutation.pending||!!style||locked} onClick={()=>setExpiration(true)}>{proposal.expirationDate?proposalDateLabel(proposal.expirationDate):"Set Expiration"}</button></p>}</div>{proposal.status==="Drafted"?<><h2>Style</h2><ProposalStyleEditor key={proposal.revision} value={style??proposal.style} editable={query.editable&&!locked} pending={mutation.pending} error={mutation.error} onChange={changeStyle} onSave={()=>void saveStyle()} onCancel={cancelStyle}/></>:<><h2>Payments</h2><div className="proposal-overview"><p>Currency <span>USD</span></p>{proposal.status==="Accepted"&&<p>Upfront Payment <span>None</span></p>}</div><details className="proposal-activity"><summary>Activity</summary>{proposal.acceptance&&<p>Marked accepted internally · {proposalDateLabel(new Date(proposal.acceptance.acceptedAt).toISOString().slice(0,10))} · No client signature recorded</p>}{proposal.archivedAt!==null&&<p>Archived · {proposalDateLabel(new Date(proposal.archivedAt).toISOString().slice(0,10))}</p>}{proposal.deliveries.map(row=><p key={row.id} data-delivery-id={row.id}>Mock email recorded · {proposalDateLabel(new Date(row.sentAt).toISOString().slice(0,10))}</p>)}</details></>}</aside></div>
    <ProposalAutomationControls onScenarioChange={()=>setNotice("")}/>
    {automation&&<ProposalAutomationEntry proposal={proposal} onClose={()=>setAutomation(false)} onSaved={setNotice}/>}
    {notice&&<div role="status" className="proposal-toast">{notice}<button aria-label="Dismiss proposal notice" onClick={()=>setNotice("")}>×</button></div>}
    {expiration&&<ProposalExpiration proposal={proposal} onClose={()=>setExpiration(false)} onSaved={row=>{setSaved(row);setNotice("The expiration date for your proposal has been updated.");}}/>}
    {sending&&<ProposalSend proposal={proposal} onClose={()=>setSending(false)} onSaved={row=>{setSaved(row);setNotice("Your proposal has been sent successfully. Local preview only; no email delivered.");}}/>}
    {preview&&<Dialog className="proposal-preview-dialog" title="Proposal Preview" onClose={()=>setPreview(false)}><ProposalDocument proposal={proposal}/></Dialog>}
  </div>;
}
