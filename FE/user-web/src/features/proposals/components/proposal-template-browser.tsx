import { useProposalMutation } from "../hooks/use-proposal-mutation";
import { useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { proposalTemplates } from "../data/proposal-templates";
import type { ProposalTemplate } from "../model/proposal-types";
import { ProposalDocument } from "./proposal-document";

// 기능 : 템플릿 탐색·미리보기·선택은 문서 생성과 분리된 초안 단계로 처리한다.
export function ProposalTemplateBrowser({onSelect,onClose}:{onSelect(template:ProposalTemplate):void;onClose():void}){
  const lifetime=useProposalMutation();const stage=useRef(0);const view=stage.current;
  const [catalog]=useState(proposalTemplates);const [search,setSearch]=useState("");const [industry,setIndustry]=useState("Design");const [preview,setPreview]=useState<ProposalTemplate|null>(null);const [tab,setTab]=useState("Industry");const [type,setType]=useState("All Templates");
  const visible=catalog.filter(row=>(tab==="Type"||!industry||row.industry===industry)&&row.name.toLowerCase().includes(search.toLowerCase()));
  const selectedFilter=tab==="Type"?type:industry||"All Templates";
  // 기능 : 이전 미리보기와 닫힌 탐색의 제어를 즉시 거부한다.
  function active(){return lifetime.current()&&stage.current===view;}
  // 기능 : 미리보기 전환은 탐색 입력과 별도의 세대로 격리한다.
  function show(row:ProposalTemplate|null){if(!active())return;stage.current++;setPreview(row);}
  // 기능 : 현재 템플릿 선택을 한 번만 부모 초안으로 인계한다.
  function select(row:ProposalTemplate){if(active()&&lifetime.close())onSelect(row);}
  // 기능 : 현재 탐색 닫기를 한 번만 인계한다.
  function close(){if(active()&&lifetime.close())onClose();}
  // 기능 : 현재 보이는 필터 종류만 변경하고 다른 탭의 선택은 독립 보존한다.
  function selectFilter(name:string){if(!active())return;if(tab==="Type")setType(name);else setIndustry(name==="All Templates"?"":name);}
  return <Dialog key={preview?.id??"catalog"} className="proposal-template-browser" title={preview?`Previewing: ${preview.name}`:"Select a Template"} onClose={close}>
    {preview?<><div className="proposal-preview-bar"><button onClick={()=>show(null)}>‹ All Templates</button><button className="proposal-primary" onClick={()=>select(preview)}>Use Template</button></div><ProposalDocument template={preview}/></>:<div className="proposal-catalog"><aside><p>Get a headstart with one of our customizable templates.</p><div className="proposal-catalog-tabs">{["Type","Industry"].map(name=><button aria-pressed={tab===name} key={name} onClick={()=>{if(active())setTab(name);}}>{name}</button>)}</div>{(tab==="Type"?["All Templates","Proposal"]:["All Templates","Marketing","Design","Consulting","Arts & Entertainment","Accounting & Finance","Development","Architecture","Writing","Coaching","Construction","Beauty & Self-care","Event Planning","Real Estate","Photography","Education","Human Resources","Legal","Health","Food","Other"]).map(name=><button className={selectedFilter===name?"selected":""} aria-pressed={selectedFilter===name} key={name} onClick={()=>selectFilter(name)}>{name}<span>{name==="All Templates"||name==="Proposal"?catalog.length:catalog.filter(row=>row.industry===name).length}</span></button>)}</aside><div><label className="proposal-template-search"><Search size={22}/><input aria-label="Search proposal templates" value={search} placeholder="Search templates" onChange={event=>{if(active())setSearch(event.target.value);}}/><button aria-label="Clear proposal template search" onClick={()=>{if(active())setSearch("");}}><X size={20}/></button></label><p className="proposal-catalog-note">Available samples: Creative Design Brief and Blank Proposal.</p><div className="proposal-template-grid">{visible.map(row=><article key={row.id}><button className="proposal-template-thumbnail" aria-label={`Preview ${row.name}`} disabled={!row.available} onClick={()=>show(row)}><div className={row.cover?"proposal-header-art":""}/><strong>{row.title}</strong><small>Sent: -------  Accepted: -------</small><p>FROM:         TO:</p><p>Overview &amp; Goals</p><p>Timeline</p></button><strong>{row.name}</strong><button disabled={!row.available} className="proposal-link" onClick={()=>select(row)}>{row.available?row.cover?"Use Template":"Start from scratch":"Template details unavailable"}</button></article>)}</div>{!visible.length&&<p role="status">No templates match your search.</p>}</div></div>}
  </Dialog>;
}
