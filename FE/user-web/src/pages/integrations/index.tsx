import { useLocale } from "@/lib/i18n/use-locale";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { BookkeepingEntryContext,ExpenseImportPanel,useBookkeepingEntry,useBookkeepingStore } from "@/features/bookkeeping";
import { SettingsNavigation } from "@/features/company-settings";
import { usePreviewEnvironment } from "@/features/preview";
import "@/styles/company-settings.css";
import "@/styles/workspace-settings.css";
import "@/styles/expense-import.css";
import { CloudDownload } from "lucide-react";
import type { MouseEvent } from "react";
import { useContext,useEffect,useRef,useState } from "react";
import { Link,Navigate,useLocation,useNavigate } from "react-router-dom";

const integrations = [
  ["Gmail", "personal.gmail"], ["Google Calendar", "personal.googleCalendar"], ["Zapier", "personal.zapier"],
  ["Slack", "personal.slack"], ["QuickBooks Online", "personal.quickbooks"], ["Calendly", "personal.calendly"],
  ["ClickUp", "personal.clickup"], ["Trello", "personal.trello"], ["Google Drive", "personal.drive"],
  ["Google Sheets", "personal.sheets"], ["Xero", "personal.xero"], ["HubSpot", "personal.hubspot"],
] as const;
const downloadLabels = ["personal.billInvoices", "personal.billProjects", "personal.billClients", "personal.billTime"] as const;
type Boundary = { service: string } | { download: typeof downloadLabels[number] } | { request: true };
const unsupported = ["workspaceId", "userId", "fileId", "requestId", "mapping", "importType"];
// 기능 : 설정 탐색·로컬 Expenses 가져오기와 미지원 외부 연동 경계를 조합한다.
export function IntegrationsPage() {
  const { t } = useLocale();
  const location = useLocation(), navigate = useNavigate(), { state: preview } = usePreviewEnvironment(), { state } = useBookkeepingStore();
  const entry = useBookkeepingEntry(), source = useContext(BookkeepingEntryContext)!, context = entry.key;
  const boundaryVersion = useRef(0), version = boundaryVersion.current;
  const [boundaryState, setBoundaryState] = useState<{ context: string; value: Boundary | null }>({ context, value: null });
  // 기능 : 이력·접근 범위가 바뀌면 이전 외부 연동 안내를 폐기한다.
  if (boundaryState.context !== context) setBoundaryState({ context, value: null });
  const boundary = boundaryState.context === context ? boundaryState.value : null;
  // 기능 : 현재 문맥에서만 안내를 열거나 닫는다.
  function setBoundary(value: Boundary | null) { if (!entry.isCurrent() || boundaryVersion.current !== version) return; boundaryVersion.current++; setBoundaryState({ context, value }); }
  const recovery = useRef<{ key: string; revision: number; context: number; origin: Element | null } | null>(null), heading = useRef<HTMLHeadingElement>(null);
  // 기능 : 설정 페이지의 접근 가능한 문서 제목을 지정한다.
  useEffect(() => { document.title = `${t({ key: "ledger.integrations" })} | OneHand CRM`; }, [t]);
  const search = new URLSearchParams(location.search), invalid = unsupported.some(key => search.has(key));
  // 기능 : 잘못된 대상 URL을 실제 복구한 경우에만 제목으로 초점을 복귀한다.
  useEffect(function recoverFocus() { const pending = recovery.current; if (!pending) return; recovery.current = null; if (!invalid && entry.isCurrent() && pending.key === location.key && pending.revision === preview.revision && pending.context === state.contextRevision && (document.activeElement === pending.origin || document.activeElement === document.body)) heading.current?.focus(); }, [invalid, location.key, preview.revision, state.contextRevision, entry]);
  // 기능 : 미지원 대상 지정만 제거하고 나머지 설정 복귀 문맥을 보존한다.
  function recover() { if (!invalid || !entry.isCurrent()) return; const origin = document.activeElement; unsupported.forEach(key => search.delete(key)); void navigate({ pathname: "/app/settings/integrations", search: search.toString(), hash: location.hash }, { replace: true, state: location.state }); recovery.current = { key: source.getKey(), revision: preview.revision, context: state.contextRevision, origin }; }
  // 기능 : 이전 방문의 다운로드 진입 링크가 새 화면을 덮지 않게 한다.
  function guardDownload(event: MouseEvent) { if (!entry.isCurrent()) event.preventDefault(); }
  const exportSearch = new URLSearchParams(location.search);
  exportSearch.set("tab", "expenses");
  ["expense", "income", "bank"].forEach(key => exportSearch.delete(key));
  const boundaryTitle = !boundary ? "" : "service" in boundary ? boundary.service : "download" in boundary ?
    t({ key: "personal.integrationDownload", values: { name: t({ key: boundary.download }) } }) :
    t({ key: "personal.integrationRequest" });

  return (
    <section className="company-settings workspace-settings integrations-settings">
      <SettingsNavigation />
      <div className="integrations-content">
        <header className="integrations-heading">
          <h2 tabIndex={-1} ref={heading}>{t({ key: "ledger.integrations" })}</h2>
          <p>{t({ key: "personal.integrationIntro" })}</p>
        </header>
        {invalid ? <div role="alert">
          <p>{t({ key: "personal.integrationInvalid" })}</p><Button onClick={recover}>{t({ key: "personal.integrationReturn" })}</Button>
        </div> : <>
          <ExpenseImportPanel key={entry.key} openExpenses={location.hash === "#expense-import"} />
          <section className="expense-csv-downloads" aria-labelledby="integration-downloads">
            <h2 id="integration-downloads">{t({ key: "ledger.integrationData" })}</h2>
            <p>{t({ key: "personal.integrationExport" })}</p>
            <div>
              <Link onClick={guardDownload} to={{ pathname: "/app/bookkeeping", search: exportSearch.toString(), hash: location.hash }}
                state={{ ...location.state, importReturn: { actorId: preview.session?.id, workspaceId: preview.workspaceId,
                  pathname: location.pathname, search: location.search, hash: location.hash, state: location.state } }}>
                <CloudDownload size={16} aria-hidden="true" />{t({ key: "ledger.expenses" })}
              </Link>
              {downloadLabels.map(key => <button key={key} type="button" onClick={() => setBoundary({ download: key })}>
                <CloudDownload size={16} aria-hidden="true" />{t({ key })}
              </button>)}
            </div>
          </section>
          <section className="integration-services" aria-labelledby="integration-services-title">
            <h2 id="integration-services-title">{t({ key: "personal.integrationServices" })}</h2>
            <div className="integrations-grid">
              {integrations.map(([name, description]) => <button type="button" className="integration-card" key={name}
                onClick={() => setBoundary({ service: name })}>
                <strong>{name}</strong><span>{t({ key: description })}</span>
                <span className="integration-card-status">{t({ key: "personal.integrationStatus" })}</span>
              </button>)}
            </div>
            <div className="integration-request">
              {t({ key: "personal.integrationAsk" })} <button type="button" onClick={() => setBoundary({ request: true })}>{t({ key: "personal.integrationRequest" })}</button>
            </div>
          </section>
        </>}
        {boundary && <Dialog key={`${entry.key}:${version}`} canRestoreFocus={entry.isCurrent} title={boundaryTitle} onClose={() => setBoundary(null)}>
          <p>{t({ key: "personal.integrationUnavailable" })}</p>
          <Button variant="secondary" onClick={() => setBoundary(null)}>{t({ key: "dialog.close" })}</Button>
        </Dialog>}
      </div>
    </section>
  );
}
// 기능 : 이전 탐색 경로를 실제 가져오기 화면으로 연결하면서 query/hash/state를 보존한다.
export function IntegrationsRedirect() { const location = useLocation(); return <Navigate replace to={{ pathname: "/app/settings/integrations", search: location.search, hash: location.hash }} state={location.state}/>; }
