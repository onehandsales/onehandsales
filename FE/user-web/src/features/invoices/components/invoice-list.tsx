import { useLocale } from "@/lib/i18n/use-locale";
import { Button } from "@/components/ui/button";
import { formatDateOnly, formatMoney } from "@/lib/i18n/formatters";
import { invoiceStatusLabels } from "../model/invoice-status-labels";
import { Dialog } from "@/components/ui/dialog";
import { ArrowDownUp, Repeat2, Search, SlidersHorizontal, X } from "lucide-react";
import { useEffect,useRef,useState,type ChangeEvent,type KeyboardEvent,type MouseEvent } from "react";
import { Link,useLocation } from "react-router-dom";
import { useInvoiceEntry } from "../hooks/use-invoice-entry";
import type { InvoiceRecord } from "../model/invoice-types";
import { selectInvoices } from "../model/invoice-values";

type Props = { connected: boolean; rows: InvoiceRecord[]; params: URLSearchParams; update: (values: Record<string, string | null>, replace?: boolean) => void; onPayments: () => void; onCreate(): void; editable: boolean; available(): boolean };
// 기능 : 목록 검색·정렬·명시한 목 프로젝트 필터를 ID 기반 읽기 전용 표에 연결한다.
export function InvoiceList({ connected, rows, params, update, onPayments, onCreate, editable, available }: Props) {
  const { t, locale } = useLocale();
  const location = useLocation(); const entry = useInvoiceEntry(); const filterEpoch = useRef(0); const filterOpen = useRef(false); const draftRef = useRef(""); const composing = useRef(false); const searchRef = useRef(params.get("q") ?? ""); const [searchDraft, setSearchDraft] = useState(searchRef.current);
  // 기능 : 이전 표시 데이터의 제어는 현재 조회가 완료된 방문에서만 실행한다.
  function current() { return entry.isCurrent() && available(); }
  // 기능 : 이력 이동은 열려 있던 필터 초안만 폐기하고 검색 초점을 유지한다.
  useEffect(function discardFilters() { filterEpoch.current++; filterOpen.current = false; setFilters(false); composing.current = false; searchRef.current = params.get("q") ?? ""; setSearchDraft(searchRef.current); }, [location.key, params]);
  const [banner, setBanner] = useState(true); const [filters, setFilters] = useState(false); const project = params.get("project") ?? ""; const [projectDraft, setProjectDraft] = useState(project);
  const search = params.get("q") ?? ""; const sort = params.get("sort") ?? "issued"; const order = params.get("order") ?? "desc"; const selected = selectInvoices(rows, search, project, sort, order);
  // 기능 : 동일 열은 방향만 바꾸고 다른 열은 오름차순부터 시작한다.
  function sortBy(key: string) { if (!current()) return; update({ sort: key, order: sort === key && order === "asc" ? "desc" : "asc" }); }
  // 기능 : 검색 입력은 하나의 이력 항목에서 갱신한다.
  function searchChange(event: ChangeEvent<HTMLInputElement>) { if (!current()) return; searchRef.current = event.currentTarget.value; setSearchDraft(searchRef.current); if (!composing.current) update({ q: searchRef.current }, true); }
  // 기능 : 확정 필터로부터 새 초안을 연다.
  function openFilters() { if (!current() || filterOpen.current) return; filterEpoch.current++; filterOpen.current = true; draftRef.current = project; setProjectDraft(project); setFilters(true); }
  const epoch = filterEpoch.current;
  // 기능 : 같은 열기의 필터 제어만 초안을 변경하거나 닫는다.
  function currentFilter() { return current() && filterOpen.current && epoch === filterEpoch.current; }
  // 기능 : 선택 직후 Apply도 최신 프로젝트 ID를 읽는다.
  function changeProject(event: ChangeEvent<HTMLSelectElement>) { if (!currentFilter()) return; draftRef.current = event.currentTarget.value; setProjectDraft(draftRef.current); }
  // 기능 : 필터 초안만 폐기한다.
  function closeFilters() { if (!currentFilter()) return; filterOpen.current = false; filterEpoch.current++; setFilters(false); }
  // 기능 : 선택 ID를 URL에 확정하고 모달을 닫는다.
  function applyFilters() { if (!currentFilter()) return; closeFilters(); update({ project: draftRef.current }); }
  // 기능 : 필터와 검색을 해제하되 다른 query·hash는 보존한다.
  function clearFilters() { if (!current()) return; update({ project: null, q: null }); }
  // 기능 : 홍보 표시만 닫고 결제 상태를 바꾸지 않는다.
  function dismissBanner() { if (!current()) return; setBanner(false); }
  // 기능 : 조합 중 URL 적용을 보류하고 완료된 문자열만 확정한다.
  function compositionStart() { if (current()) composing.current = true; }
  // 기능 : 현재 방문의 조합 완료만 검색에 적용한다.
  function compositionEnd() { if (!current()) return; composing.current = false; update({ q: searchRef.current }, true); }
  // 기능 : 조합 Enter의 기본 동작을 막는다.
  function keyDown(event: KeyboardEvent) { if (event.key === "Enter" && (composing.current || event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault(); }
  // 기능 : 조회 중 또는 이전 방문의 행 링크는 이동을 거부한다.
  function followRow(event: MouseEvent<HTMLAnchorElement>) { if (!current()) event.preventDefault(); }
  const projects = [...new Map(rows.map(row => [row.projectId, row.projectName])).entries()];
  return <><div className="invoice-list-body">
    <div className="invoice-toolbar"><Button className="invoice-primary invoice-create-action" disabled={!editable} onClick={onCreate}>{t({ key: "invoice.new" })}</Button><label className="invoice-search"><Search size={16} /><input aria-label={t({ key: "invoice.search" })} placeholder={t({ key: "invoice.searchHint" })} value={searchDraft} onChange={searchChange} onCompositionStart={compositionStart} onCompositionEnd={compositionEnd} onKeyDown={keyDown} maxLength={200} /></label><button onClick={openFilters}><SlidersHorizontal size={15} /> {t({ key: "invoice.filters" })}</button><span /><button onClick={onPayments}>{t({ key: "invoice.paymentSettings" })}</button></div>
    {banner && !connected && <div className="invoice-payment-banner">
      <p>{t({ key: "invoice.paymentsDisconnected" })}</p>
      <Button variant="quiet" aria-label={t({ key: "common.dismiss" })} onClick={dismissBanner}><X size={18} aria-hidden="true" /></Button>
    </div>}
    <div className="invoice-table-scroll" tabIndex={0} role="region" aria-label={t({ key: "invoice.invoices" })}><table className="invoice-table"><thead><tr>{(["issued", "due", "number"] as const).map(key => <th key={key} aria-sort={sort === key ? order === "asc" ? "ascending" : "descending" : "none"}><button onClick={() => sortBy(key!)}>{key === "number" ? "#" : t({ key: `invoice.${key}` })} <ArrowDownUp size={12} aria-hidden="true" /></button></th>)}<th>{t({ key: "invoice.project" })}</th><th>{t({ key: "invoice.client" })}</th><th>{t({ key: "invoice.total" })}</th><th>{t({ key: "invoice.paid" })}</th></tr></thead><tbody>{selected.map(row => <tr key={row.id} data-invoice-id={row.id} data-client-id={row.clientId} data-project-id={row.projectId}><td>{formatDateOnly(locale, row.issued)}{row.status && <small className="invoice-row-status">{t({ key: invoiceStatusLabels[row.status] })}</small>}</td><td>{formatDateOnly(locale, row.due)}</td><td><span className="invoice-number">{row.recurring && <Repeat2 size={13} aria-label={t({ key: "invoice.recurs" })} />}{row.id.includes(":invoice-created-") ? <Link onClick={followRow} to={{ pathname: `/app/invoices/${encodeURIComponent(row.id)}`, search: location.search, hash: location.hash }} state={location.state}>{row.number}</Link> : row.number}</span></td><td>{row.projectName}</td><td>{row.clientName}</td><td>{formatMoney(locale, row.totalMinor / 100, row.currency)}</td><td title={t({ key: "invoice.balance" }) + " · " + formatMoney(locale, (row.totalMinor - row.paidMinor) / 100, row.currency)}>{formatMoney(locale, row.paidMinor / 100, row.currency)}</td></tr>)}</tbody></table></div>
    {!selected.length && <div className="invoice-empty" role="status"><h2>{rows.length ? t({ key: "invoice.noMatch" }) : t({ key: "invoice.empty" })}</h2>{rows.length && <button onClick={clearFilters}>{t({ key: "invoice.clear" })}</button>}</div>}</div>
    {filters && <Dialog title={t({ key: "invoice.filters" })} description={t({ key: "invoice.filterDescription" })} onClose={closeFilters}><label className="invoice-filter">{t({ key: "invoice.project" })}<select aria-label={t({ key: "invoice.projectFilter" })} value={projectDraft} onChange={changeProject}><option value="">{t({ key: "invoice.allProjects" })}</option>{projects.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label><footer className="invoice-dialog-actions"><button onClick={closeFilters}>{t({ key: "invoice.cancel" })}</button><button className="invoice-primary" onClick={applyFilters}>{t({ key: "invoice.applyFilters" })}</button></footer></Dialog>}
  </>;
}
