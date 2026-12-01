import { useEffect, useRef, type KeyboardEvent, type MouseEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { PreviewTools, usePreviewEnvironment } from "@/features/preview";
import { PerksPanel, perksDashboardOrigin, requestPerksReturn } from "@/features/perks";
import "@/styles/perks.css";
const reserved = ["actorId", "userId", "accountId", "workspaceId", "perkId", "providerId", "ctaId", "token", "returnTo"];
// 기능 : 로그인된 독립 혜택 페이지에서 대상 URL 복구와 명시적 대시보드 이동을 조합한다.
export function PerksPage() {
  const location = useLocation(), navigate = useNavigate(), { state } = usePreviewEnvironment(), recovery = useRef(false), composing = useRef(false);
  const params = new URLSearchParams(location.search), invalid = reserved.some(key => params.has(key));
  const origin = perksDashboardOrigin(location.state?.perksOrigin, state), dashboard = origin ? "/app" + origin.search + origin.hash : "/app";
  // 기능 : 새 이력 항목에서 이전 조합 입력을 폐기하고 현재 제목·명시 복구 초점만 갱신한다.
  useEffect(function updatePage() { let active = true; composing.current = false;
    // 기능 : 이탈한 페이지의 늦은 제목/초점 변경을 폐기한다.
    function finish() { if (!active) return; document.title = "Bonsai Perks | Bonsai"; if (recovery.current && !invalid) { recovery.current = false; document.querySelector<HTMLElement>(".perks-intro h1")?.focus(); } }
    queueMicrotask(finish); return function dispose() { active = false; };
  }, [location.key, invalid]);
  // 기능 : 잘못된 대상/복귀 인수만 제거해 실제 URL을 정상화하고 나머지 문맥을 유지한다.
  function recover() { if (composing.current) return; recovery.current = true; reserved.forEach(key => params.delete(key)); void navigate({ pathname: "/app/perks", search: params.toString(), hash: location.hash }, { replace: true, state: location.state }); }
  // 기능 : 같은 탭의 명시 이동에서만 메뉴 복귀 초점을 예약하며 새 탭 열기에는 영향을 주지 않는다.
  function toDashboard(event: MouseEvent<HTMLAnchorElement>) { if (composing.current) { event.preventDefault(); return; } if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) requestPerksReturn(state, origin); }
  // 기능 : 헤더·오류 복구에서도 조합 확정 키를 이동이나 실행으로 해석하지 않는다.
  function keyDown(event: KeyboardEvent) { if ((composing.current || event.nativeEvent.isComposing || event.keyCode === 229) && ["Enter", " "].includes(event.key)) { event.preventDefault(); event.stopPropagation(); } }
  if (location.pathname !== "/app/perks") return <PerksRedirect/>;
  return <main id="main-content" className="perks-page" tabIndex={-1} onKeyDownCapture={keyDown} onCompositionStart={() => { composing.current = true; }} onCompositionEnd={() => { composing.current = false; }}>
    <header className="perks-header"><img src="/bonsai-auth/logo.png" alt="bonsai" width="120"/><Link data-perks-dashboard to={dashboard} state={origin?.state ?? null} onClick={toDashboard}>Go to Dashboard</Link></header>
    {invalid ? <section className="perks-state" role="alert"><h1>Invalid perks URL</h1><p>Open the shared perks catalog for your current account and workspace.</p><Button onClick={recover}>Return to perks</Button></section> : <PerksPanel key={`${state.revision}:${location.key}`}/>}
    <footer className="perks-tools"><PreviewTools/></footer>
  </main>;
}
// 기능 : 기존 placeholder·대소문자·끝 슬래시를 표준 보호 경로로 바꾸고 query/hash/state는 보존한다.
export function PerksRedirect() { const location = useLocation(); return <Navigate replace to={{ pathname: "/app/perks", search: location.search, hash: location.hash }} state={location.state}/>; }
