import { SelectField } from "@/components/ui/select-field";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { useLocale } from "@/lib/i18n/use-locale";
import { clientTagLabel } from "../model/client-display";
import { ClientAvatar } from "./client-avatar";
import { useEffect, useRef, useState, type ChangeEvent, type CompositionEvent } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Search, ListFilter, MoreHorizontal, ChevronsUpDown, X } from "lucide-react";
import type { ClientCompany, ClientData } from "../model/client-types";
import { useClientEntry } from "../hooks/use-client-entry";
const sortOptions = [
  ["", "workspace.sortDefault"],
  ["name-asc", "workspace.sortNameAsc"],
  ["name-desc", "workspace.sortNameDesc"],
  ["contact-asc", "workspace.sortContactAsc"],
  ["contact-desc", "workspace.sortContactDesc"],
] as const;

// 기능 : 같은 고객·기본 연락처 원본을 URL 검색·정렬과 목록 상세 링크로 표시한다.
export function ClientList({ data, onUnavailable }: { data: ClientData; onUnavailable: (name: string) => void }) {
  const { t, locale } = useLocale();
  const entry = useClientEntry();
  const [params] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const search = params.get("q") ?? "";
  const sort = sortOptions.find(([value]) => value === params.get("sort"))?.[0] ?? "";
  const [draft, setDraft] = useState<{ entry: string; value: string } | null>(null);
  const compositionEntry = useRef<string | null>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const inputValue = draft?.entry === location.key ? draft.value : search;
  // 기능 : 이력을 떠난 조합 초안을 폐기하여 뒤로 돌아와도 미확정 입력이 복원되지 않게 한다.
  useEffect(function discardMovedSearch() { setDraft(null); compositionEntry.current = null; }, [entry.key]);
  const contacts = new Map(data.contacts.map(contact => [contact.id, contact]));
  const query = search.toLocaleLowerCase();
  // 기능 : 표시 이름과 기본 담당자의 원문에서 확정된 검색어를 찾는다.
  function matchesSearch(client: ClientCompany) {
    const contact = contacts.get(client.defaultContactId);
    return [client.displayName, contact?.name, contact?.email]
      .some(value => value?.toLocaleLowerCase().includes(query));
  }
  // 기능 : 이름 또는 담당자 중 선택한 열을 기존 방향대로 정렬한다.
  function compareClients(a: ClientCompany, b: ClientCompany) {
    const byContact = sort.startsWith("contact");
    const left = byContact ? contacts.get(a.defaultContactId)?.name ?? "" : a.displayName;
    const right = byContact ? contacts.get(b.defaultContactId)?.name ?? "" : b.displayName;
    return left.localeCompare(right) * (sort.endsWith("desc") ? -1 : 1);
  }
  const rows = data.clients.filter(matchesSearch);
  if (sort) rows.sort(compareClients);
  // 기능 : 검색·정렬 외의 주소와 상태를 보존하고 같은 값으로 새 이력을 만들지 않는다.
  function update(key: "q" | "sort", value: string, flushSync = false) {
    if (!entry.isCurrent()) return;
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (next.toString() === params.toString()) return;
    void navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, {
      replace: key === "q", preventScrollReset: true, state: location.state, flushSync,
    });
  }
  // 기능 : 조합 중 검색 초안은 현재 이력 안에만 두고 일반 입력만 URL에 적용한다.
  function changeSearch(event: ChangeEvent<HTMLInputElement>) { if (!entry.isCurrent()) return; const value = event.currentTarget.value; setDraft({ entry: location.key, value }); if (compositionEntry.current !== location.key) update("q", value); }
  // 기능 : 현재 이력에서 확정한 조합만 검색에 반영하고 이동 전 입력의 늦은 확정은 무시한다.
  function finishComposition(event: CompositionEvent<HTMLInputElement>) { if (!entry.isCurrent() || compositionEntry.current !== location.key) return; compositionEntry.current = null; setDraft(null); update("q", event.currentTarget.value); }
  // 기능 : 현재 검색 입력의 조합을 기록하여 확정 전에는 조회 조건을 바꾸지 않는다.
  function beginComposition() { if (entry.isCurrent()) compositionEntry.current = location.key; }
  // 기능 : 검색어만 지우고 정렬·주소 문맥을 보존하며 입력으로 초점을 돌려준다.
  function clearSearch() {
    if (!entry.isCurrent()) return;
    compositionEntry.current = null;
    setDraft(null);
    // 이유 : 키보드로 누른 지우기 버튼이 제거된 뒤 현재 목록의 입력으로 초점을 복구한다.
    update("q", "", true);
    searchInput.current?.focus({ preventScroll: true });
  }
  return <div className="clients-body client-list-surface">
    <div className="client-list-tools">
      <div className="client-search">
        <Search size={20} aria-hidden="true" />
        <Field ref={searchInput} label={{ key: "clients.search" }} labelHidden
          placeholder={t({ key: "clients.searchPlaceholder" })} value={inputValue}
          onChange={changeSearch} onCompositionStart={beginComposition} onCompositionEnd={finishComposition} />
        {inputValue && <button type="button" className="client-search-clear"
          aria-label={t({ key: "clients.clearSearch" })} onClick={clearSearch}>
          <X size={18} aria-hidden="true" />
        </button>}
      </div>
      <Button variant="secondary" onClick={() => onUnavailable("Client filters")}>
        <ListFilter size={20} aria-hidden="true" />{t({ key: "clients.filters" })}
      </Button>
      <Button variant="secondary" className="client-import" onClick={() => onUnavailable("Import CSV")}>
        {t({ key: "clients.import" })}
      </Button>
    </div>
    <div className="client-list-summary">
      <strong aria-live="polite">{t({ key: search ? "workspace.results" : "workspace.clientCount", values: { count: rows.length } })}</strong>
      <SelectField label={{ key: "workspace.sort" }} labelHidden value={sort} onChange={event => update("sort", event.target.value)}>
        {sortOptions.map(([value, key]) => <option key={value} value={value}>{t({ key })}</option>)}
      </SelectField>
    </div>
    <div className="client-table-scroll" role="region" aria-label={t({ key: "clients.table" })} tabIndex={0}>
      <table className="client-table">
        <thead><tr>
          <th scope="col" aria-sort={sort.startsWith("name") ? sort.endsWith("desc") ? "descending" : "ascending" : undefined}>
            <button type="button" onClick={() => update("sort", sort === "name-asc" ? "name-desc" : "name-asc")}>
              {t({ key: "clients.client" })}<ChevronsUpDown size={13} aria-hidden="true" />
            </button>
          </th>
          <th scope="col" aria-sort={sort.startsWith("contact") ? sort.endsWith("desc") ? "descending" : "ascending" : undefined}>
            <button type="button" onClick={() => update("sort", sort === "contact-asc" ? "contact-desc" : "contact-asc")}>
              {t({ key: "clients.contactName" })}<ChevronsUpDown size={13} aria-hidden="true" />
            </button>
          </th>
          <th scope="col">{t({ key: "clients.contactEmail" })}</th>
          <th scope="col">{t({ key: "clients.tags" })}</th>
          <th scope="col"><span className="sr-only">{t({ key: "clients.actions" })}</span></th>
        </tr></thead>
        <tbody>{rows.map(client => {
          const contact = contacts.get(client.defaultContactId);
          return <tr key={client.id} data-client-id={client.id}>
            <td><Link to={`/app/clients/${encodeURIComponent(client.id)}`}
              state={{ clientListFrom: location.pathname + location.search + location.hash, clientListState: location.state }}>
              <span className="client-avatar" aria-hidden="true"><ClientAvatar client={client} /></span>{client.displayName}
            </Link></td>
            <td><span className="client-cell-label">{t({ key: "clients.contactName" })}</span>{contact?.name}</td>
            <td className="client-email"><span className="client-cell-label">{t({ key: "clients.contactEmail" })}</span>{contact?.email}</td>
            <td><span className="client-cell-label">{t({ key: "clients.tags" })}</span>
              {client.tagIds.length ? data.tags.filter(tag => client.tagIds.includes(tag.id))
                .map(tag => <span className="client-tag" key={tag.id}>{clientTagLabel(tag, locale)}</span>) : "–"}
            </td>
            <td><button type="button" aria-label={t({ key: "clients.rowActions", values: { name: client.displayName } })}
              onClick={() => onUnavailable("Client actions")}><MoreHorizontal size={21} aria-hidden="true" /></button></td>
          </tr>;
        })}</tbody>
      </table>
    </div>
    {!rows.length && <p role="status" className="client-empty-list">{t({ key: data.clients.length ? "clients.noMatches" : "clients.empty" })}</p>}
  </div>;
}
