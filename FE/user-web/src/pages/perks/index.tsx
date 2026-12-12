import { LanguageSelector } from "@/components/ui/language-selector";
import { OneHandBrand } from "@/components/ui/onehand-brand";
import { useLocale } from "@/lib/i18n/use-locale";
import { Button } from "@/components/ui/button";
import { PerksPanel,perksDashboardOrigin,requestPerksReturn } from "@/features/perks";
import { usePreviewEnvironment,usePreviewVisit,type PreviewVisitSource } from "@/features/preview";
import { useInteractionComposition } from "@/lib/use-interaction-composition";
import "@/styles/benefits.css";
import "@/styles/perks.css";
import { useCallback,useEffect,useRef,type MouseEvent } from "react";
import { Link,Navigate,useLocation,useNavigate } from "react-router-dom";
const reserved = ["actorId", "userId", "accountId", "workspaceId", "perkId", "providerId", "ctaId", "token", "returnTo"];
// 기능 : 로그인된 독립 혜택 페이지에서 대상 URL 복구와 명시적 대시보드 이동을 조합한다.
export function PerksPage({ entrySource }: { entrySource: PreviewVisitSource }) {
  const { t } = useLocale();
  const location = useLocation(), navigate = useNavigate(), { state } = usePreviewEnvironment(), recovery = useRef<{ url: string; owned: boolean } | null>(null);
  const visit = usePreviewVisit(entrySource), composition = useInteractionComposition(visit.key, visit.isCurrent);
  const modal = useRef<{ key: string; open: boolean } | null>(null);
  // 기능 : 현재 기능 모달의 열림을 렌더 전에 전달받고 이전 방문의 해제는 새 잠금을 바꾸지 못하게 한다.
  const syncModal = useCallback(function syncModal(open: boolean) { if (visit.isCurrent()) modal.current = { key: visit.key, open }; }, [visit]);
  const params = new URLSearchParams(location.search), invalid = reserved.some(key => params.has(key));
  const origin = perksDashboardOrigin(location.state?.perksOrigin, state), dashboard = origin ? "/app" + origin.search + origin.hash : "/app";
  // 기능 : 실제 현재 방문의 제목만 반영하고 URL 복구가 소유한 초점을 한 번 복귀한다.
  useEffect(function updatePage() {
    let active = true;
    // 기능 : 외부 초점·새 이력·문맥 변경 이후 늦은 제목이나 복구 초점은 적용하지 않는다.
    function finish() {
      if (!active || !visit.isCurrent()) return; document.title = t({ key: "perks.title" }) + " | OneHand CRM";
      const intent = recovery.current; if (!intent || invalid) return; recovery.current = null;
      const focused = document.activeElement;
      if (intent.url === location.pathname + location.search + location.hash && intent.owned && (focused === document.body || focused?.id === "main-content" || !focused?.isConnected)) document.querySelector<HTMLElement>(".perks-intro h1")?.focus();
    }
    queueMicrotask(finish); return function dispose() { active = false; };
  }, [location, invalid, visit, t]);
  // 기능 : 현재 오류의 예약 조건만 제거하고 무관한 URL·state·외부 초점을 유지한다.
  function recover(event: MouseEvent<HTMLButtonElement>) {
    if (!visit.isCurrent() || !invalid || composition.blocked()) return;
    reserved.forEach(key => params.delete(key)); const url = "/app/perks" + (params.size ? "?" + params.toString() : "") + location.hash;
    const focused = document.activeElement; recovery.current = { url, owned: focused === event.currentTarget || focused === document.body || focused?.id === "main-content" || !focused?.isConnected };
    void navigate(url, { replace: true, state: location.state });
  }
  // 기능 : 현재 방문의 명시적 같은 탭 이동만 메뉴 초점을 예약하고 수정 키 링크는 유지한다.
  function toDashboard(event: MouseEvent<HTMLAnchorElement>) {
    if (!visit.isCurrent() || composition.blocked() || (modal.current?.key === visit.key && modal.current.open) || document.querySelector(".perks-page dialog[open]")) { event.preventDefault(); return; }
    if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) { event.preventDefault(); requestPerksReturn(state, origin); void navigate(dashboard, { state: origin?.state ?? null }); }
  }
  if (location.pathname !== "/app/perks") return <PerksRedirect/>;
  return <main id="main-content" className="perks-page" tabIndex={-1} onKeyDownCapture={composition.guard} onCompositionStart={composition.start} onCompositionEnd={composition.end}>
    <header className="benefits-header perks-header">
      <OneHandBrand/>
      <div className="benefits-header-actions">
        <LanguageSelector/>
        <Link data-perks-dashboard to={dashboard} state={origin?.state ?? null} onClick={toDashboard}>{t({ key: "perks.dashboard" })}</Link>
      </div>
    </header>
    {invalid ? <section className="perks-state" role="alert"><h1>{t({ key: "perks.invalid" })}</h1><p>{t({ key: "perks.invalidHelp" })}</p><Button onClick={recover}>{t({ key: "perks.recover" })}</Button></section> : <PerksPanel key={visit.key} visit={visit} onModalChange={syncModal}/>}

  </main>;
}
// 기능 : 기존 placeholder·대소문자·끝 슬래시를 표준 보호 경로로 바꾸고 query/hash/state는 보존한다.
export function PerksRedirect() { const location = useLocation(); return <Navigate replace to={{ pathname: "/app/perks", search: location.search, hash: location.hash }} state={location.state}/>; }
