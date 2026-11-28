import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { CheckCircle2, ChevronLeft, Eye, Folder, LayoutPanelTop, Menu, MoreHorizontal } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import type { Proposal } from "../model/proposal-types";
import { proposalAmount } from "../model/proposal-values";
import { ProposalDocument } from "./proposal-document";

// 기능 : 저장된 제안서 ID를 편집·미리보기·프로젝트 복귀에 공통 사용한다.
export function ProposalEditor({proposal,projectName}:{proposal:Proposal;projectName:string}){
  const [preview,setPreview]=useState(false);const location=useLocation();const from=(location.state as {proposalReturnTo?:unknown}|null)?.proposalReturnTo;const back=typeof from==="string"&&(/^\/app\/proposals(?:[?#]|$)/.test(from)||/^\/app\/projects(?:\/|[?#]|$)/.test(from))?from:"/app/proposals";
  return <div className="proposal-editor-screen" data-proposal-id={proposal.id}>
    <header className="proposal-editor-toolbar"><Link aria-label="Workspace proposals" to="/app/proposals"><Menu size={21}/></Link><Link to={back}><ChevronLeft size={18}/> Proposals</Link><Link to={`/app/projects/${encodeURIComponent(proposal.projectId)}`}><Folder size={20}/>{projectName}</Link><span className="proposal-save-state"><CheckCircle2 size={16}/> Changes Saved</span><div className="proposal-toolbar-spacer"/><button onClick={()=>setPreview(true)}><Eye size={20}/>Preview</button><button disabled title="Automation is outside this preview's current scope.">↟ Automation</button><button className="proposal-primary" disabled title="Sending is connected in G38.">Send Proposal</button><button disabled aria-label="Proposal actions"><MoreHorizontal size={22}/></button></header>
    <div className="proposal-editor-body"><div className="proposal-paper-scroll"><ProposalDocument proposal={proposal}/></div><aside className="proposal-inspector"><h2>Overview</h2><div className="proposal-overview"><p>Status <strong className="proposal-status">● {proposal.status}</strong></p><p>Fee Structure <span>Single Option</span></p><p>Amount <span>{proposalAmount(proposal)}</span></p><p>Expiration Date <button className="proposal-link" disabled title="Expiration is connected in G38.">Set Expiration</button></p></div><h2>Style</h2><div className="proposal-style-placeholder"><h3>Header Styles</h3><p>Theme <button disabled><LayoutPanelTop size={16}/> Classic</button></p><p>Title Color <span className="proposal-color-dot"/></p><p>Text Color <span className="proposal-color-dot"/></p><p>Background Color <span className="proposal-color-dot is-white"/></p><p>Bottom Border Color <span className="proposal-color-dot is-border"/></p><p>Bottom Border Width <span>1</span></p><h3>Global Styles</h3><p>Font <span>Brawler</span></p></div></aside></div>
    {preview&&<Dialog className="proposal-preview-dialog" title="Proposal Preview" onClose={()=>setPreview(false)}><ProposalDocument proposal={proposal}/></Dialog>}
  </div>;
}
