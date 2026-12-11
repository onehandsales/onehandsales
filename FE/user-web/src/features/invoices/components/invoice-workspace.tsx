import { formatDateOnly, formatMoney } from "@/lib/i18n/formatters";
import { useLocale } from "@/lib/i18n/use-locale";
import { previewReturnPath } from "@/features/preview";
import { ViewedObject } from "@/features/global-search";
import { X } from "lucide-react";
import { useEffect,useRef,useState } from "react";
import { useLocation,useNavigate,useParams,useSearchParams } from "react-router-dom";
import { useInvoices } from "../hooks/use-invoices";
import { usePaymentConnection } from "../hooks/use-payment-connection";
import type { InvoiceDocument } from "../model/invoice-types";
import { invoiceStatusLabels } from "../model/invoice-status-labels";
import { InvoiceCreate } from "./invoice-create";
import { InvoiceCustomerPreview } from "./invoice-customer-preview";
import { InvoiceDefaultsEditor } from "./invoice-defaults";
import { InvoiceDocumentEditor } from "./invoice-document-editor";
import { InvoiceList } from "./invoice-list";
import type { InvoicePreviewPanel } from "./invoice-preview-panels";
import { InvoiceSettings } from "./invoice-settings";
import { PaymentMethods } from "./payment-methods";

type SettingsNotice = { id: string; key: "invoice.defaultsSaved" | "invoice.settingsSaved" };

