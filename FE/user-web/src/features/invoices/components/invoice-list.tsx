import { Link, useLocation } from "react-router-dom";
import { useEffect, useState, type ChangeEvent } from "react";
import { ArrowDownUp, Check, MoreHorizontal, Repeat2, Search, SlidersHorizontal, X } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import type { InvoiceRecord } from "../model/invoice-types";
import { invoiceDate, invoiceMoney, selectInvoices } from "../model/invoice-values";

type Props = { connected: boolean; rows: InvoiceRecord[]; params: URLSearchParams; update: (values: Record<string, string | null>, replace?: boolean) => void; onPayments: () => void; onCreate(): void; editable: boolean };
// 기능 : 목록 검색·정렬·명시한 목 프로젝트 필터를 ID 기반 읽기 전용 표에 연결한다.
export function InvoiceList({ connected, rows, params, update, onPayments, onCreate, editable }: Props) {
  const location = useLocation();
  // 기능 : 이력 이동은 열려 있던 필터 초안만 폐기하고 검색 초점을 유지한다.
  useEffect(function discardFilters() { setFilters(false); }, [location.key]);
  const [banner, setBanner] = useState(true); const [filters, setFilters] = useState(false); const project = params.get("project") ?? ""; const [projectDraft, setProjectDraft] = useState(project);
  const search = params.get("q") ?? ""; const sort = params.get("sort") ?? "issued"; const order = params.get("order") ?? "desc"; const selected = selectInvoices(rows, search, project, sort, order);
  // 기능 : 동일 열은 방향만 바꾸고 다른 열은 오름차순부터 시작한다.
  function sortBy(key: string) { update({ sort: key, order: sort === key && order === "asc" ? "desc" : "asc" }); }
  // 기능 : 검색 입력은 하나의 이력 항목에서 갱신한다.
  function searchChange(event: ChangeEvent<HTMLInputElement>) { update({ q: event.currentTarget.value }, true); }
  // 기능 : 확정 필터로부터 새 초안을 연다.
  function openFilters() { setProjectDraft(project); setFilters(true); }
  // 기능 : 필터 초안만 폐기한다.
  function closeFilters() { setFilters(false); }
  // 기능 : 선택 ID를 URL에 확정하고 모달을 닫는다.
  function applyFilters() { setFilters(false); update({ project: projectDraft }); }
  // 기능 : 필터와 검색을 해제하되 다른 query·hash는 보존한다.
  function clearFilters() { update({ project: null, q: null }); }
  // 기능 : 홍보 표시만 닫고 결제 상태를 바꾸지 않는다.
  function dismissBanner() { setBanner(false); }
  const projects = [...new Map(rows.map(row => [row.projectId, row.projectName])).entries()];
  return <><div className="invoice-list-body">{banner && !connected && <section className="invoice-payment-banner"><button aria-label="Dismiss payment banner" className="invoice-banner-close" onClick={dismissBanner}><X size={16} /></button><div><h2>Get paid 3x faster with online payments!</h2><div className="invoice-banner-methods">{["Cards", "Bank Transfer", "PayPal"].map(label => <button key={label} onClick={onPayments}><span className="invoice-mini-toggle" aria-hidden="true" />{label}</button>)}</div><small>VISA · AMEX · DISCOVER · ●●</small></div><ul>{["Fast payouts, transparent pricing and no hidden fees.", "Convenient payment options for your clients.", "Keep your money organized and save tons of time on bookkeeping and taxes."].map(text => <li key={text}><Check size={18} />{text}</li>)}</ul></section>}
    <div className="invoice-toolbar"><label className="invoice-search"><Search size={16} /><input aria-label="Search invoices" placeholder="Search…" value={search} onChange={searchChange} maxLength={200} /></label><button onClick={openFilters}><SlidersHorizontal size={15} /> Filters</button><span /><button onClick={onPayments}>Edit Payment Methods</button><button className="invoice-primary" disabled={!editable} onClick={onCreate}>New Invoice</button></div>
    <div className="invoice-table-scroll"><table className="invoice-table"><thead><tr>{[["issued", "Issued On"], ["due", "Due Date"], ["number", "#"]].map(([key, label]) => <th key={key} aria-sort={sort === key ? order === "asc" ? "ascending" : "descending" : "none"}><button onClick={() => sortBy(key!)}>{label} <ArrowDownUp size={12} /></button></th>)}<th>Project</th><th>Client</th><th>Total</th><th>Paid</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{selected.map(row => <tr key={row.id} data-invoice-id={row.id} data-client-id={row.clientId} data-project-id={row.projectId}><td><span className="invoice-status-dot" title={row.status ?? "Recorded marker; status is unconfirmed"} />{invoiceDate(row.issued)}{row.status && <small className="invoice-row-status">{row.status}</small>}</td><td>{invoiceDate(row.due)}</td><td><span className="invoice-number">{row.recurring && <Repeat2 size={13} aria-label="Recurring sample" />}{row.id.includes(":invoice-created-") ? <Link to={{ pathname: `/app/invoices/${encodeURIComponent(row.id)}`, search: location.search, hash: location.hash }} state={location.state}>{row.number}</Link> : row.number}</span></td><td>{row.projectName}</td><td>{row.clientName}</td><td>{invoiceMoney(row.totalMinor, row.currency)}</td><td title={`Balance: ${invoiceMoney(row.totalMinor - row.paidMinor, row.currency)}`}>{invoiceMoney(row.paidMinor, row.currency)}</td><td><button disabled aria-label={`Actions for invoice ${row.number}`} title="Document actions are not available in this preview."><MoreHorizontal size={18} /></button></td></tr>)}</tbody></table></div>
    {!selected.length && <div className="invoice-empty" role="status"><h2>{rows.length ? "No matching invoices" : "No invoices yet"}</h2>{rows.length && <button onClick={clearFilters}>Clear filters</button>}</div>}</div>
    {filters && <Dialog title="Filters" description="Local preview: filter invoices by project." onClose={closeFilters}><label className="invoice-filter">Project<select aria-label="Invoice project filter" value={projectDraft} onChange={event => setProjectDraft(event.currentTarget.value)}><option value="">All projects</option>{projects.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label><footer className="invoice-dialog-actions"><button onClick={closeFilters}>Cancel</button><button className="invoice-primary" onClick={applyFilters}>Apply filters</button></footer></Dialog>}
  </>;
}
