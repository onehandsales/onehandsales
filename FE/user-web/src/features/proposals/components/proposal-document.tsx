import { useLocale } from "@/lib/i18n/use-locale";
import { servicePrice } from "@/features/services";
import { proposalDateLabel } from "../model/proposal-delivery";
import { initialProposalStyle, proposalCssColor } from "../model/proposal-style";
import { useEffect, useState } from "react";
import type { Proposal, ProposalTemplate } from "../model/proposal-types";
import { proposalAmount } from "../model/proposal-values";

// 기능 : 로컬 로고 파일은 객체 URL 수명 안에서만 표시하며 업로드하지 않는다.
function ProposalLogo({file}:{file:File|null}){const [url,setUrl]=useState("");useEffect(function localLogo(){setUrl("");if(!file||typeof URL.createObjectURL!=="function")return;const value=URL.createObjectURL(file);setUrl(value);return function cleanup(){URL.revokeObjectURL(value);};},[file]);return url?<img className="proposal-logo" src={url} alt="Company logo"/>:null;}
// 기능 : 표지 파일 객체 URL은 컴포넌트 수명에서만 유지한다.
function ProposalCover({file,theme}:{file:File|null;theme:string}){const [url,setUrl]=useState("");useEffect(function localCover(){setUrl("");if(!file||typeof URL.createObjectURL!=="function")return;const next=URL.createObjectURL(file);setUrl(next);return function cleanup(){URL.revokeObjectURL(next);};},[file]);return url?<img className="proposal-header-art proposal-local-cover" src={url} alt="Proposal cover"/>:<div className={`proposal-header-art proposal-cover-${theme.toLowerCase()}`} role="img" aria-label={`${theme} cover approximation`}/>;}
// 기능 : 템플릿 미리보기와 저장 문서가 같은 본문 렌더러를 사용하게 한다.
export function ProposalDocument({proposal,template}:{proposal?:Proposal;template?:ProposalTemplate}){
  const { locale } = useLocale();
  const row=proposal??template;if(!row)return null;const sender=proposal?.sender??{name:"Company name",email:"templates@hellobonsai.com"};const recipient=proposal?.recipient??{name:"Sample Client",email:"sampleclient@hellobonsai.com"};
  const style=proposal?.style??initialProposalStyle();
  return <article className={`proposal-document proposal-theme-${style.theme.toLowerCase()}`} style={{color:proposalCssColor(style.bodyText)}} data-proposal-id={proposal?.id}>
    {!style.imageHidden&&(row.cover||style.image)&&<ProposalCover file={style.image} theme={style.theme}/>}
    <header className="proposal-document-header" style={{background:proposalCssColor(style.background),borderBottom:`${style.borderWidth}px solid ${proposalCssColor(style.border)}`}}>{proposal&&<ProposalLogo file={proposal.branding.logo}/>}<h1 style={{color:proposalCssColor(style.title)}}>{row.title}</h1><div className="proposal-dates" style={{color:proposalCssColor(style.headerText)}}><span>Sent: <i>{proposal?.deliveries[0]?proposalDateLabel(new Date(proposal.deliveries[0].sentAt).toISOString().slice(0,10)):"-------"}</i></span><span>Accepted: <i>{proposal?.acceptance?proposalDateLabel(new Date(proposal.acceptance.acceptedAt).toISOString().slice(0,10)):"-------"}</i></span></div></header>
    <div className="proposal-parties" style={{color:proposalCssColor(style.headerText)}}><div><small>FROM:</small><p>{sender.name}</p><p>{sender.email}</p></div><div><small>TO:</small><p>{recipient.name}</p><p>{recipient.email}</p></div></div>
    {row.sections.filter(section=>section.id.split(":").at(-1)!=="notes").map(section=><section key={section.id}><h2>{section.title}</h2><p>{section.text}</p></section>)}
    {row.packages.length>0&&<section className="proposal-packages"><h2>Fee Summary</h2>{row.packages.map(item=><div key={item.id} data-package-id={item.id}><div><strong>{item.title}</strong>{item.description && <p className="proposal-package-description">{item.description}</p>}</div><span>{item.unit ? servicePrice({currency: "USD", priceMinor: item.amountMinor, unit: item.unit}, locale) : proposalAmount({packages:[item],currency:"USD"})}</span></div>)}<p className="proposal-total">Total {proposalAmount({packages:row.packages,currency:"USD"})} USD</p></section>}
    {row.sections.filter(section=>section.id.split(":").at(-1)==="notes").map(section=><section key={section.id}><h2>{section.title}</h2><p>{section.text}</p></section>)}
  </article>;
}
