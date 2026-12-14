import { useLocale } from "@/lib/i18n/use-locale";
import { templateLabel } from "../data/template-copy";
import { invoiceTemplateSummary } from "../data/invoice-template-copy";
import type { MouseEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import { Dialog } from "@/components/ui/dialog";
import { Check, ArrowRight, UserRoundPlus, SquareCheck, UsersRound, BriefcaseBusiness, Settings, CircleDollarSign, Clock } from "lucide-react";
import { SignupLink, usePublicOrigin } from "@/features/public-web";
import { useTemplateNotice } from "../hooks/use-template-notice";
import { InvoiceDownloads } from "./invoice-downloads";
import { templates } from "../data/template-catalog";
import observed from "../data/invoice-copy.json";

import { useTemplateIntent } from "../hooks/use-template-origin";

type CopyTitle = keyof typeof observed;
const varieties: CopyTitle[] = ["Blank Invoice Template", "Custom Invoice Template", "Printable Invoice Template"];
const formats: CopyTitle[] = ["Word Invoice Template", "Google Docs Invoice Template", "PDF Invoice Template", "Excel Invoice Template"];
const related: CopyTitle[] = ["Free Work Invoice Template", "Free Retainer Invoice Template", "Free Photography Invoice Templates", "Free Graphic Design Invoice Templates", "Free Pro Forma Invoice Templates"];
// 근거 : Invoice templates 10의 첫 장점은 배지 대신 사각 체크 아이콘이며 정확한 획·치수는 시각 검증 대기다.
const benefits = [{ title: "Lasting Impression on Clients", Icon: SquareCheck }, { title: "Increased Likelihood of Referrals", Icon: UsersRound }, { title: "Importance of Professionalism", Icon: BriefcaseBusiness }, { title: "Tracking when Clients View the Invoice", Icon: Settings }, { title: "Setting up Online Payments", Icon: CircleDollarSign }, { title: "Time Saved Creating an Invoice", Icon: Clock }];

// 기능 : 원본 본문에서 관찰한 세 링크만 로컬 상세로 연결하고 제목 링크와 구분한다.
function InvoiceCopy({ title }: { title: CopyTitle }) {
  const { locale, t } = useLocale();
  const origin = usePublicOrigin();
  const linked = ["Printable Invoice Template", "Contractor Invoice Template", "Freelance Invoice Template"].includes(title);
  const link = linked ? observed[title].links[0] : undefined;
  // 기능 : 확인된 본문 링크 위치에만 출발 이력을 붙이고 다른 설명은 그대로 유지한다.
  function paragraph(text: string) {
    const index = link ? text.indexOf(link.text) : -1;
    return <p key={text}>{link && index >= 0 ? <>{text.slice(0, index)}<Link className="invoice-inline-link" to={new URL(link.href).pathname.replace(/\/$/, "")} state={{ templateOrigin: origin }}>{link.text}</Link>{text.slice(index + link.text.length)}</> : text}</p>;
  }
  const source = observed[title].paragraphs.filter(text => text !== "Invoices").map(paragraph);
  const summary = invoiceTemplateSummary(title, locale);
  return summary ? <><p>{summary}</p><details className="invoice-reference"><summary>{t({ key: "commercialSite.referenceOriginal" })}</summary><div lang="en">{source}</div></details></> : <div lang="en">{source}</div>;
}

// 기능 : Word 비교의 관찰된 링크를 표시하고 미확인 목적지는 로컬 안내로 구분한다.
function InvoiceComparisonItem({ text }: { text: string }) {
  const { t } = useLocale();
  const { notice: open, openNotice, closeNotice: closeBoundary } = useTemplateNotice<boolean>();
  const headingEnd = text.indexOf(":") + 1;
  const label = "invoicing software";
  const position = text.startsWith("Limited Features:") ? text.indexOf(label) : -1;
  // 기능 : 목적지 근거가 없는 링크의 로컬 안내를 연다.
  function openBoundary(event: MouseEvent<HTMLButtonElement>) { openNotice(true, event.currentTarget); }
  return <li><strong>{text.slice(0, headingEnd)}</strong>{position < 0 ? text.slice(headingEnd) : <>{text.slice(headingEnd, position)}<button type="button" className="invoice-inline-link" onClick={openBoundary}>{label}</button>{text.slice(position + label.length)}</>}
    {open && <Dialog title={t({ key: "publicTemplates.software" })} onClose={closeBoundary}><p>{t({ key: "resources.linkMissing" })}</p><button type="button" className="public-button" onClick={closeBoundary}>{t({ key: "publicTemplates.backInvoice" })}</button></Dialog>}
  </li>;
}

// 기능 : 관찰된 청구서 소개·파일 형식·사용 사례를 조립하고 업무 기능은 로컬 인계로 구분한다.
export function InvoiceTemplate() {
  const { locale, t } = useLocale();
  const location = useLocation();
  const origin = usePublicOrigin();
  const options = useTemplateIntent({ id: "invoice-template", path: "/invoice-template", title: "Invoice Template", type: "Invoices" });
  return <div className="invoice-template public-container">
    <section className="invoice-template-hero"><div><h1>{t({ key: "publicTemplates.invoiceTitle" })}</h1><p>{t({ key: "publicTemplates.invoiceIntro" })}</p><div className="invoice-hero-actions"><SignupLink source="invoice-with-bonsai" className="public-button invoice-outline" intentOptions={options}>{t({ key: "publicTemplates.invoiceUse" })}</SignupLink><Link className="public-button" to={{ pathname: location.pathname, search: location.search, hash: "#download-invoice" }} state={location.state}>{t({ key: "publicTemplates.filesGet" })}</Link></div></div><img src="/bonsai-template/invoice-hero-observed.png" alt={t({ key: "publicTemplates.invoiceExample" })} /></section>
    <section className="invoice-concept"><h2>{t({ key: "publicTemplates.invoiceDefinition" })}</h2><div><InvoiceCopy title="What is an Invoice Template and Who Should Use it?" /></div><Link to="/invoice-generator" className="invoice-generator-link">{t({ key: "publicTemplates.invoiceOnline" })} <ArrowRight aria-hidden="true" /></Link></section>
    <section className="invoice-download-section"><h2>{t({ key: "publicTemplates.invoiceFiles" })}</h2><p>{t({ key: "publicTemplates.invoiceFilesNote" })}</p><div className="invoice-varieties">{varieties.map(title => <article key={title}><h3><Check aria-hidden="true" /><Link state={{ templateOrigin: origin }} to={`/invoice-template/${title.split(" ")[0]?.toLowerCase()}`}>{templateLabel(title, locale)}</Link></h3><InvoiceCopy title={title} /></article>)}</div><InvoiceDownloads /></section>
    <section className="invoice-formats" aria-label={t({ key: "publicTemplates.invoiceFormats" })}>{formats.map(title => <article key={title}><h3><Check aria-hidden="true" />{templateLabel(title, locale)}</h3><InvoiceCopy title={title} /></article>)}</section>
    <section className="invoice-industries" aria-label={t({ key: "publicTemplates.invoiceExamples" })}>{[{ title: "Contractor Invoice Template" as const, image: "652d2a0529f6f7d9d27d1d5e.webp", path: "/a/independent-contractor-invoice" }, { title: "Freelance Invoice Template" as const, image: "652d2a06161daabd6b7d7038.webp", path: "/a/freelance-invoice-template" }].map(item => <article key={item.title}><div><h2>{templateLabel(item.title, locale)}</h2><InvoiceCopy title={item.title} /><Link state={{ templateOrigin: origin }} to={item.path} className="public-button">{t({ key: "publicTemplates.get" })}</Link></div><img src={`/bonsai-template/${item.image}`} alt={t({ key: "publicTemplates.invoiceExample" })} loading="lazy" /></article>)}</section>
    <section className="invoice-related"><h2>{t({ key: "publicTemplates.invoiceFiles" })}</h2><div>{related.map(title => <article key={title}><p><UserRoundPlus aria-hidden="true" />{templateLabel("Task management", locale)}</p><h3>{templateLabel(title, locale)}</h3><InvoiceCopy title={title} /><Link state={{ templateOrigin: origin }} to={templates.find(item => item.title === title)?.path ?? "/templates?type=Invoices"} className="public-text-link">{t({ key: "publicTemplates.get" })} <ArrowRight aria-hidden="true" size={17}/></Link></article>)}</div></section>
    <section className="invoice-benefits"><h2>{t({ key: "publicTemplates.invoiceBenefits" })}</h2><div>{benefits.map(({ title, Icon }) => <article key={title}><Icon aria-hidden="true" /><h3>{templateLabel(title, locale)}</h3>{title in observed ? <InvoiceCopy title={title as CopyTitle} /> : null}</article>)}</div></section>
    <section className="invoice-format-comparison"><h3>{t({ key: "publicTemplates.invoiceComparison" })}</h3><InvoiceCopy title="Word Template: Pros and Cons" /><div>{observed["Word Template: Pros and Cons"].lists.map((list, index) => <article key={index}><h4>{t({ key: index ? "publicTemplates.cons" : "publicTemplates.pros" })}</h4><ul lang="en">{list.map(text => <InvoiceComparisonItem key={text} text={text} />)}</ul></article>)}</div><h3>{t({ key: "publicTemplates.excelComparison" })}</h3></section>
  </div>;
}
