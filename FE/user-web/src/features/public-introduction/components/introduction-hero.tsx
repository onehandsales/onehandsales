import { useState } from "react";
import { FileText, FolderKanban, UsersRound } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { PublicAudiences, SignupForm, SignupLink, publicLabel } from "@/features/public-web";
import { useLocale } from "@/lib/i18n/use-locale";
import type { IntroductionContent } from "../data/introduction-data";

const heading = {
  crm: ["introCrm", "introCrmBody"],
  consulting: ["introConsulting", "introConsultingBody"],
  "small-businesses": ["introBusiness", "introBusinessBody"],
} as const;

// 기능 : 데모의 기존 안내와 닫기·초점 복귀를 제공한다.
function DemoLink() {
  const [open, setOpen] = useState(false);
  const { t } = useLocale();
  return <><button type="button" className="public-button intro-outline" onClick={() => setOpen(true)}>{t({ key: "publicSite.demo" })}</button>
    {open && <Dialog title={t({ key: "publicSite.demo" })} onClose={() => setOpen(false)}>
      <p>{t({ key: "publicSite.demoUnavailable" })}</p>
      <button type="button" className="public-button" onClick={() => setOpen(false)}>{t({ key: "publicSite.backIntroduction" })}</button>
    </Dialog>}</>;
}

// 기능 : 고객군별 제품 소개와 기존 가입 진입을 표시하며 이메일 초안을 유지한다.
export function IntroductionHero({ page }: { page: IntroductionContent }) {
  const { locale, t } = useLocale();
  const [title, description] = heading[page.id];
  return <section className="intro-hero onehand-intro-hero">
    <div className="public-wide onehand-hero-grid">
      <div className="onehand-hero-copy">
        <h1>{t({ key: `publicSite.${title}` })}</h1>
        <p>{t({ key: `publicSite.${description}` })}</p>
        {page.id === "small-businesses" ? <div className="intro-hero-actions onehand-actions">
          <SignupLink source="small-businesses-hero">{t({ key: "publicSite.startFree" })}</SignupLink><DemoLink/>
        </div> : <SignupForm source={`${page.id}-email`} placeholder={t({ key: "publicSite.workEmail" })}/>}
      </div>
      {page.id === "crm" ? <div className="onehand-intro-workflow">
        <div><UsersRound size={24} aria-hidden="true"/>{publicLabel("Client Management", locale)}</div>
        <div><FolderKanban size={24} aria-hidden="true"/>{publicLabel("Project Management", locale)}</div>
        <div><FileText size={24} aria-hidden="true"/>{publicLabel("Contracts", locale)} · {publicLabel("Invoices", locale)}</div>
      </div> : <div className="onehand-hero-visual">
        <img src="/brand/onehand-workspace.webp" width="1320" height="880" alt={t({ key: "publicSite.heroPhoto" })}/>
      </div>}
    </div>
    <PublicAudiences/>
  </section>;
}
