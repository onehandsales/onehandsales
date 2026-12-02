import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { articleSections } from "../data/article-sections";

// 기능 : 기사 방문 이력마다 위치를 다시 측정하고 목차 목적지와 별개로 현재 구간·하단 CTA 노출을 추적한다.
export function useArticleReading() {
  const { key } = useLocation();
  const [active, setActive] = useState("");
  const [showSignup, setShowSignup] = useState(false);
  useEffect(function observeReadingPosition() {
    // 기능 : 고정 헤더 아래에 도달한 마지막 제목을 현재 읽는 구간으로 표시한다.
    function update() {
      let current = "";
      for (const section of articleSections) {
        if ((document.getElementById(section.id)?.getBoundingClientRect().top ?? Infinity) <= 180) current = section.id;
      }
      setActive(current); setShowSignup((document.getElementById("article-body")?.getBoundingClientRect().top ?? Infinity) < 400);
    }
    update(); window.addEventListener("scroll", update, { passive: true }); window.addEventListener("resize", update);
    // 기능 : 이력 변경·이탈 때 이전 위치 추적 리스너를 제거한다.
    return function stopReading() { window.removeEventListener("scroll", update); window.removeEventListener("resize", update); };
  }, [key]);
  return { active, showSignup };
}
