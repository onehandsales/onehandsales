import { Dialog } from "@/components/ui/dialog";
import { ClientPortalTab } from "@/features/client-portal";
import { ClientDetail,ClientList,ClientTabs,useClientEntry,useClients } from "@/features/clients";
import { ClientForms } from "@/features/forms";
import { ViewedObject } from "@/features/global-search";
import { ClientInvoices } from "@/features/invoices";
import { ClientProjects } from "@/features/projects";
import "@/styles/clients.css";
import { useEffect,useRef,useState,type SyntheticEvent } from "react";
import { Link,useLocation,useNavigationType,useParams,useSearchParams } from "react-router-dom";
// 기능 : 고객 조회·포털 설정·상세 진입을 조합하고 최신 조회가 끝나기 전에는 새 고객을 누락으로 판정하지 않는다.
export function ClientsPage() {
  const focusedControl = useRef<HTMLElement | null>(null);
  const { clientId } = useParams(); const [params] = useSearchParams(); const location = useLocation(); const clients = useClients(); const [unavailable, setUnavailable] = useState(""); const [dismissed, setDismissed] = useState("");
  const navigationType = useNavigationType(); const entry = useClientEntry();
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
  const client = clients.data?.clients.find(value => value.id === clientId); const created = (location.state as { createdClientId?: string } | null)?.createdClientId;
  return <section className="clients-page" onFocusCapture={event => { focusedControl.current = event.target; }} onClickCapture={guard} onChangeCapture={guard} onSubmitCapture={guard} onKeyDownCapture={guard}>{clientId && client && !clients.isFetching && !clients.isError && <ViewedObject kind="Client" id={client.id}/>}{!clientId && <header className="clients-heading"><h1>Clients</h1><nav aria-label="Client sections">{[["clients", "Clients"], ["portal", "Client Portal"], ["automations", "Automations"], ["settings", "Settings"]].map(([id, label]) => <Link key={id} to={tabPath(id ?? "clients")} state={location.state} aria-current={tab === id ? "page" : undefined}>{label}</Link>)}</nav></header>}
    {!clientId && tab === "portal" ? <ClientPortalTab /> : clients.isPending || (clientId && !client && clients.isFetching) ? <p role="status" className="clients-read-state">Loading clients…</p> : clients.isError ? <div role="alert" className="clients-read-state"><h1>Clients unavailable</h1><p>{clients.error.message}</p><button onClick={() => void clients.refetch()}>Retry clients</button></div> : clientId ? client ? <ClientDetail key={`${entryKey}:${client.id}`} client={client} data={clients.data} onUnavailable={showUnavailable} onUpdated={() => setDismissed(client.id)} projectPanel={<ClientProjects clientId={client.id} />} invoicePanel={<ClientInvoices clientId={client.id} />} formPanel={<ClientForms key={client.id} clientId={client.id} />} /> : <div className="clients-read-state"><h1>Client not found</h1><p>This client does not exist in the current workspace.</p><Link to="/app/clients">Return to clients</Link></div> : tab === "clients" ? <ClientList data={clients.data} onUnavailable={showUnavailable} /> : <ClientTabs key={entryKey} tab={tab} data={clients.data} onUnavailable={showUnavailable} />}
    {unavailable && <Dialog title={unavailable} onClose={() => showUnavailable("")}><p>This action is currently unavailable. Your client details have not changed.</p><button onClick={() => showUnavailable("")}>Return to clients</button></Dialog>}
    {created && created === client?.id && created !== dismissed && navigationType !== "POP" && <div role="status" className="client-notice"><span aria-hidden="true">✓</span> You successfully added 1 client.<button aria-label="Dismiss client message" onClick={() => setDismissed(created)}>×</button></div>}
  </section>;
}
