import { useInvoiceEntry } from "../hooks/use-invoice-entry";
import { Link, useLocation } from "react-router-dom";
import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type ChangeEvent } from "react";
import { ArrowDownUp, Check, MoreHorizontal, Repeat2, Search, SlidersHorizontal, X } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import type { InvoiceRecord } from "../model/invoice-types";
import { invoiceDate, invoiceMoney, selectInvoices } from "../model/invoice-values";

type Props = { connected: boolean; rows: InvoiceRecord[]; params: URLSearchParams; update: (values: Record<string, string | null>, replace?: boolean) => void; onPayments: () => void; onCreate(): void; editable: boolean; available(): boolean };
// 기능 : 목록 검색·정렬·명시한 목 프로젝트 필터를 ID 기반 읽기 전용 표에 연결한다.
export function InvoiceList({ connected, rows, params, update, onPayments, onCreate, editable, available }: Props) {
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
  return <><div className="invoice-list-body">{banner && !connected && <section className="invoice-payment-banner"><button aria-label="Dismiss payment banner" className="invoice-banner-close" onClick={dismissBanner}><X size={16} /></button><div><h2>Get paid 3x faster with online payments!</h2><div className="invoice-banner-methods">{["Cards", "Bank Transfer", "PayPal"].map(label => <button key={label} onClick={onPayments}><span className="invoice-mini-toggle" aria-hidden="true" />{label}</button>)}</div><small>VISA · AMEX · DISCOVER · ●●</small></div><ul>{["Fast payouts, transparent pricing and no hidden fees.", "Convenient payment options for your clients.", "Keep your money organized and save tons of time on bookkeeping and taxes."].map(text => <li key={text}><Check size={18} />{text}</li>)}</ul></section>}
    <div className="invoice-toolbar"><label className="invoice-search"><Search size={16} /><input aria-label="Search invoices" placeholder="Search…" value={searchDraft} onChange={searchChange} onCompositionStart={compositionStart} onCompositionEnd={compositionEnd} onKeyDown={keyDown} maxLength={200} /></label><button onClick={openFilters}><SlidersHorizontal size={15} /> Filters</button><span /><button onClick={onPayments}>Edit Payment Methods</button><button className="invoice-primary" disabled={!editable} onClick={onCreate}>New Invoice</button></div>
    <div className="invoice-table-scroll"><table className="invoice-table"><thead><tr>{[["issued", "Issued On"], ["due", "Due Date"], ["number", "#"]].map(([key, label]) => <th key={key} aria-sort={sort === key ? order === "asc" ? "ascending" : "descending" : "none"}><button onClick={() => sortBy(key!)}>{label} <ArrowDownUp size={12} /></button></th>)}<th>Project</th><th>Client</th><th>Total</th><th>Paid</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{selected.map(row => <tr key={row.id} data-invoice-id={row.id} data-client-id={row.clientId} data-project-id={row.projectId}><td><span className="invoice-status-dot" title={row.status ?? "Recorded marker; status is unconfirmed"} />{invoiceDate(row.issued)}{row.status && <small className="invoice-row-status">{row.status}</small>}</td><td>{invoiceDate(row.due)}</td><td><span className="invoice-number">{row.recurring && <Repeat2 size={13} aria-label="Recurring sample" />}{row.id.includes(":invoice-created-") ? <Link onClick={followRow} to={{ pathname: `/app/invoices/${encodeURIComponent(row.id)}`, search: location.search, hash: location.hash }} state={location.state}>{row.number}</Link> : row.number}</span></td><td>{row.projectName}</td><td>{row.clientName}</td><td>{invoiceMoney(row.totalMinor, row.currency)}</td><td title={`Balance: ${invoiceMoney(row.totalMinor - row.paidMinor, row.currency)}`}>{invoiceMoney(row.paidMinor, row.currency)}</td><td><button disabled aria-label={`Actions for invoice ${row.number}`} title="Document actions are not available in this preview."><MoreHorizontal size={18} /></button></td></tr>)}</tbody></table></div>
    {!selected.length && <div className="invoice-empty" role="status"><h2>{rows.length ? "No matching invoices" : "No invoices yet"}</h2>{rows.length && <button onClick={clearFilters}>Clear filters</button>}</div>}</div>
    {filters && <Dialog title="Filters" description="Local preview: filter invoices by project." onClose={closeFilters}><label className="invoice-filter">Project<select aria-label="Invoice project filter" value={projectDraft} onChange={changeProject}><option value="">All projects</option>{projects.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label><footer className="invoice-dialog-actions"><button onClick={closeFilters}>Cancel</button><button className="invoice-primary" onClick={applyFilters}>Apply filters</button></footer></Dialog>}
  </>;
}
