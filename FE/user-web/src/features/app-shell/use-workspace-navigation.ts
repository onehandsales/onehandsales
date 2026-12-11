import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { useLocation } from "react-router-dom";
import { usePreviewEnvironment } from "@/features/preview";

const desktopQuery = "(min-width: 901px)";

// 기능 : 접이식 업무 메뉴와 현재 방문의 탐색·초점 수명을 관리한다.
export function useWorkspaceNavigation(getEntryKey: () => string) {
  const location = useLocation(); const { key } = location;
  const { runtime, state: preview } = usePreviewEnvironment();
  const [opened, setOpened] = useState<{ entry: string; revision: number } | null>(null);
  const menuTrigger = useRef<HTMLButtonElement>(null);
  const mounted = useRef(false);
  const previousOpen = useRef(false);
  const menuOpen = opened?.entry === key && opened.revision === preview.revision;
  // 기능 : 제거된 셸의 이벤트가 다음 방문에 영향을 주지 않도록 소유권을 해제한다.
  useLayoutEffect(function ownNavigation() {
    mounted.current = true;
    return function releaseNavigation() { mounted.current = false; };
  }, []);
  // 기능 : 이력과 실행 범위를 함께 비교해 늦은 링크·메뉴 이벤트를 차단한다.
  function isCurrent() { return mounted.current && getEntryKey() === key && runtime.getSnapshot().revision === preview.revision; }
  // 기능 : 현재 방문의 링크만 이동시키고 수정 키·새 탭 링크의 기본 계약을 유지한다.
  function guardNavigation(event: MouseEvent<HTMLElement>) {
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
    if (!link) return;
    if (!isCurrent()) { event.preventDefault(); event.stopPropagation(); return; }
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target === "_blank") return;
    if (menuOpen && link.pathname + link.search + link.hash === location.pathname + location.search + location.hash) {
      event.preventDefault(); event.stopPropagation(); setOpened(null);
      document.getElementById("main-content")?.focus({ preventScroll: true });
    }
  }
  // 기능 : 다른 모달 위에 메뉴를 겹치지 않고 현재 방문에서만 전체 업무를 연다.
  function openMenu() { if (isCurrent() && !document.querySelector("dialog[open]")) setOpened({ entry: key, revision: preview.revision }); }
  // 기능 : 현재 방문이 소유한 메뉴만 닫고 실제 초점 복구는 공통 모달에 맡긴다.
  function closeMenu() { if (isCurrent()) setOpened(null); }
  // 기능 : 이동·권한 변경으로 닫힌 메뉴의 유실된 초점만 현재 본문으로 돌린다.
  useEffect(function releaseMovedMenu() {
    const active = document.activeElement;
    if (previousOpen.current && !menuOpen && (active === document.body || !active?.isConnected || (active === menuTrigger.current && window.matchMedia(desktopQuery).matches))) document.getElementById("main-content")?.focus({ preventScroll: true });
    previousOpen.current = menuOpen;
    if (opened && !menuOpen) setOpened(null);
  }, [key, menuOpen, opened]);

  // 기능 : 화면 폭 변경으로 숨겨진 탐색의 초점을 보이는 제어로 옮기고 PC에서는 모바일 메뉴를 정리한다.
  useEffect(function followWidth() {
    const media = window.matchMedia(desktopQuery);
    let previousFocus = document.activeElement;
    // 기능 : 브라우저가 숨겨진 요소를 먼저 blur하더라도 마지막 탐색 초점의 소유권을 확인한다.
    function rememberFocus() { previousFocus = document.activeElement; }
    // 기능 : 현재 방문에서 사라지는 탐색 초점만 복구하고 업무 입력이나 다른 모달의 초점은 유지한다.
    function changeWidth() {
      if (!mounted.current || getEntryKey() !== key || runtime.getSnapshot().revision !== preview.revision) return;
      const active = document.activeElement === document.body ? previousFocus : document.activeElement;
      if (media.matches) {
        setOpened(null);
        if (active === menuTrigger.current) document.getElementById("main-content")?.focus({ preventScroll: true });
      } else if (active?.isConnected && active.closest(".app-sidebar-desktop")) {
        menuTrigger.current?.focus({ preventScroll: true });
      }
    }
    document.addEventListener("focusin", rememberFocus);
    media.addEventListener("change", changeWidth);
    // 기능 : 방문이 바뀌거나 셸이 제거되면 해당 초점·화면 폭 구독을 해제한다.
    return function releaseWidth() {
      document.removeEventListener("focusin", rememberFocus);
      media.removeEventListener("change", changeWidth);
    };
  }, [getEntryKey, key, preview.revision, runtime]);
  return { menuOpen, menuTrigger, openMenu, closeMenu, guardNavigation };
}
