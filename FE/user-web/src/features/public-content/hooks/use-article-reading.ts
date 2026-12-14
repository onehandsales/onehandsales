import { useEffect, useRef, useState, type MouseEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { articleSections } from "../data/article-sections";

// 기능 : 기사 방문 이력마다 읽는 위치·가입바 노출을 추적하고 사라지는 가입바의 초점을 제목으로 보존한다.
export function useArticleReading() {
  const location = useLocation();
  const { key } = location;
  const navigate = useNavigate();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const signupRef = useRef<HTMLElement>(null);
  const [active, setActive] = useState("");
  const [showSignup, setShowSignup] = useState(false);
  useEffect(function observeReadingPosition() {
    // 기능 : 현재 읽는 구간과 가입바 노출을 계산하고 제거되는 가입바 안의 초점만 이동한다.
    function update() {
      let current = "";
      for (const section of articleSections) {
        if ((document.getElementById(section.id)?.getBoundingClientRect().top ?? Infinity) <= 180) current = section.id;
      }
      const nextShowSignup = (document.getElementById("article-body")?.getBoundingClientRect().top ?? Infinity) < 400;
      // 1. 제어를 제거하기 전에 초점을 보존하되 스크롤 위치와 외부에서 선택한 초점은 바꾸지 않는다.
      if (!nextShowSignup && signupRef.current?.contains(document.activeElement)) headingRef.current?.focus({ preventScroll: true });
      setActive(current); setShowSignup(nextShowSignup);
    }
    update(); window.addEventListener("scroll", update, { passive: true }); window.addEventListener("resize", update);
    // 기능 : 이력 변경·이탈 때 이전 위치 추적 리스너를 제거한다.
    return function stopReading() { window.removeEventListener("scroll", update); window.removeEventListener("resize", update); };
  }, [key]);
  // 기능 : 일반 목차 클릭은 해시를 유지한 채 해당 제목을 읽기 위치와 초점으로 설정한다.
  function visitSection(event: MouseEvent<HTMLAnchorElement>, id: string) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash !== `#${id}`) void navigate({ pathname: location.pathname, search: location.search, hash: `#${id}` }, {
      state: location.state, replace: true, preventScrollReset: true, flushSync: true,
    });
    const heading = document.getElementById(id);
    heading?.scrollIntoView();
    heading?.focus({ preventScroll: true });
  }
  return { active, showSignup, headingRef, signupRef, visitSection };
}
