import { ChartNoAxesColumn, Check, FileText, FolderKanban, Landmark, Palette, UsersRound } from "lucide-react";
import { useLocale } from "@/lib/i18n/use-locale";

type IllustrationKind = "clients" | "work" | "finance" | "documents" | "branding" | "banking" | "accounting";
const illustrationIcons = { clients: UsersRound, work: FolderKanban, finance: FileText, documents: FileText, branding: Palette, banking: Landmark, accounting: ChartNoAxesColumn };

// 기능 : 고객·업무·청구의 연결을 실제 업무 데이터와 분리된 장식용 제품 일러스트로 표현한다.
export function ProductIllustration({ kind, label }: { kind: IllustrationKind; label?: string }) {
  const { t } = useLocale();
  const Icon = illustrationIcons[kind];
  const category = kind === "clients" || kind === "work" ? kind : "finance";
  return <div className={`public-product-art is-${kind}`} aria-hidden="true">
    <div className="public-art-orbit"/>
    <div className="public-art-sheet">
      <div className="public-art-sheet-head"><span className="public-art-app-icon"><Icon size={22}/></span><strong>{label ?? t({ key: `publicSite.${category}` })}</strong><span className="public-art-dots">···</span></div>
      {kind === "clients" ? <div className="public-art-people">{[0, 1, 2].map(index => <div className="public-art-person" key={index}>
        <span className={`public-art-avatar avatar-${index}`}><UsersRound size={22}/></span>
        <span className="public-art-lines"><i/><i/></span><span className="public-art-status"/>
      </div>)}</div> : kind === "work" ? <div className="public-art-board">{[0, 1, 2].map(column => <div key={column}>
        <i className="public-art-column-title"/>{[0, 1].map(row => <div className="public-art-task" key={row}><i/><i/><span><Check size={12}/></span></div>)}
      </div>)}</div> : kind === "banking" ? <div className="public-art-bank"><Landmark size={88} strokeWidth={1.3}/><div className="public-art-lines"><i/><i/></div></div>
        : kind === "accounting" ? <div className="public-art-chart">{[36, 55, 43, 70, 60, 86].map((height, index) => <i key={index} style={{ height: `${height}%` }}/>)}</div>
        : kind === "documents" || kind === "branding" ? <div className="public-art-document">
          {kind === "branding" ? <div className="public-art-document-brand"><img src="/brand/logo-mark.svg" alt="" width="28" height="28"/>OneHand CRM</div> : <FileText size={36} strokeWidth={1.3}/>}
          <div className="public-art-lines"><i/><i/></div><div className="public-art-document-lines"><i/><i/><i/><i/></div><div className="public-art-signature"/>
        </div> : <div className="public-art-invoice">
        <FileText size={36} strokeWidth={1.3}/><div className="public-art-lines"><i/><i/></div>
        <div className="public-art-invoice-rows">{[0, 1, 2].map(row => <div key={row}><i/><i/></div>)}</div>
        <div className="public-art-invoice-total"><i/><i/></div>
      </div>}
    </div>
    <div className="public-art-seal">{kind === "banking" ? <Landmark size={28}/> : <Check size={28} strokeWidth={3}/>}</div>
    <div className="public-art-floating"><Icon size={24}/><span className="public-art-lines"><i/><i/></span></div>
  </div>;
}
