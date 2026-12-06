import type { ChangeEvent, MouseEvent } from "react";
import { useContext, useEffect, useRef, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { CloudDownload } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { SettingsNavigation } from "@/features/company-settings";
import { usePreviewEnvironment, type Scenario } from "@/features/preview";
import { BookkeepingEntryContext, ExpenseImportPanel, useBookkeepingEntry, useBookkeepingStore } from "@/features/bookkeeping";
import "@/styles/company-settings.css";
import "@/styles/expense-import.css";

const integrations: [string, string][] = [
  ["Gmail", "Use your Google Account email address for client notifications."],
  ["Google Calendar", "Receive automated reminders for your upcoming invoices and tasks."],
  ["Zapier", "Connect Bonsai with thousands of other services — no code required."],
  ["Slack", "Integrate Slack to push timeline events to your team."],
  ["QuickBooks Online", "Sync your Bonsai invoices automatically with QuickBooks."],
  ["Calendly", "Send your Calendly link to schedule a meeting as part of an automation."],
  ["ClickUp", "Create a task in ClickUp once a contract or proposal is approved."],
  ["Trello", "Create or update cards when a contract is signed or invoice is paid."],
  ["Google Drive", "Automate your workflows by connecting to Google Drive."],
  ["Google Sheets", "Automate processes by connecting Bonsai to Google Sheets."],
  ["Xero", "Create a new sales invoice in Xero when a Bonsai invoice gets paid."],
  ["Hubspot", "Automate CRM and marketing tasks with Hubspot and Bonsai."],
];
const unsupported = ["workspaceId", "userId", "fileId", "requestId", "mapping", "importType"];
// 기능 : 설정 탐색·로컬 Expenses 가져오기와 미지원 외부 연동 경계를 조합한다.
export function IntegrationsPage() {
  const location = useLocation(), navigate = useNavigate(), { state: preview } = usePreviewEnvironment(), { store, state } = useBookkeepingStore();
  const entry = useBookkeepingEntry(), source = useContext(BookkeepingEntryContext)!, context = entry.key;
  const boundaryVersion = useRef(0), version = boundaryVersion.current;
  const [boundaryState, setBoundaryState] = useState<{ context: string; value: string | null }>({ context, value: null });
  // 기능 : 이력·접근 범위가 바뀌면 이전 외부 연동 안내를 폐기한다.
  if (boundaryState.context !== context) setBoundaryState({ context, value: null });
  const boundary = boundaryState.context === context ? boundaryState.value : null;
  // 기능 : 현재 문맥에서만 안내를 열거나 닫는다.
  function setBoundary(value: string | null) { if (!entry.isCurrent() || boundaryVersion.current !== version) return; boundaryVersion.current++; setBoundaryState({ context, value }); }
  const recovery = useRef<{ key: string; revision: number; context: number; origin: Element | null } | null>(null), heading = useRef<HTMLHeadingElement>(null);
  // 기능 : 설정 페이지의 접근 가능한 문서 제목을 지정한다.
  useEffect(() => { document.title = "Integrations & Data | Bonsai"; }, []);
  const search = new URLSearchParams(location.search), invalid = unsupported.some(key => search.has(key));
  // 기능 : 잘못된 대상 URL을 실제 복구한 경우에만 제목으로 초점을 복귀한다.
  useEffect(function recoverFocus() { const pending = recovery.current; if (!pending) return; recovery.current = null; if (!invalid && entry.isCurrent() && pending.key === location.key && pending.revision === preview.revision && pending.context === state.contextRevision && (document.activeElement === pending.origin || document.activeElement === document.body)) heading.current?.focus(); }, [invalid, location.key, preview.revision, state.contextRevision, entry]);
  // 기능 : 미지원 대상 지정만 제거하고 나머지 설정 복귀 문맥을 보존한다.
  function recover() { if (!invalid || !entry.isCurrent()) return; const origin = document.activeElement; unsupported.forEach(key => search.delete(key)); void navigate({ pathname: "/app/settings/integrations", search: search.toString(), hash: location.hash }, { replace: true, state: location.state }); recovery.current = { key: source.getKey(), revision: preview.revision, context: state.contextRevision, origin }; }
  // 기능 : 이전 방문의 다운로드 진입 링크가 새 화면을 덮지 않게 한다.
  function guardDownload(event: MouseEvent) { if (!entry.isCurrent()) event.preventDefault(); }
  // 기능 : 현재 방문의 시나리오 제어만 저장소에 전달한다.
  function changeScenario(event: ChangeEvent<HTMLSelectElement>) { if (entry.isCurrent()) store.setScenario(event.target.value as Scenario); }
  return <section className="company-settings integrations-settings"><SettingsNavigation/><div className="integrations-content">
    <h2 tabIndex={-1} ref={heading}>Integrations</h2>
    {invalid ? <div role="alert"><p>Invalid import URL. Files and mappings must be selected in the current workspace.</p><Button onClick={recover}>Return to Integrations &amp; Data</Button></div> : <>
      <div className="integrations-grid">{integrations.map(([name, description]) => <button className="integration-card" key={name} onClick={() => setBoundary(name)}><span className="integration-wordmark" aria-hidden="true">{name}</span><strong>{name}</strong><span>{description}</span></button>)}</div>
      <div className="integration-request">Can't find what you're looking for? <button onClick={() => setBoundary("Request an integration")}>Request an integration.</button></div>
      <ExpenseImportPanel key={entry.key}/>
      <section className="expense-csv-downloads"><h2>Download Data (CSV)</h2><div>{["Invoices", "Projects", "Expenses", "Clients", "Time Tracked"].map(name => name === "Expenses" ? <Link key={name} onClick={guardDownload} to={{ pathname: "/app/bookkeeping", search: (() => { const params = new URLSearchParams(location.search); params.set("tab", "expenses"); ["expense", "income", "bank"].forEach(key => params.delete(key)); return params.toString(); })(), hash: location.hash }} state={{ ...location.state, importReturn: { actorId: preview.session?.id, workspaceId: preview.workspaceId, pathname: location.pathname, search: location.search, hash: location.hash, state: location.state } }}><CloudDownload size={16}/>{name}</Link> : <button key={name} onClick={() => setBoundary(`${name} download`)}><CloudDownload size={16}/>{name}</button>)}</div><p>Expenses opens the existing list and export preparation. No files are downloaded here.</p></section>
    </>}
    <details className="company-tools"><summary>Local import scenarios</summary><label>Bookkeeping scenario<select value={state.scenario} onChange={changeScenario}>{["normal", "slow", "read-error", "write-error", "empty", "denied"].map(value => <option key={value}>{value}</option>)}</select></label><p>Expense import is atomic and local to this workspace. No bank connection, upload or external integration runs.</p></details>
    {boundary && <Dialog key={`${entry.key}:${version}`} canRestoreFocus={entry.isCurrent} title={boundary} onClose={() => setBoundary(null)}><p>This integration or download is not available in this preview. No account was connected and no file or message was sent.</p><Button variant="secondary" onClick={() => setBoundary(null)}>Close</Button></Dialog>}
  </div></section>;
}
// 기능 : 이전 탐색 경로를 실제 가져오기 화면으로 연결하면서 query/hash/state를 보존한다.
export function IntegrationsRedirect() { const location = useLocation(); return <Navigate replace to={{ pathname: "/app/settings/integrations", search: location.search, hash: location.hash }} state={location.state}/>; }
