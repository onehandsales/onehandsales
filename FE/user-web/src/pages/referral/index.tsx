import { LanguageSelector } from "@/components/ui/language-selector";
import { OneHandBrand } from "@/components/ui/onehand-brand";
import { useLocale } from "@/lib/i18n/use-locale";
import { Button } from "@/components/ui/button";
import { usePreviewEnvironment,usePreviewVisit,type PreviewVisitSource } from "@/features/preview";
import { ReferralPanel,referralEntry,requestReferralFocus } from "@/features/referral";
import { useInteractionComposition } from "@/lib/use-interaction-composition";
import "@/styles/benefits.css";
import "@/styles/referral.css";
import { X } from "lucide-react";
import { useCallback,useEffect,useRef,type KeyboardEvent,type MouseEvent } from "react";
import { Link,Navigate,useLocation,useNavigate,useParams } from "react-router-dom";
const reserved = ["actorId", "userId", "accountId", "workspaceId", "referralId", "token", "code"];
// 기능 : 공통 라우트 제목 처리 이후 현재 추천 화면 제목만 반영하고 이탈한 화면의 갱신은 폐기한다.
function useReferralTitle(title: string, isCurrent?: () => boolean) {
  const { key } = useLocation();
  useEffect(function scheduleTitle() {
    let active = true;
    // 기능 : 부모 라우트의 기본 제목이 설정된 후 명시적 화면 제목을 적용한다.
    function applyTitle() { if (active && (!isCurrent || isCurrent())) document.title = title; }
    queueMicrotask(applyTitle);
    // 기능 : 이탈한 추천 화면의 늦은 제목 변경을 막는다.
    return function dispose() { active = false; };
  }, [key, title, isCurrent]);
}
// 기능 : 추천 경로를 정규화하고 독립 화면의 대상 검증·닫기·출발 문맥 보존을 책임진다.
export function ReferralPage({ entrySource }: { entrySource: PreviewVisitSource }) {
  const { t } = useLocale();
  const location = useLocation(), navigate = useNavigate(), { state } = usePreviewEnvironment();
  const visit = usePreviewVisit(entrySource), composition = useInteractionComposition(visit.key, visit.isCurrent);
  const modal = useRef<{ key: string; open: boolean } | null>(null);
  // 기능 : 현재 기능 모달의 열림을 렌더 전에 전달받고 이전 방문의 해제는 새 잠금을 바꾸지 못하게 한다.
  const syncModal = useCallback(function syncModal(open: boolean) { if (visit.isCurrent()) modal.current = { key: visit.key, open }; }, [visit]);
  const params = new URLSearchParams(location.search), invalid = reserved.some(key => params.has(key));
  const entry = referralEntry(location.state?.referralEntry, state), recovering = useRef<{ url: string; owned: boolean } | null>(null);
  useReferralTitle(t({ key: "referral.title" }) + " | OneHand CRM", visit.isCurrent);
  // 기능 : 명시적 URL 복구 후에만 추천 제목으로 초점을 옮긴다.
  useEffect(function focusRecovery() { const intent = recovering.current; if (!intent || invalid) return; recovering.current = null; if (visit.isCurrent() && intent.owned && intent.url === location.pathname + location.search + location.hash && (document.activeElement === document.body || document.activeElement?.id === "main-content" || !document.activeElement?.isConnected)) document.querySelector<HTMLElement>(".referral-content h1")?.focus(); }, [invalid, location, visit]);
  // 기능 : 현재 오류의 대상 조건만 제거하고 나머지 문맥과 외부 초점을 보존한다.
  function recover(event: MouseEvent<HTMLButtonElement>) { if (!visit.isCurrent() || !invalid || composition.blocked()) return; reserved.forEach(key => params.delete(key)); const url = "/app/referral" + (params.size ? "?" + params.toString() : "") + location.hash; const focused = document.activeElement; recovering.current = { url, owned: focused === event.currentTarget || focused === document.body || focused?.id === "main-content" || !focused?.isConnected }; void navigate(url, { replace: true, state: location.state }); }
  // 기능 : 같은 사용자 출발 화면으로 돌아가며 명시적 닫기의 초점만 한 번 복구한다.
  function close() {
    if (!visit.isCurrent() || (modal.current?.key === visit.key && modal.current.open) || document.querySelector(".referral-content dialog[open]")) return;
    const destination = entry ? entry.pathname + entry.search + entry.hash : "/app";
    requestReferralFocus(state, destination, entry?.trigger === "account" ? "account" : "entry"); void navigate(destination, { state: entry?.state ?? null });
  }
  // 기능 : 내부 모달이 없는 경우 Escape로 추천 화면을 닫고 모달의 취소는 자체 경계에 맡긴다.
  function escape(event: KeyboardEvent) { composition.guard(event); if (!composition.blocked() && !event.nativeEvent.isComposing && event.key === "Escape" && !event.defaultPrevented && !event.currentTarget.querySelector("dialog[open]")) { event.preventDefault(); close(); } }
  // 이유 : 라우터가 허용하는 대소문자/끝 슬래시 별칭도 기존 Affiliate 복귀 계약을 사용한다.
  if (location.pathname !== "/app/referral") return <ReferralRedirect/>;
  return <main id="main-content" tabIndex={-1} className="referral-page" onKeyDown={escape} onCompositionStart={composition.start} onCompositionEnd={composition.end}>
    <header className="benefits-header">
      <OneHandBrand/>
      <div className="benefits-header-actions">
        <LanguageSelector/>
        <Button variant="quiet" className="referral-close" aria-label={t({ key: "referral.close" })} onClick={close}><X aria-hidden="true" size={22}/></Button>
      </div>
    </header>
    {invalid ? <section className="referral-content" role="alert"><h1>{t({ key: "referral.invalid" })}</h1><p>{t({ key: "referral.invalidHelp" })}</p><Button onClick={recover}>{t({ key: "referral.recover" })}</Button></section> : <ReferralPanel key={visit.key} visit={visit} onModalChange={syncModal}/>}

  </main>;
}
// 기능 : 기존 placeholder와 추천 경로 별칭을 표준 주소로 교체하면서 query/hash/state를 보존한다.
export function ReferralRedirect() { const location = useLocation(); return <Navigate replace to={{ pathname: "/app/referral", search: location.search, hash: location.hash }} state={location.state}/>; }
// 기능 : 복사된 가상 링크는 개인정보 없는 읽기 전용 종료 안내만 표시하고 가입/귀속/보상을 실행하지 않는다.
export function ReferralLandingPage() {
  const { t } = useLocale();
  const { code } = useParams();
  const valid = !!code && /^[a-f0-9]{32}$/.test(code);
  const title = t({ key: valid ? "referral.landing" : "referral.invalidLanding" });
  useReferralTitle(title + " | OneHand CRM");
  return <main id="main-content" tabIndex={-1} className="referral-page">
    <header className="benefits-header"><OneHandBrand/><LanguageSelector/></header>
    <section className="referral-content">
      <h1>{title}</h1>
      <p>{t({ key: valid ? "referral.pendingLanding" : "referral.badCode" })}</p>
      <Link to="/">{t({ key: "referral.home" })}</Link>
    </section>
  </main>;
}
