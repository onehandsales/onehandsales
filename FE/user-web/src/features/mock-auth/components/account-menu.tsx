import { consumePerksReturn, hasPerksReturn } from "@/features/perks";
import { usePersonalName } from "@/features/account-settings";
import { invitationAccess, previewReturnPath } from "@/features/preview";
import { useCallback, useEffect, useRef, useState } from "react";
import type { MouseEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { usePreviewEnvironment } from "@/features/preview";
import { useMockAuth } from "../data/auth-context";
import { AuthPendingCancel, AuthTools } from "./auth-controls";
import { useAuthEntry, type AuthEntrySource } from "../hooks/use-auth-entry";

// 기능 : 현재 계정 메뉴·혜택 진입/복귀와 취소·실패 가능한 로그아웃을 한 실행 범위에 연결한다.
export function AccountMenu({ entrySource, compact = false, workspaceName }: { entrySource: AuthEntrySource; compact?: boolean; workspaceName?: string }) {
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
  useEffect(function focusPerksLink() { if (open && perksFocus.current) { perksFocus.current = false; const focused = document.activeElement; if (entry.isCurrent() && (focused === document.body || focused?.id === "main-content" || !focused?.isConnected)) container.current?.querySelector<HTMLElement>("[data-perks-entry]")?.focus(); } }, [open, entry]);
  const title = workspaceName ?? preview.session?.workspaces.find(workspace => workspace.id === preview.workspaceId)?.name;
  // 기능 : 현재 로그아웃 시도만 취소하고 같은 가상 세션을 유지한다.
  function cancelLogout() { if (!entry.isCurrent()) return; request.current?.abort(); request.current = null; setPending(false); }
  // 기능 : 닫기·이동에서 취소한 로그아웃이 나중에 세션을 종료하지 못하게 한다.
  const close = useCallback(function close(restore = false) { if (!entry.isCurrent()) return; request.current?.abort(); request.current = null; setPending(false); setOpen(false); setError(""); if (restore) trigger.current?.focus(); }, [entry]);
  // 기능 : 현재 방문·세션에서만 메뉴를 열거나 닫는다.
  function toggle() { if (!entry.isCurrent()) return; if (open) close(); else setOpen(true); }
  // 기능 : 이전 메뉴의 만료 이벤트가 새 세션을 종료하지 못하게 한다.
  function expireSession() { if (entry.isCurrent()) store.expireSession(); }
  // 기능 : 이전 계정 메뉴의 링크와 버튼이 새 방문을 이동시키거나 명령을 실행하지 못하게 한다.
  function guardMenu(event: MouseEvent<HTMLElement>) { if (!entry.isCurrent()) { event.preventDefault(); event.stopPropagation(); } }
  // 기능 : 경로·사용자 변경과 이탈에서 메뉴 초안을 폐기한다.
  useEffect(function resetMenu() { request.current?.abort(); request.current = null; setPending(false); setOpen(false); setError(""); return function cancelOnLeave() { request.current?.abort(); }; }, [location.key, preview.revision]);
  // 기능 : 시나리오 변경을 이전 로그아웃 요청의 취소로 처리한다.
  useEffect(function cancelScenario() { request.current?.abort(); request.current = null; setPending(false); }, [state.scenario, entry.lifetime]);
  // 기능 : 외부 클릭과 Escape로 팝오버를 닫고 Escape에서는 시작 버튼으로 초점을 돌린다.
  useEffect(function dismissMenu() {
    if (!open) return;
    // 기능 : 메뉴 밖 포인터 입력을 감지한다.
    function pointer(event: PointerEvent) { if (!container.current?.contains(event.target as Node)) close(); }
    // 기능 : 키보드 닫기를 처리한다.
    function key(event: KeyboardEvent) { if (event.key === "Escape") { event.preventDefault(); close(true); } }
    document.addEventListener("pointerdown", pointer); document.addEventListener("keydown", key);
    return function removeListeners() { document.removeEventListener("pointerdown", pointer); document.removeEventListener("keydown", key); };
  }, [open, close]);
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
    catch (failure) { if (!signal.aborted && entry.isCurrent() && !(failure instanceof DOMException && failure.name === "AbortError")) setError(failure instanceof Error ? failure.message : "Unable to log out locally."); }
    finally { if (request.current === controller) { request.current = null; setPending(false); } }
  }
  if (!preview.session) return null;
  return <div className="auth-account" ref={container}><button type="button" ref={trigger} aria-label={personalName} title={personalName} aria-expanded={open} aria-controls="account-popover" onClick={toggle}>{compact ? <span className="app-account-initials" aria-hidden="true">{invited ? personalName.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase() : personalName.slice(0, 2).toUpperCase()}</span> : <>{personalName} <span aria-hidden="true">⌄</span></>}</button>
    {open && <div id="account-popover" className="auth-account-popover"><p className={invited ? "auth-account-title invited-account-title" : "auth-account-title"}>{title}</p><nav aria-label="Account menu" onClickCapture={guardMenu}><Link to="/help">Help Center</Link>{!invited && <><Link data-perks-entry to="/app/perks" state={{ perksOrigin: { actorId: preview.session?.id, workspaceId: preview.workspaceId, pathname: location.pathname, search: location.search, hash: location.hash, state: location.state } }}>Perks</Link><Link to="/app/settings/team">Team</Link><Link to="/app/pending/subscription">Subscription</Link></>}<Link to={{ pathname: "/app/settings/profile", search: location.search, hash: location.hash }} state={location.state}>Settings</Link><button ref={logoutButton} type="button" disabled={pending} onClick={() => { void logout(); }}>{pending ? "Signing out…" : "Logout"}</button></nav>
      {pending && <AuthPendingCancel className="auth-cancel-logout" onCancel={cancelLogout} returnFocusRef={logoutButton}>Cancel logout</AuthPendingCancel>}{error && <p role="alert" className="auth-error">{error}</p>}
      <AuthTools /><details><summary>Local session expiry</summary><button type="button" onClick={expireSession}>Expire local session</button></details></div>}
  </div>;
}
