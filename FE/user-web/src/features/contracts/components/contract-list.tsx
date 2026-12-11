import { Button } from "@/components/ui/button";
import { formatInstant } from "@/lib/i18n/formatters";
import { useLocale } from "@/lib/i18n/use-locale";
import { Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useContractSearch } from "../hooks/use-contract-search";
import { contractStatusLabel } from "../model/contract-presentation";
import type { ContractData } from "../model/contract-types";

type Props = {
  data: ContractData;
  projectId: string;
  search: string;
  onSearch(value: string): void;
  onProject(value: string): void;
  onCreate(): void;
  editable: boolean;
  current(): boolean;
};

// 기능 : 계약 비교와 프로젝트 필터를 한 곳에 두고 이전 방문의 제어를 폐기한다.
export function ContractList({ data, projectId, search, onSearch, onProject, onCreate, editable, current }: Props) {
  const { t, locale } = useLocale();
  const location = useLocation();
  const [filterLocation, setFilterLocation] = useState<string | null>(null);
  const filterEpoch = useRef(0);
  const filterToken = filterEpoch.current;
  const open = filterLocation === location.key;
  const input = useContractSearch(search, onSearch);
  const rows = data.contracts.filter(row => (!projectId || row.basics.projectId === projectId)
    && (!search || `${row.title} ${row.basics.clientName}`.toLowerCase().includes(search.toLowerCase())));
  const firstContract = !data.contracts.length && !search && !projectId;

  // 기능 : 이력 이동 시 이전 패널의 열림 상태를 폐기한다.
  useEffect(function discardPanel() { setFilterLocation(null); }, [location.key]);

  // 기능 : 현재 방문에서 누른 필터 조작만 반영한다.
  function toggleFilters() {
    if (!current() || filterToken !== filterEpoch.current) return;
    filterEpoch.current++;
    setFilterLocation(open ? null : location.key);
  }

  return <div className="contract-list">
    <header className="contract-list-heading">
      <h1>{t({ key: "page.contracts" })}</h1>
      <Button className="contract-primary" disabled={!editable} onClick={() => { if (current() && editable) onCreate(); }}>
        {t({ key: firstContract ? "contract.createFirst" : "contract.new" })}
      </Button>
    </header>
    {firstContract ? <div className="contract-introduction">
      <strong>{t({ key: "contract.noRows" })}</strong>
      <p>{t({ key: "contract.intro" })}</p>
    </div> : <>
      <div className="contract-list-controls">
        <label className="contract-search">
          <Search size={18} aria-hidden="true" />
          <input aria-label={t({ key: "contract.search" })} placeholder={t({ key: "contract.searchHint" })}
            value={input.draft} onCompositionStart={input.start} onCompositionEnd={input.end} onChange={event => input.change(event.target.value)} />
        </label>
        <Button variant="secondary" aria-expanded={open} onClick={toggleFilters}>{t({ key: "contract.filters" })}</Button>
        {projectId && <Button variant="quiet" onClick={() => { if (current()) onProject(""); }}>{t({ key: "contract.clearProject" })}</Button>}
      </div>
      {open && <label className="contract-filter">{t({ key: "contract.project" })}
        <select aria-label={t({ key: "contract.projectFilter" })} value={projectId}
          onChange={event => { if (current() && filterToken === filterEpoch.current) onProject(event.target.value); }}>
          <option value="">{t({ key: "contract.allProjects" })}</option>
          {data.projects.map(project => <option key={project.id} value={project.id}>{project.name}</option>)}
        </select>
      </label>}
      {rows.length ? <div className="contract-list-scroll" tabIndex={0} role="region" aria-label={t({ key: "page.contracts" })}>
        <table>
          <thead><tr>{(["title", "client", "project", "created", "sent"] as const).map(key =>
            <th key={key} scope="col">{t({ key: `contract.${key}` })}</th>)}</tr></thead>
          <tbody>{rows.map(row => <tr key={row.id} data-contract-id={row.id}>
            <td><Link onClick={event => { if (!current()) event.preventDefault(); }}
              to={{ pathname: `/app/contracts/${encodeURIComponent(row.id)}`, search: location.search, hash: location.hash }} state={location.state}>
              {row.title}</Link><small>{t({ key: contractStatusLabel(row.status) })}</small></td>
            <td>{row.basics.clientName}</td>
            <td>{data.projects.find(project => project.id === row.basics.projectId)?.name ?? t({ key: "contract.projectUnavailable" })}</td>
            <td>{formatInstant(locale, row.createdAt, "UTC", { dateStyle: "medium" })}</td>
            <td>—</td>
          </tr>)}</tbody>
        </table>
      </div> : <p className="contract-empty" role="status">{t({ key: "contract.noMatches" })}</p>}
    </>}
  </div>;
}
