import { Toast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n/use-locale";
import "@/styles/client-portal.css";
import { ChevronDown,Copy,ExternalLink,Image,Info,X } from "lucide-react";
import type { KeyboardEvent,MouseEvent } from "react";
import { useEffect,useRef,useState } from "react";
import { Link,useLocation,useNavigationType } from "react-router-dom";
import { usePortalStore } from "../data/portal-context";
import { usePortalEntry } from "../hooks/use-portal-entry";
import { usePortalSettings } from "../hooks/use-portal-settings";
import type { PortalPatch } from "../model/portal-types";
import { PortalHeaderDialog } from "./portal-header-dialog";
import { PortalPreview } from "./portal-preview";

// 기능 : 계정·작업공간·시나리오·이력마다 편집기 수명을 새로 시작해 오래된 초안을 폐기한다.
export function ClientPortalTab() {
  const location = useLocation(); const navigationType = useNavigationType(); const entry = usePortalEntry();
  const restored = useRef(new Set<string>());
  // 기능 : 이력 이동과 같은 이력의 재조회는 과거 명시 복귀의 초점 지시를 다시 실행하지 않는다.
  function consumeReturnFocus() { const allowed = navigationType !== "POP" && !restored.current.has(location.key); restored.current.add(location.key); return allowed; }
  return <PortalSettingsView consumeReturnFocus={consumeReturnFocus} key={entry.key}/>;
}

// 기능 : 전역 관리자 설정과 보호된 읽기 전용 미리보기·도움말·브랜드 왕복을 조합한다.
function PortalSettingsView({ consumeReturnFocus }: { consumeReturnFocus: () => boolean }) {
  const { t } = useLocale();
  const location = useLocation(); const { store } = usePortalStore(); const editor = usePortalSettings();
  const [banner, setBanner] = useState(true); const [headerOpen, setHeaderOpen] = useState(false); const [copyMessage, setCopyMessage] = useState<"copied" | "copyFailed" | null>(null); const [copyPending, setCopyPending] = useState(false);
  const headerGeneration = useRef(0); const [headerId, setHeaderId] = useState(0); const latestEditor = useRef(editor); latestEditor.current = editor;
  const initialFocus = useRef(document.activeElement);
  const alive = useRef(true); const copyLock = useRef(false); const copyGeneration = useRef(0); const action = useRef<HTMLButtonElement | null>(null);
  const saveFocus = useRef<{ trigger: HTMLButtonElement; target: HTMLButtonElement | null } | null>(null);
  const headerReturn = useRef<HTMLButtonElement | null>(null);
  const readFocus = useRef<HTMLButtonElement | null>(null); const viewLink = useRef<HTMLAnchorElement | null>(null); const reloadButton = useRef<HTMLButtonElement | null>(null);
  const params = new URLSearchParams(location.search); const previewId = params.get("portalPreview");
  params.delete("portalPreview"); const returnPath = location.pathname + (params.size ? `?${params}` : "") + location.hash;
  const returnState = location.state?.portalReturn?.state ?? location.state;
  // 기능 : 이탈한 클립보드 완료가 새 화면의 성공 안내를 만들지 않게 한다.
  useEffect(function lifetime() { alive.current = true; return function cleanup() { alive.current = false; }; }, []);
  // 기능 : 명시적 미리보기·브랜드 복귀만 진입 링크로 초점을 되돌린다.
  useEffect(function restoreEntry() {
    if (!editor.ready() || editor.loading || !location.state?.portalFocus || !consumeReturnFocus()) return;
    // 이유 : 클릭한 이전 링크가 사라지면 페이지가 본문으로 초점을 먼저 복구한다. 그 중간 초점만 명시 진입점으로 넘긴다.
    const routeFallback = document.activeElement === document.getElementById("main-content") && !initialFocus.current?.isConnected;
    if (document.activeElement !== document.body && document.activeElement !== initialFocus.current && !routeFallback) return;
    document.querySelector<HTMLElement>(`[data-portal-focus="${location.state.portalFocus === "brand" ? "brand" : location.state.portalFocus === "help" ? "help" : "view"}"]`)?.focus();
  });
  // 기능 : 사라진 재시도·취소 버튼의 초점만 변경 진입점으로 복원하고 사용자가 옮긴 초점은 유지한다.
  useEffect(function restoreSaveFocus() {
    if (!editor.current() || editor.pending || editor.loading || !saveFocus.current) return;
    const { trigger, target } = saveFocus.current; saveFocus.current = null;
    const destination = editor.ready() ? target : reloadButton.current;
    if (destination?.isConnected && !destination.disabled && (document.activeElement === document.body || document.activeElement === trigger)) destination.focus();
  });
  // 기능 : 명시 조회 재시도 후 사라진 오류 버튼의 초점만 현재 읽기 진입점 또는 남은 오류 버튼으로 옮긴다.
  useEffect(function restoreReadFocus() {
    if (!editor.current() || editor.loading || !readFocus.current) return;
    const trigger = readFocus.current; readFocus.current = null;
    if (document.activeElement === document.body || document.activeElement === trigger) (editor.ready() ? viewLink.current : reloadButton.current)?.focus();
  });
  // 기능 : 조회 중 닫힌 헤더의 소유 초점은 현재 조회 완료 또는 오류 제어가 준비될 때 한 번 복귀한다.
  useEffect(function restoreHeaderFocus() {
    if (headerOpen || !headerReturn.current) return;
    const target = headerReturn.current;
    if (!editor.entry.isCurrent() || (document.activeElement !== document.body && document.activeElement !== target)) { headerReturn.current = null; return; }
    if (editor.loading || editor.pending) return;
    const destination = editor.ready() ? target : reloadButton.current;
    if (destination && !destination.disabled) { headerReturn.current = null; destination.focus(); }
  });
  // 기능 : 모달 안의 초점만 닫힌 뒤 복귀 대상으로 보존한다.
  function rememberHeaderFocus() { headerReturn.current = document.activeElement === document.body || !!document.activeElement?.closest(".portal-header-dialog") ? action.current : null; }
  // 기능 : 조합 확정 키가 토글 저장이나 복사 실행으로 이어지지 않게 한다.
  function guard(event: KeyboardEvent) { if (event.key === "Enter" && (editor.composition.blocked() || event.nativeEvent.isComposing || event.keyCode === 229)) { event.preventDefault(); event.stopPropagation(); editor.composition.confirm(); } }
  // 기능 : 새 변경은 이전 복사 안내를 버리고 기존 재시도 대신 새 의도를 만든다.
  function change(patch: PortalPatch, target: HTMLButtonElement) { if (!editor.writable()) return; action.current = target; copyGeneration.current++; copyLock.current = false; setCopyPending(false); setCopyMessage(null); void editor.save(patch); }
  // 기능 : 최초 실패 의도를 재시도하고 사라지는 오류 버튼의 초점 복귀 대상을 고정한다.
  function retrySave(event: MouseEvent<HTMLButtonElement>) { if (!editor.current() || editor.pending || !editor.hasIntent || editor.composition.blocked()) return; saveFocus.current = { trigger: event.currentTarget, target: action.current }; void editor.save(); }
  // 기능 : 진행 취소 뒤 실제 변경 버튼으로 복귀하며 이미 확정된 저장값은 유지한다.
  function cancelSave(event: MouseEvent<HTMLButtonElement>) { if (!editor.current() || !editor.pending) return; saveFocus.current = { trigger: event.currentTarget, target: action.current }; editor.cancel(); }
  // 기능 : 조회 재시도의 초점 의도는 실제 오류 버튼에 초점이 있을 때만 보존한다.
  function reloadSettings(event: MouseEvent<HTMLButtonElement>) { if (editor.composition.blocked() || !editor.reload()) return; readFocus.current = document.activeElement === event.currentTarget ? event.currentTarget : null; }
  // 기능 : 헤더 초안 취소는 진행 중 요청을 취소하며 이미 저장된 설정은 되돌리지 않는다.
  function closeHeader() { if (!headerCurrent()) return; rememberHeaderFocus(); headerGeneration.current++; setHeaderOpen(false); latestEditor.current.composition.clear(); latestEditor.current.cancel(); }
  // 기능 : 파일 편집 진입점에 초점을 고정하고 새 하위 초안만 연다.
  function openHeader(event: MouseEvent<HTMLButtonElement>) { if (!editor.writable()) return; headerReturn.current = null; action.current = event.currentTarget; event.currentTarget.focus(); editor.cancel(); copyGeneration.current++; copyLock.current = false; setCopyPending(false); setCopyMessage(null); setHeaderId(++headerGeneration.current); setHeaderOpen(true); }
  // 기능 : 파일 저장 성공은 안내를 유지하고 하위 편집기만 닫는다.
  function headerSaved() { if (!headerCurrent()) return; rememberHeaderFocus(); headerGeneration.current++; latestEditor.current.composition.clear(); setHeaderOpen(false); }
  // 기능 : 닫힌 헤더의 이전 제어와 실제 방문 이탈은 새 모달을 변경하지 못한다.
  function headerCurrent() { return headerOpen && headerId === headerGeneration.current && editor.entry.isCurrent(); }
  // 기능 : 닫힌 모달의 복귀는 같은 방문에서 새 헤더가 열리기 전까지만 허용한다.
  function headerRestore() { return editor.entry.isCurrent() && headerGeneration.current >= headerId && headerGeneration.current <= headerId + 1; }
  // 기능 : 헤더는 현재 조회와 쓰기 권한이 있을 때만 파일·저장을 변경한다.
  function headerWritable() { return headerCurrent() && latestEditor.current.writable(); }
  // 기능 : 현재 값 재선택은 저장을 만들지 않고 실제 접근 변경만 전달한다.
  function enable(event: MouseEvent<HTMLButtonElement>) { if (editor.data && !editor.data.settings.enabled) change({ enabled: true }, event.currentTarget); }
  // 기능 : 비활성화는 관리자 저장값만 변경하며 고객 세션은 다루지 않는다.
  function disable(event: MouseEvent<HTMLButtonElement>) { if (editor.data?.settings.enabled) change({ enabled: false }, event.currentTarget); }
  // 기능 : 브라우저 클립보드의 실제 완료·거부를 구분하고 저장 성공과 독립적으로 알린다.
  async function copyLink(url: string) { if (!editor.ready() || editor.pending || copyLock.current || editor.composition.blocked()) return; const snapshot = store.getSnapshot(); const generation = ++copyGeneration.current; copyLock.current = true; setCopyPending(true); setCopyMessage(null); try { if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable"); await navigator.clipboard.writeText(url); if (alive.current && editor.entry.isCurrent() && store.getSnapshot() === snapshot && generation === copyGeneration.current) setCopyMessage("copied"); } catch { if (alive.current && editor.entry.isCurrent() && store.getSnapshot() === snapshot && generation === copyGeneration.current) setCopyMessage("copyFailed"); } finally { if (generation === copyGeneration.current) { copyLock.current = false; if (alive.current && editor.entry.isCurrent()) setCopyPending(false); } } }
  // 기능 : 헤더 저장은 최초 실패 의도 또는 새 파일 초안만 포털 저장소로 전달한다.
  function saveHeader(file?: File | null) { return headerCurrent() ? latestEditor.current.save(file === undefined ? undefined : { header: file }) : Promise.resolve(false); }
  // 기능 : 안내 닫기는 저장값과 화면을 유지하고 실제 변경 진입점만 복원한다.
  function dismissNotice() { if (!editor.dismiss()) return; if (document.activeElement?.closest(".client-notice") || document.activeElement === document.body) action.current?.focus(); }
  // 기능 : 현재 조회 전 링크와 이전 방문의 탐색을 차단한다.
  function link(event: MouseEvent<HTMLAnchorElement>) { if (!editor.ready() || editor.pending) event.preventDefault(); }
  // 기능 : 미리보기 닫기는 조회 실패 중에도 현재 방문의 복귀만 허용한다.
  function closePreview(event: MouseEvent<HTMLAnchorElement>) { if (!editor.entry.isCurrent()) event.preventDefault(); }
  // 기능 : 이전 시나리오 제어로 새 방문의 원본을 바꾸지 않는다.
  const data = editor.data;

  if (editor.loading && !data) return <div className="clients-body"><p role="status">{t({ key: "portal.loading" })}</p></div>;
  if (!data) return <div className="clients-body"><div role="alert"><h2>{t({ key: "portal.unavailable" })}</h2><p>{editor.error && t(editor.error)}</p><Button variant="secondary" ref={reloadButton} onClick={reloadSettings}>{t({ key: "portal.retryRead" })}</Button></div></div>;
  const previewParams = new URLSearchParams(params); previewParams.set("portalPreview", data.settings.id);
  const previewPath = `${location.pathname}?${previewParams}${location.hash}`;
  // 이유 : 고객용 공개 URL을 만들지 않고 같은 설정 ID의 내부 관리자 경로만 복사한다.
  const localUrl = new URL(previewPath, window.location.origin).href;
  if (previewId !== null) return <div className="clients-body portal-admin-view" aria-busy={editor.loading}><h2>{t({ key: previewId === data.settings.id ? "portal.preview" : "portal.previewMissing" })}</h2>{previewId === data.settings.id ? <><PortalPreview data={data} expanded/></> : <p role="alert">{t({ key: "portal.wrongWorkspace" })}</p>}<Link ref={viewLink} to={returnPath} state={{ ...returnState, portalFocus: "view" }} onClick={closePreview}>{t({ key: "portal.return" })}</Link>{editor.loading && <p role="status">{t({ key: "portal.reloading" })}</p>}{editor.error && <div role="alert"><p>{editor.error && t(editor.error)}</p><Button variant="secondary" ref={reloadButton} onClick={reloadSettings}>{t({ key: "portal.retryRead" })}</Button></div>}</div>;
  return <div className="clients-body client-portal" data-settings-id={data.settings.id} data-settings-revision={data.settings.revision} onCompositionStart={editor.composition.start} onCompositionEnd={editor.composition.end} onKeyDown={guard}>
    {banner && <div className="client-portal-banner"><Info className="client-portal-info" size={20} aria-hidden="true"/><button className="client-banner-close" aria-label={t({ key: "portal.dismissIntro" })} onClick={() => { if (editor.current()) setBanner(false); }}><X size={18}/></button><h2>{t({ key: "portal.intro" })}</h2><p>{t({ key: "portal.introText" })} <Link className="client-text-action" data-portal-focus="help" to="/help/articles/4409019" state={{ helpOrigin: returnPath, helpReturnState: { ...location.state, portalFocus: "help" } }} onClick={link}>{t({ key: "portal.more" })}</Link></p></div>}
    <div className="client-portal-columns"><div><h3>{t({ key: "portal.title" })} <Link ref={viewLink} className="client-text-action" data-portal-focus="view" to={previewPath} state={{ ...location.state, portalReturn: { state: location.state } }} onClick={link}><ExternalLink size={14} aria-hidden="true"/>{t({ key: "portal.view" })}</Link></h3>
      <p>{t({ key: "portal.previewLabel" })}</p><button className="client-portal-url" aria-label={t({ key: "portal.copyLink" })} disabled={copyPending || !editor.ready() || editor.pending} onClick={() => void copyLink(localUrl)}><span>{t({ key: "portal.previewLink" })}</span><Copy size={16} aria-hidden="true"/></button>{copyMessage && <p role="status" className="portal-copy-message">{t({ key: `portal.${copyMessage}` })}</p>}
      <h3 id="portal-access-heading">{t({ key: "portal.access" })}</h3><p>{t({ key: "portal.accessHelp" })}</p><div className="client-portal-switch" role="group" aria-labelledby="portal-access-heading" aria-busy={editor.pending}>
        <button aria-pressed={data.settings.enabled} className="portal-enable" disabled={!editor.canEdit || !editor.ready() || editor.pending} onClick={enable}>{t({ key: data.settings.enabled ? "portal.enabled" : "portal.enable" })}</button>
        <button aria-pressed={!data.settings.enabled} disabled={!editor.canEdit || !editor.ready() || editor.pending} onClick={disable}>{t({ key: data.settings.enabled ? "portal.disable" : "portal.disabled" })}</button></div>
      <h3>{t({ key: "portal.header" })}</h3><p>{t({ key: "portal.headerHelp" })}</p><button className="client-portal-select" disabled={!editor.canEdit || !editor.ready() || editor.pending} onClick={openHeader}>{t({ key: "portal.customHeader" })} <ChevronDown size={16} aria-hidden="true"/></button>
      <button className="client-portal-upload" disabled={!editor.canEdit || !editor.ready() || editor.pending} onClick={openHeader}><Image size={16} aria-hidden="true"/>{t({ key: data.settings.header ? "portal.changeImage" : "portal.upload" })}</button>
      <div className="client-portal-brand"><h3>{t({ key: "portal.branding" })} <Info size={15} aria-hidden="true"/></h3><button aria-label={t({ key: "portal.branding" })} aria-pressed={data.settings.bonsaiBranding} disabled={!editor.canEdit || !editor.ready() || editor.pending} onClick={event => change({ bonsaiBranding: !data.settings.bonsaiBranding }, event.currentTarget)}><span/></button></div>
      {!editor.canEdit && <p role="status">{t({ key: "portal.readOnly" })}</p>}
      {editor.pending && !headerOpen && <p role="status">{t({ key: "portal.saving" })} <Button variant="secondary" onClick={cancelSave}>{t({ key: "portal.cancelSave" })}</Button></p>}
      {editor.loading && <p role="status">{t({ key: "portal.reloading" })}</p>}{editor.error && !headerOpen && <div role="alert"><p>{editor.error && t(editor.error)}</p>{editor.hasIntent && <Button variant="secondary" disabled={editor.pending} onClick={retrySave}>{t({ key: editor.committed ? "portal.retryLookup" : "portal.retrySave" })}</Button>}<Button variant="secondary" ref={reloadButton} disabled={editor.pending} onClick={reloadSettings}>{t({ key: "portal.reloadSaved" })}</Button></div>}
    </div><div><PortalPreview data={data}/><p className="client-portal-caption">{t({ key: "portal.brandHelp" })} <Link data-portal-focus="brand" to="/app/settings/branding" state={{ portalOrigin: returnPath, portalState: location.state }} onClick={link}>{t({ key: "portal.brandSettings" })}</Link></p></div></div>
    {editor.notice && <Toast className="client-notice" message={{ key: "portal.saved" }} onDismiss={dismissNotice} />}
    {headerOpen && <PortalHeaderDialog key={headerId} current={headerCurrent} canRestoreFocus={headerRestore} writable={headerWritable} committed={editor.committed} loading={editor.loading} onReload={() => headerCurrent() && editor.reload()} file={data.settings.header?.file ?? null} pending={editor.pending} error={editor.error} retry={editor.hasIntent} onEdit={() => { if (headerCurrent()) latestEditor.current.cancel(); }} onSave={saveHeader} onClose={closeHeader} onSaved={headerSaved}/>}
  </div>;
}
