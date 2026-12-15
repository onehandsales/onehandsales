import { useEffect, type RefObject } from "react";

// 기능 : 홈에서만 스크롤 방향에 따라 헤더를 숨기고 메뉴·키보드 탐색 중에는 접근을 유지한다.
export function useHomeHeaderScroll(root: RefObject<HTMLElement | null>, enabled: boolean, menuOpen: boolean) {
  useEffect(function observeHomeScroll() {
    const header = root.current;
    if (!header) return;
    header.dataset.scrollHidden = "false";
    if (!enabled) return;
    let previous = Math.max(0, window.scrollY);
    let travel = 0;
    let direction = 0;
    let frameId = 0;

    // 기능 : 작은 스크롤 흔들림을 걸러 내고 위쪽 복귀·열린 메뉴·헤더 초점을 우선한다.
    function update() {
      frameId = 0;
      if (!header) return;
      const current = Math.max(0, window.scrollY);
      const delta = current - previous;
      previous = current;
      if (current < 32 || menuOpen || header.contains(document.activeElement)) {
        header.dataset.scrollHidden = "false"; travel = 0; direction = 0; return;
      }
      const nextDirection = Math.sign(delta);
      if (nextDirection && nextDirection !== direction) { travel = 0; direction = nextDirection; }
      travel += delta;
      if (Math.abs(travel) >= 12) { header.dataset.scrollHidden = String(travel > 0); travel = 0; }
    }
    // 기능 : 같은 화면 프레임에 들어온 스크롤 이벤트를 하나로 합친다.
    function schedule() { if (!frameId) frameId = requestAnimationFrame(update); }
    // 기능 : 숨겨진 탐색에 키보드 초점이 들어오면 즉시 헤더와 본문 상단 여백을 복구한다.
    function reveal() { if (header) header.dataset.scrollHidden = "false"; travel = 0; direction = 0; previous = Math.max(0, window.scrollY); }
    window.addEventListener("scroll", schedule, { passive: true });
    header.addEventListener("focusin", reveal);
    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("scroll", schedule);
      header.removeEventListener("focusin", reveal);
      header.dataset.scrollHidden = "false";
    };
  }, [root, enabled, menuOpen]);
}
