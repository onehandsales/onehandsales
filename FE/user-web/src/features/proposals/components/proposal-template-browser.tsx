import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n/use-locale";
import { useProposalMutation } from "../hooks/use-proposal-mutation";
import { useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { proposalTemplates } from "../data/proposal-templates";
import type { ProposalTemplate } from "../model/proposal-types";
import { ProposalDocument } from "./proposal-document";

const industryOptions = [
  ["All Templates", "proposal.allTemplates"], ["Marketing", "service.indMarketing"], ["Design", "service.indDesign"],
  ["Consulting", "service.indConsulting"], ["Arts & Entertainment", "proposal.indArts"], ["Accounting & Finance", "service.indFinance"],
  ["Development", "service.indDevelopment"], ["Architecture", "service.indArchitecture"], ["Writing", "service.indWriting"],
  ["Coaching", "service.indCoaching"], ["Construction", "proposal.indConstruction"], ["Beauty & Self-care", "proposal.indBeauty"],
  ["Event Planning", "proposal.indEvent"], ["Real Estate", "proposal.indRealEstate"], ["Photography", "proposal.indPhotography"],
  ["Education", "proposal.indEducation"], ["Human Resources", "proposal.indHuman"], ["Legal", "service.indLegal"],
  ["Health", "proposal.indHealth"], ["Food", "proposal.indFood"], ["Other", "proposal.indOther"],
] as const;
const typeOptions = [["All Templates", "proposal.allTemplates"], ["Proposal", "proposal.listColumn"]] as const;

// 기능 : 템플릿 탐색·미리보기·선택은 문서 생성과 분리된 초안 단계로 처리한다.
export function ProposalTemplateBrowser({onSelect,onClose}:{onSelect(template:ProposalTemplate):void;onClose():void}){
  const { t } = useLocale();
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
  return <Dialog key={preview?.id ?? "catalog"} className="proposal-template-browser"
    title={preview ? t({ key: "proposal.previewing", values: { name: preview.name } }) : t({ key: "proposal.selectTemplate" })} onClose={close}>
    {preview ? <>
      <div className="proposal-preview-bar">
        <Button variant="secondary" onClick={() => show(null)}>‹ {t({ key: "proposal.allTemplates" })}</Button>
        <Button className="proposal-primary" onClick={() => select(preview)}>{t({ key: "proposal.useTemplate" })}</Button>
      </div>
      <ProposalDocument template={preview} />
    </> : <div className="proposal-catalog">
      <aside>
        <div className="proposal-catalog-tabs">
          {([["Type", "proposal.kind"], ["Industry", "proposal.industry"]] as const).map(([name, key]) =>
            <button type="button" aria-pressed={tab === name} key={name} onClick={() => { if (active()) setTab(name); }}>{t({ key })}</button>)}
        </div>
        <div className="proposal-catalog-filters">
          {(tab === "Type" ? typeOptions : industryOptions).map(([name, key]) => <button type="button" className={selectedFilter === name ? "selected" : ""}
            aria-pressed={selectedFilter === name} key={name} onClick={() => selectFilter(name)}>
            {t({ key })}<span>{name === "All Templates" || name === "Proposal" ? catalog.length : catalog.filter(row => row.industry === name).length}</span>
          </button>)}
        </div>
      </aside>
      <div>
        <label className="proposal-template-search"><Search size={19} aria-hidden="true" />
          <input aria-label={t({ key: "proposal.templateSearch" })} value={search} placeholder={t({ key: "proposal.templateSearchHint" })}
            onChange={event => { if (active()) setSearch(event.target.value); }} />
          {search && <button type="button" aria-label={t({ key: "proposal.templateClear" })}
            onClick={event => { if (active()) { event.currentTarget.parentElement?.querySelector("input")?.focus(); setSearch(""); } }}>
            <X size={18} aria-hidden="true" />
          </button>}
        </label>
        <div className="proposal-template-grid">
          {visible.map(row => <article key={row.id}>
            <button type="button" className="proposal-template-thumbnail" aria-label={t({ key: "proposal.previewTemplate", values: { name: row.name } })}
              disabled={!row.available} onClick={() => show(row)}>
              {row.cover && <div className="proposal-header-art" aria-hidden="true" />}
              <strong>{row.name}</strong>
              {row.available && row.sections.slice(0, 2).map(section => <p key={section.id}>{section.title}</p>)}
            </button>
            <Button variant={row.available ? "secondary" : "quiet"} disabled={!row.available} className="proposal-link" onClick={() => select(row)}>
              {t({ key: row.available ? row.cover ? "proposal.useTemplate" : "proposal.scratch" : "proposal.templateUnavailable" })}
            </Button>
          </article>)}
        </div>
        {!visible.length && <p role="status">{t({ key: "proposal.templateNoMatch" })}</p>}
      </div>
    </div>}
  </Dialog>;
}
