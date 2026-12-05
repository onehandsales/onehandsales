import { ProposalAutomationEntry, ProposalAutomationControls } from "./proposal-automation-settings";
import { copyProposalStyle, sameProposalStyle } from "../model/proposal-style";
import { ProposalActions } from "./proposal-actions";
import { ProposalExpiration } from "./proposal-expiration";
import { ProposalSend } from "./proposal-send";
import { proposalDateLabel } from "../model/proposal-delivery";
import { ProposalStyleEditor } from "./proposal-style-editor";
import { useProposals } from "../hooks/use-proposals";
import { useProposalMutation } from "../hooks/use-proposal-mutation";
import type { ProposalStyle } from "../model/proposal-style";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { CheckCircle2, ChevronLeft, Eye, Folder, Menu } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import type { Proposal } from "../model/proposal-types";
import { copyProposal, proposalAmount } from "../model/proposal-values";
import { ProposalDocument } from "./proposal-document";

// 기능 : 같은 제안서 ID를 편집·미리보기에 사용하고 목록·프로젝트 이동에 검색 복귀 문맥을 보존한다.
export function ProposalEditor({proposal:source,projectName}:{proposal:Proposal;projectName:string}){
  const query=useProposals();const mutation=useProposalMutation();const [saved,setSaved]=useState<Proposal|null>(null);const proposal=saved&&saved.revision>source.revision?saved:source;const [style,setStyle]=useState<ProposalStyle|null>(null);
  const baseRevision=useRef(proposal.revision);const styleRef=useRef(style);styleRef.current=style;const styleEpoch=useRef(0);const [styleKey,setStyleKey]=useState(0);const renderedStyle=styleEpoch.current;
  const [editing,setEditing]=useState(false);const editingRef=useRef(false);const intent=useRef<{id:string;style:ProposalStyle;revision:number}|null>(null);const focus=useRef<HTMLElement|null>(null);const root=useRef<HTMLDivElement>(null);
  // 기능 : 실제 문서 revision·방문·저장 잠금을 검사하여 이전 스타일 명령을 거부한다.
  function styleCurrent(cancel=false,settle=false){if(renderedStyle!==styleEpoch.current||!mutation.current()||(!cancel&&mutation.locked()))return false;if(cancel)return true;if((!settle&&!query.isCurrent())||!query.editable)return false;const row=query.store.current(query.scope,proposal.id);return row?.revision===proposal.revision&&row.status==="Drafted"&&row.archivedAt===null;}
  // 기능 : 최신 스타일을 동기 보관하여 여러 필드의 연속 변경과 즉시 저장을 보존한다.
  function changeStyle(next:ProposalStyle,settle=false){if(!styleCurrent(false,settle))return;if(!styleRef.current)baseRevision.current=proposal.revision;styleRef.current=sameProposalStyle(next,proposal.style)?null:next;intent.current=null;setStyle(styleRef.current);}
  // 기능 : 미확정 색·테마·파일 선택을 발송·자동화 명령과 분리한다.
  function editStyle(value:boolean){if(!mutation.current())return;editingRef.current=value;setEditing(value);}
  // 기능 : 첫 저장 snapshot과 재시도 의도를 고정하고 확정된 같은 문서 결과만 반영한다.
  async function saveStyle(){if(!styleCurrent())return;intent.current??={id:crypto.randomUUID(),style:copyProposalStyle(styleRef.current??proposal.style),revision:styleRef.current?baseRevision.current:proposal.revision};const request=intent.current;const active=document.activeElement;focus.current=active instanceof HTMLElement&&root.current?.querySelector('.proposal-style-editor')?.contains(active)?active:null;const result=await mutation.run(signal=>query.store.saveStyle(query.scope,proposal.id,request.revision,request.style,request.id,signal));if(result){setSaved(result);styleRef.current=null;setStyle(null);intent.current=null;editingRef.current=false;setEditing(false);}}
  // 기능 : 전체 취소는 이전 제어를 즉시 무효화하고 새 스타일 편집 수명을 연다.
  function cancelStyle(){if(!styleCurrent(true))return;styleEpoch.current++;mutation.cancel();styleRef.current=null;intent.current=null;editingRef.current=false;setStyle(null);setEditing(false);setStyleKey(styleEpoch.current);}
  useEffect(function restoreStyleFocus(){const owner=focus.current;if(!owner||mutation.pending)return;focus.current=null;const active=document.activeElement;if(!mutation.current()||(active!==owner&&active!==document.body))return;if(mutation.error)root.current?.querySelector<HTMLElement>('.proposal-style-editor [aria-invalid="true"], .proposal-style-editor [role="alert"]')?.focus();else root.current?.querySelector<HTMLButtonElement>('.proposal-style-actions button')?.focus();},[saved,mutation.pending,mutation.error,mutation]);
  const locked=proposal.status==="Accepted"||proposal.archivedAt!==null;
  const displayed=style?{...proposal,style}:proposal;
  const [automation,setAutomation]=useState(false);const [preview,setPreview]=useState<Proposal|null>(null);const [expiration,setExpiration]=useState(false);const [sending,setSending]=useState(false);const [notice,setNotice]=useState("");const location=useLocation();const from=(location.state as {proposalReturnTo?:unknown}|null)?.proposalReturnTo;const back=typeof from==="string"&&(/^\/app\/proposals(?:[?#]|$)/.test(from)||/^\/app\/projects(?:\/|[?#]|$)/.test(from))?from:"/app/proposals";
  // 기능 : 새 자동화 작성 의도에서 이전 저장 안내를 폐기한다.
  function openAutomation(){setNotice("");setAutomation(true);}
  return <div ref={root} className="proposal-editor-screen" data-proposal-id={proposal.id}>
    <header className="proposal-editor-toolbar"><Link aria-label="Workspace proposals" to="/app/proposals" state={{ searchReturn: location.state?.searchReturn }}><Menu size={21}/></Link><Link to={back} state={{ searchReturn: location.state?.searchReturn }}><ChevronLeft size={18}/> Proposals</Link><Link to={`/app/projects/${encodeURIComponent(proposal.projectId)}`} state={{ searchReturn: location.state?.searchReturn }}><Folder size={20}/>{projectName}</Link><span className="proposal-save-state"><CheckCircle2 size={16}/> {mutation.pending?"Saving…":style?"Unsaved changes":"Changes Saved"}</span><div className="proposal-toolbar-spacer"/>{proposal.status==="Drafted"&&!locked&&<button disabled={!query.isCurrent()||mutation.pending} onClick={()=>{if(query.isCurrent()&&mutation.current()&&!mutation.locked())setPreview(copyProposal(displayed));}}><Eye size={20}/>Preview</button>}<button disabled={mutation.pending||!!style||editing} onClick={openAutomation}>↟ Automation</button>{proposal.status==="Accepted"?<button disabled title="PDF download is outside this preview’s current scope.">Download PDF</button>:<button className="proposal-primary" disabled={!query.editable||mutation.pending||!!style||editing||locked} onClick={()=>setSending(true)}>{proposal.status==="Sent"?"Send Reminder":"Send Proposal"}</button>}<ProposalActions proposal={proposal} disabled={!query.editable||mutation.pending||!!style||editing} onSaved={(row,message)=>{setSaved(row);setNotice(message);}}/></header>
    {proposal.archivedAt!==null&&<p className="proposal-archived" role="status">Archived · Read-only. This proposal is retained in its project.</p>}
    <div className="proposal-editor-body"><div className="proposal-paper-scroll"><ProposalDocument proposal={displayed}/></div><aside className="proposal-inspector"><h2>Overview</h2><div className="proposal-overview"><p>Status <strong className={`proposal-status${proposal.status==="Accepted"?" is-accepted":""}`}>● {proposal.status}</strong></p><p>Fee Structure <span>Single Option</span></p><p>Amount <span>{proposalAmount(proposal)}</span></p>{proposal.status!=="Accepted"&&<p>Expiration Date <button className="proposal-link" disabled={!query.editable||mutation.pending||!!style||editing||locked} onClick={()=>setExpiration(true)}>{proposal.expirationDate?proposalDateLabel(proposal.expirationDate):"Set Expiration"}</button></p>}</div>{proposal.status==="Drafted"?<><h2>Style</h2><ProposalStyleEditor key={`${proposal.revision}:${styleKey}`} isCurrent={styleCurrent} onEditing={editStyle} value={style??proposal.style} editable={query.editable&&query.isCurrent()&&!locked} pending={mutation.pending} error={mutation.error} onChange={changeStyle} onSave={()=>void saveStyle()} onCancel={cancelStyle}/></>:<><h2>Payments</h2><div className="proposal-overview"><p>Currency <span>USD</span></p>{proposal.status==="Accepted"&&<p>Upfront Payment <span>None</span></p>}</div><details className="proposal-activity"><summary>Activity</summary>{proposal.acceptance&&<p>Marked accepted internally · {proposalDateLabel(new Date(proposal.acceptance.acceptedAt).toISOString().slice(0,10))} · No client signature recorded</p>}{proposal.archivedAt!==null&&<p>Archived · {proposalDateLabel(new Date(proposal.archivedAt).toISOString().slice(0,10))}</p>}{proposal.deliveries.map(row=><p key={row.id} data-delivery-id={row.id}>Mock email recorded · {proposalDateLabel(new Date(row.sentAt).toISOString().slice(0,10))}</p>)}</details></>}</aside></div>
    <ProposalAutomationControls onScenarioChange={()=>setNotice("")}/>
    {automation&&<ProposalAutomationEntry proposal={proposal} onClose={()=>setAutomation(false)} onSaved={setNotice}/>}
    {notice&&<div role="status" className="proposal-toast">{notice}<button aria-label="Dismiss proposal notice" onClick={()=>setNotice("")}>×</button></div>}
    {expiration&&<ProposalExpiration proposal={proposal} onClose={()=>setExpiration(false)} onSaved={row=>{setSaved(row);setNotice("The expiration date for your proposal has been updated.");}}/>}
    {sending&&<ProposalSend proposal={proposal} onClose={()=>setSending(false)} onSaved={row=>{setSaved(row);setNotice("Your proposal has been sent successfully. Local preview only; no email delivered.");}}/>}
    {preview&&<ProposalPreview proposal={preview} onClose={()=>setPreview(null)}/>}
  </div>;
}

// 기능 : 미리보기의 닫기 의도를 열기별로 한 번만 소비하여 새 미리보기와 초점을 보존한다.
function ProposalPreview({proposal,onClose}:{proposal:Proposal;onClose():void}){const lifetime=useProposalMutation();return <Dialog className="proposal-preview-dialog" title="Proposal Preview" onClose={()=>{if(lifetime.close())onClose();}}><ProposalDocument proposal={proposal}/></Dialog>;}
