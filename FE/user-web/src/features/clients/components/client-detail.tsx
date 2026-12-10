import { Copy,Info,MoreHorizontal } from "lucide-react";
import type { ReactNode } from "react";
import { useState } from "react";
import { useClientEntry } from "../hooks/use-client-entry";
import type { ClientCompany,ClientData } from "../model/client-types";
import { ClientFieldValues } from "./client-field-values";
import { ClientImageControl } from "./client-image-control";
// 기능 : 고객 상세의 회사·연락처·빈 업무 패널을 같은 ID에 연결하고 후속 행동 경계를 표시한다.
export function ClientDetail({ client, data, onUnavailable, onUpdated, projectPanel, invoicePanel, formPanel }: { client: ClientCompany; data: ClientData; onUnavailable: (name: string) => void; projectPanel: ReactNode; invoicePanel: ReactNode; formPanel: ReactNode; onUpdated: () => void }) {
  const entry = useClientEntry(); const [copyMessage, setCopyMessage] = useState("");
  const contact = data.contacts.find(value => value.id === client.defaultContactId);
  // 기능 : 연락처 이메일을 로컬 클립보드에 복사하고 브라우저 실패를 안내한다.
  async function copyEmail() { if (!entry.isCurrent() || !contact) return; try { await navigator.clipboard.writeText(contact.email); if (entry.isCurrent()) setCopyMessage("Email copied."); } catch { if (entry.isCurrent()) setCopyMessage("Copy unavailable. Select and copy the displayed email."); } }
  return <div className="client-detail"><header className="client-detail-heading"><ClientImageControl client={client} onUpdated={onUpdated} /><div><h1>{client.displayName}</h1>{data.tags.filter(tag => client.tagIds.includes(tag.id)).map(tag => <span key={tag.id} className="client-tag">{tag.name}</span>)}</div></header>
    <div className="client-detail-grid"><div className="client-main-panels">{projectPanel}<section><div className="client-panel-title"><h2>Notes <Info size={14} aria-hidden="true" /></h2><button className="client-pill" onClick={() => onUnavailable("Client notes")}>Edit</button></div><div className="client-empty client-empty-notes">No notes added yet.</div></section>{invoicePanel}</div>
    <aside className="client-side-panels"><section className="client-contact-card"><div className="client-contact-status"><span>● Active</span><button aria-label="Client status actions" onClick={() => onUnavailable("Client status")}><MoreHorizontal /></button></div><div className="client-contact"><button className="client-contact-menu" aria-label="Contact actions" onClick={() => onUnavailable("Contact actions")}><MoreHorizontal size={21} /></button><h2>{contact?.name}</h2><div className="client-contact-email"><span title={contact?.email}>{contact?.email}</span><button aria-label="Copy contact email" onClick={() => void copyEmail()}><Copy size={18} /></button></div><p>✓ Default Contact</p>{copyMessage && <p role="status">{copyMessage}</p>}</div><button className="client-contact-add" onClick={() => onUnavailable("Add New Contact")}>Add New Contact</button></section>
    <ClientFieldValues clientId={client.id} data={data} onUnavailable={onUnavailable} />
    {formPanel}</aside></div>
  </div>;
}
