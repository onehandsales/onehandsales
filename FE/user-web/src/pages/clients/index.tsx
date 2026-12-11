import { SelectField } from "@/components/ui/select-field";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n/use-locale";
import { StatusPanel } from "@/components/ui/status-panel";
import { Toast } from "@/components/ui/toast";
import { Dialog } from "@/components/ui/dialog";
import { ClientPortalTab } from "@/features/client-portal";
import { ClientDetail,ClientList,ClientTabs,useClientEntry,useClients,clientFailureMessage } from "@/features/clients";
import { ClientForms } from "@/features/forms";
import { ViewedObject } from "@/features/global-search";
import { ClientInvoices } from "@/features/invoices";
import { ClientProjects } from "@/features/projects";
import "@/styles/clients.css";
import { useEffect,useRef,useState,type SyntheticEvent } from "react";
import { Link,useLocation,useNavigate,useNavigationType,useParams,useSearchParams } from "react-router-dom";
// 기능 : 고객 조회·포털 설정·상세 진입을 조합하고 최신 조회가 끝나기 전에는 새 고객을 누락으로 판정하지 않는다.
export function ClientsPage() {
  const { t } = useLocale();
  const navigate = useNavigate();
  const focusedControl = useRef<HTMLElement | null>(null);
  const { clientId } = useParams(); const [params] = useSearchParams(); const location = useLocation(); const clients = useClients(); const [unavailable, setUnavailable] = useState(""); const [dismissed, setDismissed] = useState("");
  const navigationType = useNavigationType(); const entry = useClientEntry();
  const previousProjectEntry = useRef({ pathname: location.pathname, open: params.get("create") === "project" });
  const cancelledProject = useRef<string | null>(null);
  // 기능 : 고객 안에서 프로젝트 생성만 취소했으면 재생성된 동일 고객의 진입 링크로 초점을 복구한다.
  useEffect(function restoreProjectTrigger() {
    const previous = previousProjectEntry.current;
    const open = params.get("create") === "project";
    if (previous.open && !open && previous.pathname === location.pathname && clientId) cancelledProject.current = clientId;
    previousProjectEntry.current = { pathname: location.pathname, open };
    if (!cancelledProject.current || clients.isPending) return;
    const target = Array.from(document.querySelectorAll<HTMLElement>("[data-client-project-create]")).find(node => node.dataset.clientProjectCreate === cancelledProject.current);
    cancelledProject.current = null;
    if (entry.isCurrent() && target && (document.activeElement === document.body || document.activeElement === document.getElementById("main-content"))) target.focus();
  }, [location.pathname, params, clientId, clients.isPending, entry]);
  // 기능 : 같은 경로의 새 이력에서도 편집 초안·디코딩·요청 수명을 종료한다.
  const entryKey = entry.key;
  const tab = ["portal", "automations", "settings"].includes(params.get("tab") ?? "") ? params.get("tab")! : "clients";
  // 기능 : 경로를 바꾸면 이전 고객의 안내 모달을 폐기한다.
  useEffect(function clearRoute() { setUnavailable(""); }, [entryKey]);
  // 기능 : 안내와 호출 요소가 함께 제거된 경우 유실된 초점만 현재 본문으로 복구한다.
  useEffect(function recoverRemovedFocus() { const previous = focusedControl.current; if (!previous || previous.isConnected) return; focusedControl.current = null; if (entry.isCurrent() && document.activeElement === document.body) document.getElementById("main-content")?.focus({ preventScroll: true }); }, [entry, clients.isPending, unavailable]);
  // 기능 : 현재 방문에서만 미수록 안내를 열거나 닫는다.
  function showUnavailable(value: string) { if (entry.isCurrent()) setUnavailable(value); }
  // 기능 : 탭을 바꿔도 기존 조회 query·hash·state는 보존하고 포털 미리보기 대상만 폐기한다.
  function tabPath(id: string) { const next = new URLSearchParams(params); next.delete("portalPreview"); if (id === "clients") next.delete("tab"); else next.set("tab", id); return { pathname: "/app/clients", search: next.size ? `?${next}` : "", hash: location.hash }; }
  // 기능 : 실제 방문이나 범위가 바뀐 직후 남아 있는 이전 제어의 실행을 막는다.
  function guard(event: SyntheticEvent) { if (!entry.isCurrent()) { event.preventDefault(); event.stopPropagation(); } }
  const createParams = new URLSearchParams(params); createParams.set("create", "client");
  const client = clients.data?.clients.find(value => value.id === clientId); const created = (location.state as { createdClientId?: string } | null)?.createdClientId;
  return <section className="clients-page" onFocusCapture={event => { focusedControl.current = event.target; }} onClickCapture={guard} onChangeCapture={guard} onSubmitCapture={guard} onKeyDownCapture={guard}>{clientId && client && !clients.isFetching && !clients.isError && <ViewedObject kind="Client" id={client.id}/>}{!clientId && <header className="clients-heading"><div className="clients-title-row"><h1>{t({ key: tab === "clients" ? "clients.title" : `clients.${tab}` as "clients.portal" | "clients.automations" | "clients.settings" })}</h1><div className="clients-heading-actions">{tab === "clients" && <Link className="button button--primary" to={{ search: createParams.toString(), hash: location.hash }} state={location.state} preventScrollReset><Plus className="ui-icon" aria-hidden="true" />{t({ key: "clients.new" })}</Link>}<SelectField label={{ key: "clients.sections" }} labelHidden value={tab} onChange={event => { if (entry.isCurrent()) void navigate(tabPath(event.target.value), { state: location.state }); }}>{(["clients", "portal", "automations", "settings"] as const).map(id => <option key={id} value={id}>{t({ key: id === "clients" ? tab === "clients" ? "clients.sections" : "clients.title" : `clients.${id}` })}</option>)}</SelectField></div></div></header>}

    {!clientId && tab === "portal" ? <ClientPortalTab /> : clients.isPending || (clientId && !client && clients.isFetching) ? <StatusPanel kind="loading" /> : clients.isError ? <StatusPanel kind="error" title={{ key: "clients.unavailable" }} message={clientFailureMessage(clients.error)} retrying={clients.isFetching} onRetry={() => void clients.refetch()} /> : clientId ? client ? <ClientDetail key={`${entryKey}:${client.id}`} client={client} data={clients.data} onUnavailable={showUnavailable} onUpdated={() => setDismissed(client.id)} projectPanel={<ClientProjects clientId={client.id} />} invoicePanel={<ClientInvoices clientId={client.id} />} formPanel={<ClientForms key={client.id} clientId={client.id} />} /> : <div className="clients-read-state"><h1>{t({ key: "clients.notFound" })}</h1><p>{t({ key: "clients.notFoundHelp" })}</p><Link to="/app/clients">{t({ key: "clients.return" })}</Link></div> : tab === "clients" ? <ClientList data={clients.data} onUnavailable={showUnavailable} /> : <ClientTabs key={entryKey} tab={tab} data={clients.data} onUnavailable={showUnavailable} />}
    {unavailable && <Dialog title={t({ key: "clients.actionTitle" })} onClose={() => showUnavailable("")}><p>{t({ key: "clients.actionUnavailable" })}</p><Button onClick={() => showUnavailable("")}>{t({ key: "common.confirm" })}</Button></Dialog>}
    {created && created === client?.id && created !== dismissed && navigationType !== "POP" && <Toast className="client-notice" message={{ key: "feedback.clientCreated" }} onDismiss={() => setDismissed(created)} />}
  </section>;
}
