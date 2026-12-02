import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { usePublicExperience } from "@/features/public-web";

// 기능 : 관찰된 상세의 고정 바를 목 노출 조건에 맞추고 방문별 재측정과 제거 전 초점을 관리한다.
export function useTemplateCustomize(enabled: boolean) {
  const [visible, setVisible] = useState(false);
  const { key } = useLocation();
  const { scope } = usePublicExperience();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const customizeRef = useRef<HTMLDivElement>(null);
  // 기능 : 새 방문과 화면 크기 변경에서도 현재 스크롤 위치로 바 표시를 결정한다.
  useEffect(function observeDetailScroll() {
    if (!enabled) return;
    // 기능 : 기존 목 임계값을 유지하고 제거될 바 안의 초점만 살아 있는 제목으로 옮긴다.
    function update() {
      const nextVisible = window.scrollY > 450;
      if (!nextVisible && customizeRef.current?.contains(document.activeElement)) headingRef.current?.focus({ preventScroll: true });
      setVisible(nextVisible);
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    // 기능 : 방문·사용자·화면 수명이 끝나면 이전 위치 관찰을 해제한다.
    return function stopObserving() { window.removeEventListener("scroll", update); window.removeEventListener("resize", update); };
  }, [enabled, key, scope]);
  return { visible, headingRef, customizeRef };
}
