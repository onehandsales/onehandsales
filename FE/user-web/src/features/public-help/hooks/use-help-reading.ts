import { useEffect, useState, type MouseEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { portalSections } from "../data/portal-sections";
// 기능 : 목차 클릭과 별도로 현재 읽는 문서 구간을 스크롤에서 추적한다.
export function useHelpReading(articleId: string) {
  const location = useLocation(); const navigate = useNavigate();
  const [active, setActive] = useState<string>(portalSections[0].id);
  useEffect(function observeArticlePosition() {
    // 기능 : 화면 위쪽에 도착한 마지막 제목을 활성 목차로 선택한다.
    function update() { let id: string = portalSections[0].id; for (const section of portalSections) if ((document.getElementById(section.id)?.getBoundingClientRect().top ?? Infinity) <= 100) id = section.id; setActive(id); }
    update(); window.addEventListener("scroll", update, { passive: true }); window.addEventListener("resize", update);
    return () => { window.removeEventListener("scroll", update); window.removeEventListener("resize", update); };
  }, [articleId, location.key]);
  // 기능 : 직접 hash 진입도 현재 기사에 존재하는 제목으로만 이동하고 새 이력을 만들지 않는다.
  useEffect(function restoreAnchor() {
    const id = location.hash.slice(1);
    if (portalSections.some(section => section.id === id)) document.getElementById(id)?.scrollIntoView();
  }, [articleId, location.key, location.hash]);
  // 기능 : 일반 목차 클릭만 현재 이력을 교체하고 제목으로 초점을 옮기며 수정 키 링크는 브라우저에 맡긴다.
  function visitSection(event: MouseEvent<HTMLAnchorElement>, id: string) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.defaultPrevented) return;
    event.preventDefault();
    if (location.hash !== `#${id}`) void navigate({ pathname: location.pathname, search: location.search, hash: `#${id}` }, { state: location.state, replace: true, preventScrollReset: true, flushSync: true });
    const section = document.getElementById(id); section?.scrollIntoView(); section?.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
  }
  return { active, visitSection };
}
