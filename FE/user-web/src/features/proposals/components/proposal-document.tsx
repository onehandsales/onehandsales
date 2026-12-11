import { useLocale } from "@/lib/i18n/use-locale";
import { formatDateOnly } from "@/lib/i18n/formatters";
import { servicePrice } from "@/features/services";
import { initialProposalStyle, proposalCssColor } from "../model/proposal-style";
import { useEffect, useState } from "react";
import type { Proposal, ProposalPackage, ProposalTemplate } from "../model/proposal-types";
import { proposalAmount } from "../model/proposal-values";

// 기능 : 로컬 로고 파일은 객체 URL 수명 안에서만 표시하며 업로드하지 않는다.
function ProposalLogo({ file }: { file: File | null }) {
  const { t } = useLocale();
  const [url, setUrl] = useState("");
  useEffect(function localLogo() {
    setUrl("");
    if (!file || typeof URL.createObjectURL !== "function") return;
    const value = URL.createObjectURL(file);
    setUrl(value);
    return function cleanup() { URL.revokeObjectURL(value); };
  }, [file]);
  return url ? <img className="proposal-logo" src={url} alt={t({ key: "proposal.logo" })} /> : null;
}

// 기능 : 표지 파일 객체 URL은 컴포넌트 수명에서만 유지한다.
function ProposalCover({ file, theme }: { file: File | null; theme: string }) {
  const { t } = useLocale();
  const [url, setUrl] = useState("");
  useEffect(function localCover() {
    setUrl("");
    if (!file || typeof URL.createObjectURL !== "function") return;
    const next = URL.createObjectURL(file);
    setUrl(next);
    return function cleanup() { URL.revokeObjectURL(next); };
  }, [file]);
  return url ? <img className="proposal-header-art proposal-local-cover" src={url} alt={t({ key: "proposal.coverAlt" })} /> :
    <div className={`proposal-header-art proposal-cover-${theme.toLowerCase()}`} role="img" aria-label={t({ key: "proposal.coverTheme", values: { name: theme } })} />;
}

// 기능 : 템플릿과 저장 문서에서 같은 본문·브랜드를 표시하고 편집기를 열 때만 항목에 조작을 제공한다.
export function ProposalDocument({ proposal, template, onEditItem, disableItemEditing = false }: { proposal?: Proposal; template?: ProposalTemplate; onEditItem?: (item: ProposalPackage) => void; disableItemEditing?: boolean }) {
  const { t, locale } = useLocale();
  const row = proposal ?? template;
  if (!row) return null;
  const sender = proposal?.sender ?? { name: t({ key: "proposal.sampleCompany" }), email: "" };
  const recipient = proposal?.recipient ?? { name: t({ key: "proposal.sampleClient" }), email: "" };
  const style = proposal?.style ?? initialProposalStyle();
  const sentAt = proposal?.deliveries[0]?.sentAt;
  const acceptedAt = proposal?.acceptance?.acceptedAt;
  const currency = proposal?.currency ?? "USD";
  const notes = row.sections.filter(section => section.id.split(":").at(-1) === "notes");

  // 기능 : 실제 발송·수락 시점의 UTC 날짜만 표시하고 아직 기록이 없는 날짜는 비워 둔다.
  function date(value?: number) {
    return value == null ? "—" : formatDateOnly(locale, new Date(value).toISOString().slice(0, 10));
  }

  return <article className={`proposal-document proposal-theme-${style.theme.toLowerCase()}`} style={{ color: proposalCssColor(style.bodyText) }} data-proposal-id={proposal?.id}>
    {!style.imageHidden && (row.cover || style.image) && <ProposalCover file={style.image} theme={style.theme} />}
    <header className="proposal-document-header" style={{ background: proposalCssColor(style.background), borderBottom: `${style.borderWidth}px solid ${proposalCssColor(style.border)}` }}>
      {proposal && <ProposalLogo file={proposal.branding.logo} />}
      <h1 style={{ color: proposalCssColor(style.title) }}>{row.title}</h1>
      <div className="proposal-dates" style={{ color: proposalCssColor(style.headerText) }}>
        <span>{t({ key: "proposal.sentOn" })} <i>{date(sentAt)}</i></span>
        <span>{t({ key: "proposal.acceptedOn" })} <i>{date(acceptedAt)}</i></span>
      </div>
    </header>
    <div className="proposal-parties" style={{ color: proposalCssColor(style.headerText) }}>
      <div><small>{t({ key: "proposal.from" })}</small><p>{sender.name}</p>{sender.email && <p>{sender.email}</p>}</div>
      <div><small>{t({ key: "proposal.to" })}</small><p>{recipient.name}</p>{recipient.email && <p>{recipient.email}</p>}</div>
    </div>
    {row.sections.filter(section => !notes.includes(section)).map(section => <section key={section.id}><h2>{section.title}</h2><p>{section.text}</p></section>)}
    {!!row.packages.length && <section className="proposal-packages">
      <h2>{t({ key: "proposal.fees" })}</h2>
      {row.packages.map(item => <div key={item.id} data-package-id={item.id}>
        <div><strong>{item.title}</strong>{item.description && <p className="proposal-package-description">{item.description}</p>}</div>
        <span>{item.unit ? servicePrice({ currency, priceMinor: item.amountMinor, unit: item.unit }, locale) : proposalAmount({ packages: [item], currency }, locale)}</span>
        {onEditItem && <button type="button" className="button button--quiet" disabled={disableItemEditing} data-proposal-item-edit={item.id} aria-label={t({ key: "proposal.editItem", values: { name: item.title } })}
          onClick={() => onEditItem(item)}>{t({ key: "service.rowEdit" })}</button>}
      </div>)}
      <p className="proposal-total">{t({ key: "proposal.total" })} {proposalAmount({ packages: row.packages, currency }, locale)} {currency}</p>
    </section>}
    {notes.map(section => <section key={section.id}><h2>{section.title}</h2><p>{section.text}</p></section>)}
  </article>;
}