// 기능 : 내부 청구서의 URL 문맥·설정 진입과 조회 결과를 조립한다.
export function InvoiceWorkspace() {
  const { invoiceId } = useParams();
  const { t, locale } = useLocale();
  const query = useInvoices(); const [params] = useSearchParams(); const location = useLocation(); const navigate = useNavigate(); const [notice, setNotice] = useState<SettingsNotice | null>(null); const pendingNotice = useRef<SettingsNotice | null>(null); const settingsButton = useRef<HTMLButtonElement>(null);
  const noticeRef = useRef(notice); useEffect(function rememberNotice() { noticeRef.current = notice; }, [notice]);
  const root = useRef<HTMLElement>(null); const payment = usePaymentConnection(query.scope);
  const tab = params.get("tab") ?? "invoices"; const view = params.get("view"); const sort = params.get("sort") ?? "issued"; const order = params.get("order") ?? "desc"; const project = params.get("project");
  const panel = params.get("panel");
  const invalid = (params.has("create") && (params.get("create") !== "invoice" || !!invoiceId)) || (panel !== null && (view !== "preview" || !["pdf", "share", "timesheet"].includes(panel))) || (view === "preview" && !invoiceId) || (!!invoiceId && view !== null && view !== "preview") || (!!project && (!project.startsWith(`${query.scope.workspaceId}:`) || (!!query.data && !query.data.projectIds.includes(project)))) || !["invoices", "defaults"].includes(tab) || (view !== null && !["settings", "payments", "create", "preview"].includes(view)) || !["issued", "due", "number"].includes(sort) || !["asc", "desc"].includes(order);
  // 기능 : 이력 이동마다 이전 성공 안내를 폐기한다.
  useEffect(function discardNotice() { setNotice(pendingNotice.current); pendingNotice.current = null; }, [query.entry.key]);
  // 기능 : 청구서 전용 query만 바꾸고 외부 query·hash·state를 유지한다.
  function update(values: Record<string, string | null>, replace = false) { if (!query.entry.isCurrent()) return; const next = new URLSearchParams(params); for (const [key, value] of Object.entries(values)) { if (value) next.set(key, value); else next.delete(key); } void navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { replace, state: location.state }); }
  // 기능 : 닫기 후 현재 목록 문맥으로 돌아간다.
  function close() { update({ view: null }); }
  // 기능 : 기본값 취소는 저장하지 않고 목록으로 돌아간다.
  function cancelDefaults() { update({ tab: null, view: null }); }
  // 기능 : 잘못된 청구서 상태를 실제 URL에서 제거한다.
  function resetView() { update({ tab: null, view: null, project: null, sort: null, order: null, q: null, panel: null, create: null }); }
  // 기능 : 저장 결과 ID를 성공 안내와 연결한다.
  function defaultsSaved(id: string) { if (!query.entry.isCurrent()) return; setNotice({ id, key: "invoice.defaultsSaved" }); }
  // 기능 : 새 편집이나 저장 시도에는 이전 저장 성공 안내를 재사용하지 않는다.
  function resetFeedback() { if (!query.entry.isCurrent()) return; setNotice(null); }
  // 기능 : 안내만 닫고 저장값을 유지하며 저장 버튼이나 설정 진입점으로 초점을 돌린다.
  function dismissNotice() { if (!query.entry.isCurrent() || noticeRef.current !== notice) return; const owned = globalThis.document.activeElement === globalThis.document.body || root.current?.querySelector(".invoice-toast")?.contains(globalThis.document.activeElement); noticeRef.current = null; setNotice(null); if (owned) (root.current?.querySelector<HTMLButtonElement>('.invoice-defaults [type="submit"]') ?? settingsButton.current)?.focus(); }
  // 기능 : 표시 저장 후 목록으로 복귀하고 진입 초점을 복원한다.
  function settingsSaved(id: string) { if (!query.entry.isCurrent()) return; pendingNotice.current = { id, key: "invoice.settingsSaved" }; close(); }
  // 기능 : 설정 모달을 URL에 열어 뒤로가기에서 초안을 폐기한다.
  function openSettings() { if (query.isSuccess && query.isCurrent()) update({ view: "settings" }); }
  // 기능 : 결제 진입은 현재 목록 조건을 유지한다.
  function openPayments() { update({ view: "payments" }); }
  // 기능 : 생성 모달은 현재 조회 문맥을 보존한 URL 상태로 연다.
  function openCreate() { update({ view: "create" }); }
  const origin = location.state?.invoiceOrigin;
  const canReturn = origin?.workspaceId === query.scope.workspaceId &&
    (origin.actorId === undefined || origin.actorId === query.scope.actorId) &&
    typeof origin.pathname === "string" && /^\/app\/(clients|projects)\/[^/?#]+\/*$/i.test(origin.pathname) &&
    typeof origin.search === "string" && (origin.search === "" || origin.search.startsWith("?")) &&
    typeof origin.hash === "string" && (origin.hash === "" || origin.hash.startsWith("#")) &&
    previewReturnPath(origin.pathname + origin.search + origin.hash) === origin.pathname + origin.search + origin.hash;
  const clientReturnLabel = canReturn && /^\/app\/clients\//i.test(origin.pathname)
    ? t({ key: "workspace.returnClient" })
    : canReturn ? t({ key: "invoice.returnProject" }) : undefined;
  // 기능 : 고객·프로젝트에서 연 생성 취소는 저장 없이 원래 목록 문맥으로 복귀한다.
  function closeCreate() { if (!query.entry.isCurrent()) return; if (canReturn) void navigate({ pathname: origin.pathname, search: origin.search, hash: origin.hash }, { replace: true, state: origin.state }); else update({ view: null, create: null }); }
  // 기능 : 생성된 ID로만 이동하고 복귀할 목록 조건·hash·state를 보존한다.
  function created(row: InvoiceDocument) { if (!query.entry.isCurrent()) return; const next = new URLSearchParams(params); next.delete("view"); next.delete("create"); next.delete("panel"); void navigate({ pathname: `/app/invoices/${encodeURIComponent(row.id)}`, search: next.toString(), hash: location.hash }, { replace: true, state: location.state }); }
  // 기능 : 상세에서 외부 query와 이력 상태를 보존하여 목록으로 돌아간다.
  function backToList() { if (!query.entry.isCurrent()) return; if (canReturn) { void navigate({ pathname: origin.pathname, search: origin.search, hash: origin.hash }, { state: origin.state }); return; } const next = new URLSearchParams(params); next.delete("view"); next.delete("create"); next.delete("panel"); void navigate({ pathname: "/app/invoices", search: next.toString(), hash: location.hash }, { state: location.state }); }
  const document = query.data?.documents.find(row => row.id === invoiceId);
  const ledgerReturn = location.state?.ledgerReturn;
  // 기능 : 장부에서 들어온 경우 검증한 같은 작업공간의 조회 문맥으로 복귀한다.
  function backToBookkeeping() { if (!query.entry.isCurrent()) return; if (ledgerReturn?.pathname === "/app/bookkeeping" && ledgerReturn.workspaceId === query.scope.workspaceId && typeof ledgerReturn.search === "string" && typeof ledgerReturn.hash === "string") void navigate({ pathname: ledgerReturn.pathname, search: ledgerReturn.search, hash: ledgerReturn.hash }, { state: ledgerReturn.state }); }
  const record = query.data?.invoices.find(row => row.id === invoiceId);
  if (invoiceId) return <section ref={root} className="invoice-detail-workspace">{!query.isFetching && !query.isError && !invalid && record && <ViewedObject kind="Invoice" id={record.id}/>}{ledgerReturn?.pathname === "/app/bookkeeping" && ledgerReturn.workspaceId === query.scope.workspaceId && <button onClick={backToBookkeeping}>{t({ key: "invoice.backLedger" })}</button>}{(query.isPending || (query.isFetching && !document && !record)) ? <div ref={query.status} tabIndex={-1} role="status">{t({ key: "invoice.detailLoad" })}</div> : query.isError ? <div ref={query.status} tabIndex={-1} role="alert">{locale === "en" ? query.error.message : t({ key: "invoice.readError" })}<button onClick={() => void query.retry()}>{t({ key: "invoice.retryDetail" })}</button><button onClick={backToList}>{clientReturnLabel ?? t({ key: "invoice.invoices" })}</button></div> : invalid ? <p role="alert">{t({ key: "invoice.unavailableView" })} <button onClick={resetView}>{t({ key: "invoice.clearView" })}</button><button onClick={backToList}>{clientReturnLabel ?? t({ key: "invoice.invoices" })}</button></p> : document && query.data ? view === "preview" ? <InvoiceCustomerPreview available={query.isCurrent} key={`${document.id}:${query.scope.revision}`} document={document} scope={query.scope} presentation={query.data.presentation.values} panel={panel as InvoicePreviewPanel | null} onPanel={value => update({ panel: value })} onBack={() => update({ view: null, panel: null })} /> : <InvoiceDocumentEditor available={query.isCurrent} key={`${document.id}:${query.entry.key}`} document={document} scope={query.scope} editable={query.editable} presentation={query.data.presentation.values} onPreview={() => update({ view: "preview", panel: null })} onBack={backToList} backLabel={clientReturnLabel} /> : record ? <section data-invoice-id={record.id}><h1>{record.clientName} · {t({ key: "projectDetail.invoiceNumber", values: { number: record.number } })}</h1><p>{record.projectName}</p><p>{record.status && <>{t({ key: invoiceStatusLabels[record.status] })} · </>}{t({ key: "invoice.issued" })} {formatDateOnly(locale, record.issued)} · {t({ key: "invoice.due" })} {formatDateOnly(locale, record.due)}</p><dl><dt>{t({ key: "invoice.total" })}</dt><dd>{formatMoney(locale, record.totalMinor / 100, record.currency)}</dd><dt>{t({ key: "invoice.paid" })}</dt><dd>{formatMoney(locale, record.paidMinor / 100, record.currency)}</dd></dl><p>{t({ key: "invoice.readOnly" })}</p><button onClick={backToList}>{clientReturnLabel ?? t({ key: "invoice.invoices" })}</button></section> : <p role="alert">{t({ key: "invoice.missing" })}<button onClick={backToList}>{clientReturnLabel ?? t({ key: "invoice.invoices" })}</button></p>}</section>;
  return <section ref={root} className="invoice-workspace" data-workspace-id={query.scope.workspaceId}><h1 data-invoice-heading tabIndex={-1}>{t({ key: "invoice.invoices" })}</h1><nav className="invoice-tabs" aria-label={t({ key: "invoice.sections" })}><button aria-current={tab === "invoices" && !view ? "page" : undefined} onClick={cancelDefaults}>{t({ key: "invoice.invoices" })}</button><button ref={settingsButton} disabled={!query.isSuccess || query.isFetching} aria-current={view === "settings" ? "page" : undefined} onClick={openSettings}>{t({ key: "invoice.settings" })}</button><button aria-current={tab === "defaults" && !view ? "page" : undefined} onClick={() => update({ tab: "defaults", view: null })}>{t({ key: "invoice.defaults" })}</button></nav>
    {query.isPending ? <div ref={query.status} tabIndex={-1} role="status">{t({ key: "invoice.load" })}</div> : query.isError ? <div ref={query.status} tabIndex={-1} role="alert">{locale === "en" ? query.error.message : t({ key: "invoice.readError" })}{query.state.scenario !== "denied" && <button onClick={() => void query.retry()}>{t({ key: "invoice.retry" })}</button>}</div> : invalid ? <p role="alert">{t({ key: "invoice.unavailableView" })} <button onClick={resetView}>{t({ key: "invoice.clearView" })}</button></p> : query.data && <>
      {tab === "defaults" ? query.prepared ? <InvoiceDefaultsEditor key={`defaults:${query.entry.key}`} initial={query.data.defaults} scope={query.scope} editable={query.editable} onClose={cancelDefaults} onSaved={defaultsSaved} onFeedbackReset={resetFeedback} available={query.isCurrent} /> : <p role="status">{t({ key: "invoice.defaultLoad" })}</p> : <InvoiceList available={query.isCurrent} connected={!!payment.data} rows={query.data.invoices} params={params} update={update} onPayments={openPayments} onCreate={openCreate} editable={query.editable && !query.isFetching} />}
      {(view === "create" || params.get("create") === "invoice") && (query.editable ? <InvoiceCreate key={`create:${query.entry.key}`} scope={query.scope} projectId={project} clientId={params.get("client")} onClose={closeCreate} onCreated={created} /> : <p role="alert">{t({ key: "invoice.owner" })}</p>)}
      {view === "settings" && query.prepared && <InvoiceSettings key={`settings:${query.entry.key}`} initial={query.data.presentation} scope={query.scope} editable={query.editable} onClose={close} onSaved={settingsSaved} available={query.isCurrent} />}
      {view === "payments" && <PaymentMethods key={`payments:${location.key}`} scope={query.scope} editable={query.editable} onClose={close} />}
    </>}
    {notice && <div className="invoice-toast" data-settings-id={notice.id}><span role="status">{t({ key: notice.key })}</span><button type="button" aria-label={t({ key: "invoice.dismissToast" })} onClick={dismissNotice}><X size={18} aria-hidden="true" /></button></div>}

  </section>;
}
