import { Link, useLocation, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n/use-locale";
import { clientTagLabel } from "../model/client-display";
import { ArrowLeft,Copy,Info,Mail,MoreHorizontal } from "lucide-react";
import type { ReactNode } from "react";
import { useState } from "react";
import { useClientEntry } from "../hooks/use-client-entry";
import type { ClientCompany,ClientData } from "../model/client-types";
import { ClientFieldValues } from "./client-field-values";
import { ClientImageControl } from "./client-image-control";
import { previewReturnPath } from "@/features/preview";
// 기능 : 고객 요약과 업무별 보기를 URL에 연결해 후속 업무에서 같은 고객·보기로 돌아오게 한다.
export function ClientDetail({ client, data, onUnavailable, onUpdated, projectPanel, invoicePanel, formPanel }: { client: ClientCompany; data: ClientData; onUnavailable: (name: string) => void; projectPanel: ReactNode; invoicePanel: ReactNode; formPanel: ReactNode; onUpdated: () => void }) {
  const { t, locale } = useLocale();
  const entry = useClientEntry(); const [copyMessage, setCopyMessage] = useState<"copied" | "copyFailed" | null>(null);
  const location = useLocation(); const [params] = useSearchParams();
  const views = ["projects", "invoices", "forms", "info"] as const;
  const view = views.find(value => value === params.get("section")) ?? "projects";
  const from = (location.state as { clientListFrom?: unknown } | null)?.clientListFrom;
  const returnPath = typeof from === "string" && /^\/app\/clients\/*(?:[?#]|$)/i.test(from) && previewReturnPath(from) === from
    ? from
    : "/app/clients";
  // 기능 : 고객 보기만 변경하고 원래 고객 목록·검색·복귀 문맥은 보존한다.
  function viewPath(value: string) { const next = new URLSearchParams(params); if (value === "projects") next.delete("section"); else next.set("section", value); return { pathname: location.pathname, search: next.toString(), hash: location.hash }; }
  const contact = data.contacts.find(value => value.id === client.defaultContactId);
  // 기능 : 연락처 이메일을 로컬 클립보드에 복사하고 브라우저 실패를 안내한다.
  async function copyEmail() { if (!entry.isCurrent() || !contact) return; try { await navigator.clipboard.writeText(contact.email); if (entry.isCurrent()) setCopyMessage("copied"); } catch { if (entry.isCurrent()) setCopyMessage("copyFailed"); } }
  return <div className="client-detail">
    <Link className="client-back" to={returnPath} state={location.state?.clientListState}><ArrowLeft size={18} aria-hidden="true" />{t({ key: "workspace.backClients" })}</Link>
    <header className="client-detail-heading">
      <ClientImageControl client={client} onUpdated={onUpdated} />
      <div className="client-identity">
        <h1>{client.displayName}</h1>
        {client.tagIds.length > 0 && <div className="client-identity-tags">{data.tags.filter(tag => client.tagIds.includes(tag.id)).map(tag => <span key={tag.id} className="client-tag">{clientTagLabel(tag, locale)}</span>)}</div>}
      </div>
    </header>
    <div className="client-detail-grid">
      {contact && (
        <aside className="client-summary-contact" aria-label={t({ key: "clientDetail.defaultContact" })}>
          <Mail className="ui-icon" aria-hidden="true" />
          <div>
            <p>{t({ key: "clientDetail.defaultContact" })}</p>
            <strong>{contact.name}</strong>
            <span>{contact.email}</span>
          </div>
        </aside>
      )}
      <div className="client-detail-work">
        <nav className="client-work-tabs" aria-label={t({ key: "workspace.clientWork" })}>{views.map(value => <Link key={value} to={viewPath(value)} state={{ ...location.state, createdClientId: undefined }} preventScrollReset data-client-work-tab="" aria-current={view === value ? "page" : undefined}>{t({ key: `workspace.${value}` })}</Link>)}</nav>
        <div className="client-work-panel" role="region" aria-label={t({ key: "workspace.projects" })} hidden={view !== "projects"}>{projectPanel}</div>
        <div className="client-work-panel" role="region" aria-label={t({ key: "workspace.invoices" })} hidden={view !== "invoices"}>{invoicePanel}</div>
        <div className="client-work-panel" role="region" aria-label={t({ key: "workspace.forms" })} hidden={view !== "forms"}>{formPanel}</div>
        <div className="client-work-panel" role="region" aria-label={t({ key: "workspace.info" })} hidden={view !== "info"}>
          <div className="client-info-panels"><section className="client-contact-card"><div className="client-contact-status"><span><span aria-hidden="true">● </span>{t({ key: "clientDetail.active" })}</span><button aria-label={t({ key: "clientDetail.statusActions" })} onClick={() => onUnavailable("Client status")}><MoreHorizontal /></button></div><div className="client-contact"><button className="client-contact-menu" aria-label={t({ key: "clientDetail.contactActions" })} onClick={() => onUnavailable("Contact actions")}><MoreHorizontal size={21} /></button><h2>{contact?.name}</h2><div className="client-contact-email"><span title={contact?.email}>{contact?.email}</span><button aria-label={t({ key: "clientDetail.copyEmail" })} onClick={() => void copyEmail()}><Copy size={18} /></button></div><p><span aria-hidden="true">✓ </span>{t({ key: "clientDetail.defaultContact" })}</p>{copyMessage && <p role="status">{t({ key: `clientDetail.${copyMessage}` })}</p>}</div><Button variant="secondary" className="client-contact-add" onClick={() => onUnavailable("Add New Contact")}>{t({ key: "clientDetail.addContact" })}</Button></section>
          <ClientFieldValues clientId={client.id} data={data} onUnavailable={onUnavailable} />
          <section><div className="client-panel-title"><h2>{t({ key: "clientDetail.notes" })} <Info size={14} aria-hidden="true" /></h2><button className="client-pill" onClick={() => onUnavailable("Client notes")}>{t({ key: "clientDetail.edit" })}</button></div><div className="client-empty client-empty-notes">{t({ key: "clientDetail.noNotes" })}</div></section></div>
        </div>
      </div>
    </div>
  </div>;
}
