import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { useLocale } from "@/lib/i18n/use-locale";
import { clientTagLabel } from "../model/client-display";
import { ClientAvatar } from "./client-avatar";
import { useEffect, useRef, useState, type ChangeEvent, type CompositionEvent } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Search, ListFilter, MoreHorizontal, ChevronsUpDown } from "lucide-react";
import type { ClientData } from "../model/client-types";
import { useClientEntry } from "../hooks/use-client-entry";
// 기능 : 같은 고객·기본 연락처 원본을 URL 검색·정렬과 목록 상세 링크로 표시한다.
export function ClientList({ data, onUnavailable }: { data: ClientData; onUnavailable: (name: string) => void }) {
  const { t, locale } = useLocale();
  const entry = useClientEntry();
  const [params] = useSearchParams(); const location = useLocation(); const navigate = useNavigate(); const search = params.get("q") ?? ""; const sort = ["name-asc", "name-desc", "contact-asc", "contact-desc"].includes(params.get("sort") ?? "") ? params.get("sort")! : "";
  const [draft, setDraft] = useState<{ entry: string; value: string } | null>(null); const compositionEntry = useRef<string | null>(null);
  const inputValue = draft?.entry === location.key ? draft.value : search;
  // 기능 : 이력을 떠난 조합 초안을 폐기하여 뒤로 돌아와도 미확정 입력이 복원되지 않게 한다.
  useEffect(function discardMovedSearch() { setDraft(null); compositionEntry.current = null; }, [entry.key]);
  const rows = data.clients.filter(client => { const contact = data.contacts.find(value => value.id === client.defaultContactId); return [client.displayName, contact?.name, contact?.email].some(value => value?.toLocaleLowerCase().includes(search.toLocaleLowerCase())); }).sort((a, b) => sort ? (sort.startsWith("contact") ? (data.contacts.find(contact => contact.id === a.defaultContactId)?.name ?? "").localeCompare(data.contacts.find(contact => contact.id === b.defaultContactId)?.name ?? "") : a.displayName.localeCompare(b.displayName)) * (sort.endsWith("desc") ? -1 : 1) : 0);
  const createQuery = new URLSearchParams(params); createQuery.set("create", "client");
  // 기능 : 검색·정렬 외의 주소와 상태를 보존하고 같은 값으로 새 이력을 만들지 않는다.
  function update(key: string, value: string) { if (!entry.isCurrent()) return; const next = new URLSearchParams(params); if (value) next.set(key, value); else next.delete(key); if (next.toString() === params.toString()) return; void navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { replace: key === "q", preventScrollReset: true, state: location.state }); }
  // 기능 : 조합 중 검색 초안은 현재 이력 안에만 두고 일반 입력만 URL에 적용한다.
  function changeSearch(event: ChangeEvent<HTMLInputElement>) { if (!entry.isCurrent()) return; const value = event.currentTarget.value; setDraft({ entry: location.key, value }); if (compositionEntry.current !== location.key) update("q", value); }
  // 기능 : 현재 이력에서 확정한 조합만 검색에 반영하고 이동 전 입력의 늦은 확정은 무시한다.
  function finishComposition(event: CompositionEvent<HTMLInputElement>) { if (!entry.isCurrent() || compositionEntry.current !== location.key) return; compositionEntry.current = null; setDraft(null); update("q", event.currentTarget.value); }
  return <div className="clients-body"><div className="client-list-tools"><div className="client-search"><Search size={20} aria-hidden="true" /><Field label={{ key: "clients.search" }} labelHidden placeholder={t({ key: "clients.searchPlaceholder" })} value={inputValue} onChange={changeSearch} onCompositionStart={() => { if (entry.isCurrent()) compositionEntry.current = location.key; }} onCompositionEnd={finishComposition} /></div><Button variant="secondary" onClick={() => onUnavailable("Client filters")}><ListFilter size={20} aria-hidden="true" />{t({ key: "clients.filters" })}</Button><Button variant="secondary" className="client-import" onClick={() => onUnavailable("Import CSV")}>{t({ key: "clients.import" })}</Button><Link className="button button--primary" to={{ search: createQuery.toString(), hash: location.hash }} state={location.state} preventScrollReset>{t({ key: "clients.new" })}</Link></div>
    <div className="client-table-scroll" role="region" aria-label={t({ key: "clients.table" })} tabIndex={0}><table className="client-table"><thead><tr><th aria-sort={sort.startsWith("name") ? sort.endsWith("desc") ? "descending" : "ascending" : "none"}><button onClick={() => update("sort", sort === "name-asc" ? "name-desc" : "name-asc")}>{t({ key: "clients.client" })}<ChevronsUpDown size={13} aria-hidden="true" /></button></th><th aria-sort={sort.startsWith("contact") ? sort.endsWith("desc") ? "descending" : "ascending" : "none"}><button onClick={() => update("sort", sort === "contact-asc" ? "contact-desc" : "contact-asc")}>{t({ key: "clients.contactName" })}<ChevronsUpDown size={13} aria-hidden="true" /></button></th><th>{t({ key: "clients.contactEmail" })}</th><th>{t({ key: "clients.tags" })}</th><th><span className="sr-only">{t({ key: "clients.actions" })}</span></th></tr></thead><tbody>{rows.map(client => { const contact = data.contacts.find(value => value.id === client.defaultContactId); return <tr key={client.id} data-client-id={client.id}><td><Link to={`/app/clients/${encodeURIComponent(client.id)}`} state={{ clientListFrom: location.pathname + location.search + location.hash }}><span className="client-avatar"><ClientAvatar client={client} /></span>{client.displayName}</Link></td><td>{contact?.name}</td><td className="client-email">{contact?.email}</td><td>{client.tagIds.length ? data.tags.filter(tag => client.tagIds.includes(tag.id)).map(tag => <span className="client-tag" key={tag.id}>{clientTagLabel(tag, locale)}</span>) : "–"}</td><td><button aria-label={t({ key: "clients.rowActions", values: { name: client.displayName } })} onClick={() => onUnavailable("Client actions")}><MoreHorizontal size={21} aria-hidden="true" /></button></td></tr>; })}</tbody></table></div>
    {!rows.length && <p role="status" className="client-empty-list">{t({ key: data.clients.length ? "clients.noMatches" : "clients.empty" })}</p>}
  </div>;
}
