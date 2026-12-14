import { useLocale } from "@/lib/i18n/use-locale";
import { consumeReferralFocus, peekReferralFocus, requestReferralFocus, type FocusIntent } from "../model/referral-navigation";
import { useEffect, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { previewReturnPath, usePreviewEnvironment } from "@/features/preview";
import { usePublicExperience } from "@/features/public-web";
import { companyPath, useCompanyNavigationGuard } from "@/features/public-company";
// 기능 : 복귀 렌더 뒤 보이는 진입점에 한 번만 초점을 돌리며 사용자 이동·다른 문맥을 보존한다.
export function ReferralReturnFocus({ ready = true, isCurrent, getEntryKey }: { ready?: boolean; isCurrent?: () => boolean; getEntryKey?: () => string }) {
  const location = useLocation(), { runtime, state } = usePreviewEnvironment();
  useEffect(function restoreReferralEntry() {
    const intent = peekReferralFocus(); if (!intent) return;
    if (intent.actorId !== state.session?.id || intent.workspaceId !== state.workspaceId || intent.revision !== state.revision || intent.url !== location.pathname + location.search + location.hash) { consumeReferralFocus(intent); return; }
    if (!ready) return;
    const focusIntent: FocusIntent = intent;
    let cancelled = false;
    // 기능 : 라우트의 기본 본문 초점 이후에만 명시적 복귀 의도를 소비한다.
    function finish() {
      if (cancelled || (isCurrent && !isCurrent()) || (getEntryKey && getEntryKey() !== location.key) || !consumeReferralFocus(focusIntent)) return;
      if (runtime.getSnapshot().revision !== focusIntent.revision) return;
      const active = document.activeElement;
      if (active !== document.body && active?.isConnected && active.id !== "main-content") return;
      const sidebarEntry = document.querySelector<HTMLElement>(".app-sidebar-desktop [data-referral-entry]");
      const selector = focusIntent.target === "affiliate" ? "[data-referral-affiliate]" : focusIntent.target === "account" ? ".auth-account > button" : ".app-menu-trigger";
      const target = focusIntent.target === "entry" && sidebarEntry?.getClientRects().length
        ? sidebarEntry
        : document.querySelector<HTMLElement>(selector) ?? document.querySelector<HTMLElement>(".referral-content h1");
      target?.focus({ preventScroll: focusIntent.target !== "affiliate" });
    }
    queueMicrotask(finish);
    // 기능 : 이 렌더에서 예약한 초점 이동만 취소한다.
    return function dispose() { cancelled = true; };
  }, [ready, location.key, location.pathname, location.search, location.hash, state.revision, state.session?.id, state.workspaceId, runtime, isCurrent, getEntryKey]);
  return null;
}
// 기능 : 추천 진입에 현재 URL/state와 사용자·작업공간의 복귀 문맥을 전달한다.
export function ReferralLink({ children, title, label, trigger }: { children: ReactNode; title?: string; label?: string; trigger?: "account" }) {
  const { t } = useLocale();
  const location = useLocation(), { state } = usePreviewEnvironment();
  return <Link data-referral-entry to="/app/referral" aria-label={label ?? t({ key: "referral.title" })} title={title} state={{ referralEntry: { actorId: state.session?.id, workspaceId: state.workspaceId, pathname: location.pathname, search: location.search, hash: location.hash, state: location.state, ...(trigger && { trigger }) } }}>{children}</Link>;
}
// 기능 : 기존 Affiliate 공개 화면에서 같은 사용자·작업공간의 추천 화면으로만 돌아간다.
export function ReferralAffiliateReturn() {
  const { t } = useLocale();
  const location = useLocation(), { state } = usePreviewEnvironment(), entry = location.state?.referralAffiliate;
  const { scope } = usePublicExperience(), navigate = useNavigate(), claimNavigation = useCompanyNavigationGuard();
  if (companyPath(location.pathname) !== "/affiliates" || entry?.scope !== scope || entry?.actorId !== state.session?.id || entry?.workspaceId !== state.workspaceId || entry?.pathname !== "/app/referral" || typeof entry.search !== "string" || typeof entry.hash !== "string") return null;
  const url = entry.pathname + entry.search + entry.hash;
  if (previewReturnPath(url) !== url) return null;
  // 기능 : 공개 안내를 읽고 돌아갈 때 추천 화면의 실제 Learn More 링크로 초점을 예약한다.
  function back(event: React.MouseEvent<HTMLAnchorElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (!claimNavigation()) return;
    requestReferralFocus(state, url, "affiliate");
    void navigate(url, { state: entry.state, flushSync: true });
  }
  return <Link className="referral-affiliate-return" to={url} state={entry.state} onClick={back}>{t({ key: "referral.returnLink" })}</Link>;
}
