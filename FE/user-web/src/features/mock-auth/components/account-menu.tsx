import { Popover } from "@/components/ui/popover";
import { LanguageSelector } from "@/components/ui/language-selector";
import { useLocale } from "@/lib/i18n/use-locale";
import { usePersonalName } from "@/features/account-settings";
import { ReferralLink } from "@/features/referral";
import { consumePerksReturn,hasPerksReturn } from "@/features/perks";
import { invitationAccess,previewReturnPath,usePreviewEnvironment } from "@/features/preview";
import type { MouseEvent } from "react";
import { useCallback,useEffect,useRef,useState } from "react";
import { Link,useLocation,useNavigate } from "react-router-dom";
import { useMockAuth } from "../data/auth-context";
import { useAuthEntry,type AuthEntrySource } from "../hooks/use-auth-entry";
import { AuthPendingCancel } from "./auth-controls";

// 기능 : 현재 계정 메뉴·혜택 진입/복귀와 취소·실패 가능한 로그아웃을 한 실행 범위에 연결한다.
export function AccountMenu({ entrySource, compact = false, workspaceName }: { entrySource: AuthEntrySource; compact?: boolean; workspaceName?: string }) {
  const { t } = useLocale();
  const personalName = usePersonalName();
  const { state: preview, runtime } = usePreviewEnvironment(); const { store, state } = useMockAuth(); const location = useLocation(); const navigate = useNavigate(); const invited = !!invitationAccess(preview);
  const [open, setOpen] = useState(false); const [pending, setPending] = useState(false); const [error, setError] = useState(""); const container = useRef<HTMLDivElement>(null); const trigger = useRef<HTMLButtonElement>(null); const request = useRef<AbortController | null>(null);
  const logoutButton = useRef<HTMLButtonElement>(null), perksFocus = useRef(false);
  const entry = useAuthEntry(entrySource);
  // 기능 : 명시적인 대시보드 복귀에만 계정 메뉴를 다시 열고 사용자가 옮긴 초점은 보존한다.
  useEffect(function restorePerksMenu() {
    if (!entry.isCurrent()) return;
    if (!hasPerksReturn(preview, location.pathname + location.search + location.hash)) { consumePerksReturn(preview, location.pathname + location.search + location.hash); return; }
    let active = true;
    // 기능 : 공통 라우트 초점 이후 현재 화면의 실제 Perks 진입점을 복원한다.
    function restore() { if (!active || !entry.isCurrent() || runtime.getSnapshot().revision !== preview.revision || !consumePerksReturn(preview, location.pathname + location.search + location.hash)) return; const focused = document.activeElement; if (focused !== document.body && focused?.isConnected && focused.id !== "main-content") return; perksFocus.current = true; setOpen(true); }
    queueMicrotask(restore); return function dispose() { active = false; };
  }, [location.key, location.pathname, location.search, location.hash, preview, runtime, entry]);
  // 기능 : 다시 열린 메뉴에서만 Perks 링크를 한 번 강조하고 일반 이력 이동에서는 반복하지 않는다.
  useEffect(function focusPerksLink() { if (open && perksFocus.current) { perksFocus.current = false; const focused = document.activeElement; if (entry.isCurrent() && (focused === document.body || focused?.id === "main-content" || container.current?.contains(focused) || !focused?.isConnected)) container.current?.querySelector<HTMLElement>("[data-perks-entry]")?.focus(); } }, [open, entry]);
  const title = workspaceName ?? preview.session?.workspaces.find(workspace => workspace.id === preview.workspaceId)?.name;
  // 기능 : 현재 로그아웃 시도만 취소하고 같은 가상 세션을 유지한다.
  function cancelLogout() { if (!entry.isCurrent()) return; request.current?.abort(); request.current = null; setPending(false); }
  // 기능 : 닫기·이동에서 취소한 로그아웃이 나중에 세션을 종료하지 못하게 한다.
  const close = useCallback(function close(restore = false) { if (!entry.isCurrent()) return; request.current?.abort(); request.current = null; setPending(false); setOpen(false); setError(""); if (restore) trigger.current?.focus(); }, [entry]);
  // 기능 : 현재 방문·세션에서만 메뉴를 열거나 닫는다.
  function toggle() { if (!entry.isCurrent()) return; if (open) close(); else setOpen(true); }
  // 기능 : 이전 메뉴의 만료 이벤트가 새 세션을 종료하지 못하게 한다.
  // 기능 : 이전 계정 메뉴의 링크와 버튼이 새 방문을 이동시키거나 명령을 실행하지 못하게 한다.
  function guardMenu(event: MouseEvent<HTMLElement>) { if (!entry.isCurrent()) { event.preventDefault(); event.stopPropagation(); } }
  // 기능 : 경로·사용자 변경과 이탈에서 메뉴 초안을 폐기한다.
  useEffect(function resetMenu() { request.current?.abort(); request.current = null; setPending(false); setOpen(false); setError(""); return function cancelOnLeave() { request.current?.abort(); }; }, [location.key, preview.revision]);
  // 기능 : 시나리오 변경을 이전 로그아웃 요청의 취소로 처리한다.
  useEffect(function cancelScenario() { request.current?.abort(); request.current = null; setPending(false); }, [state.scenario, entry.lifetime]);
  // 기능 : 현재 로그아웃 성공만 보호·공개 화면 모두에서 빈 로그인으로 연결한다.
  async function logout() {
    // 1. 로그아웃 전의 안전한 내부 복귀 목적지를 고정하고 중복 시도를 막는다.
    if (!entry.isCurrent() || request.current) return; const controller = new AbortController(); request.current = controller; setPending(true); setError("");
    const signal = AbortSignal.any([controller.signal, entry.lifetime.controller.signal]);
    const returnTo = previewReturnPath(location.pathname + location.search + location.hash);
    try {
      const committedRevision = await store.logout(preview.revision, signal);
      // 2. 이전 로그아웃의 결과로 새 세션이나 새 실행 문맥의 이동을 덮지 않는다.
      const current = runtime.getSnapshot();
      if (!entry.isSameEntry() || current.revision !== committedRevision || current.session) return;
      void navigate("/login" + (returnTo === "/app" ? "" : "?returnTo=" + encodeURIComponent(returnTo)), { replace: true });
    }
    catch (failure) { if (!signal.aborted && entry.isCurrent() && !(failure instanceof DOMException && failure.name === "AbortError")) setError(failure instanceof Error ? failure.message : "Unable to log out."); }
    finally { if (request.current === controller) { request.current = null; setPending(false); } }
  }
  if (!preview.session) return null;
  return <div className="auth-account" ref={container}><button type="button" ref={trigger} aria-label={personalName} title={personalName} aria-expanded={open} aria-controls={open ? "account-popover" : undefined} aria-haspopup="dialog" onClick={toggle}>{compact ? <span className="app-account-initials" aria-hidden="true">{invited ? personalName.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase() : personalName.slice(0, 2).toUpperCase()}</span> : <>{personalName} <span aria-hidden="true">⌄</span></>}</button>
    {open && <Popover id="account-popover" className="auth-account-popover" anchorRef={trigger} label={t({ key: "account.menu" })} initialFocus="first" onClose={() => close()}><p className={invited ? "auth-account-title invited-account-title" : "auth-account-title"}>{title}</p><nav aria-label={t({ key: "account.menu" })} onClickCapture={guardMenu}><Link to="/help">{t({ key: "account.help" })}</Link>{!invited && preview.workspaceId && <><ReferralLink trigger="account">{t({ key: "referral.title" })}</ReferralLink><Link data-perks-entry to="/app/perks" state={{ perksOrigin: { actorId: preview.session?.id, workspaceId: preview.workspaceId, pathname: location.pathname, search: location.search, hash: location.hash, state: location.state } }}>{t({ key: "account.perks" })}</Link><Link to="/app/settings/team">{t({ key: "account.team" })}</Link><Link to="/app/pending/subscription">{t({ key: "account.subscription" })}</Link></>}{preview.workspaceId && <Link to={{ pathname: "/app/settings/profile", search: location.search, hash: location.hash }} state={location.state}>{t({ key: "account.settings" })}</Link>}<button ref={logoutButton} type="button" disabled={pending} onClick={() => { void logout(); }}>{t({ key: pending ? "account.loggingOut" : "account.logout" })}</button></nav>
      {pending && <AuthPendingCancel className="auth-cancel-logout" onCancel={cancelLogout} returnFocusRef={logoutButton}>{t({ key: "account.cancelLogout" })}</AuthPendingCancel>}{error && <p role="alert" className="auth-error">{t({ key: "account.logoutError" })}</p>}
      <LanguageSelector /></Popover>}
  </div>;
}
