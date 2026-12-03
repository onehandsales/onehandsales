import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { useLocation } from "react-router-dom";
import { usePreviewEnvironment } from "@/features/preview";

type NavigationState = { revision: number; collapsed: boolean; mobileEntry: string | null };
type FocusIntent = { entry: string; revision: number; from: Element | null; replacedOnly?: boolean };
const desktopQuery = "(min-width: 761px)";

// 기능 : 셸 탐색의 방문·실행 범위와 폭 변경을 관리하며 업무 화면과 저장소 수명은 유지한다.
export function useWorkspaceNavigation(getEntryKey: () => string) {
  const { key } = useLocation();
  const { runtime, state: preview } = usePreviewEnvironment();
  const revision = preview.revision;
  const [navigation, setNavigation] = useState<NavigationState>({ revision, collapsed: false, mobileEntry: null });
  const desktopSidebar = useRef<HTMLElement>(null);
  const mobileTrigger = useRef<HTMLButtonElement>(null);
  const mounted = useRef(false);
  const intent = useRef<FocusIntent | null>(null);
  const previousMenu = useRef<{ entry: string; revision: number } | null>(null);
  const collapsed = navigation.revision === revision && navigation.collapsed;
  const mobileOpen = navigation.revision === revision && navigation.mobileEntry === key;

  // 기능 : 정리된 셸의 이벤트가 새 화면의 탐색 상태를 변경하지 못하게 한다.
  useLayoutEffect(function ownNavigation() {
    mounted.current = true;
    // 기능 : 셸을 떠나면 이벤트 소유권과 아직 소비하지 않은 초점 의도를 폐기한다.
    return function releaseNavigation() { mounted.current = false; intent.current = null; };
  }, []);
  // 기능 : 범위 초기화로 제거될 탐색 제어만 기억해 새 문맥에서 유실된 초점을 복구한다.
  useLayoutEffect(function watchScope() {
    return runtime.subscribe(function rememberRemovedControl() {
      const active = document.activeElement;
      if (desktopSidebar.current?.contains(active)) intent.current = { entry: getEntryKey(), revision: runtime.getSnapshot().revision, from: active, replacedOnly: true };
    });
  }, [getEntryKey, runtime]);
  // 기능 : React 반영 전에도 실제 라우터와 실행 범위가 일치하는 현재 방문만 허용한다.
  function isCurrent() { return mounted.current && runtime.getSnapshot().revision === revision && getEntryKey() === key; }
  // 기능 : 현재 방문의 링크만 실행하며 수정 키·새 탭의 기본 링크 계약을 보존한다.
  function guardNavigation(event: MouseEvent<HTMLElement>) {
    if (!(event.target instanceof Element) || !event.target.closest("a[href]")) return;
    if (!isCurrent()) { event.preventDefault(); event.stopPropagation(); }
  }
  // 기능 : 접힘을 전환하고 교체되는 버튼의 초점을 같은 실행 범위에서만 복구한다.
  function toggleSidebar() {
    if (!isCurrent()) return;
    intent.current = { entry: key, revision, from: document.activeElement };
    setNavigation(value => ({ revision, collapsed: value.revision === revision ? !value.collapsed : true, mobileEntry: null }));
  }
  // 기능 : 다른 모달을 겹치지 않고 현재 모바일 방문에서만 작업공간 탐색을 연다.
  function openMobile() {
    if (!isCurrent() || window.matchMedia(desktopQuery).matches || document.querySelector("dialog[open]")) return;
    intent.current = null;
    setNavigation(value => ({ revision, collapsed: value.revision === revision && value.collapsed, mobileEntry: key }));
  }
  // 기능 : 현재 메뉴만 닫고 사용자가 다른 제어로 옮긴 초점은 보존한다.
  function closeMobile() {
    if (!isCurrent()) return;
    setNavigation(value => ({ ...value, mobileEntry: null }));
  }

  // 기능 : 모달 정리 후 최종 폭·방문과 초점 소유권을 확인하고 오래된 열림 상태를 폐기한다.
  useEffect(function settleNavigation() {
    const wasOpen = previousMenu.current;
    previousMenu.current = mobileOpen ? { entry: key, revision } : null;
    const pending = intent.current; intent.current = null;
    if (mounted.current && runtime.getSnapshot().revision === revision && getEntryKey() === key && !mobileOpen) {
      const active = document.activeElement;
      const toggle = window.matchMedia(desktopQuery).matches
        ? desktopSidebar.current?.querySelector<HTMLButtonElement>(".app-sidebar-brand button") : mobileTrigger.current;
      const ownsReturn = active === document.body || active === mobileTrigger.current || active === toggle;
      if (wasOpen && ownsReturn) {
        const target = wasOpen.entry !== key ? document.getElementById("main-content") : toggle;
        target?.focus({ preventScroll: true });
      } else if (pending && pending.entry === key && pending.revision === revision && (!pending.replacedOnly || !pending.from?.isConnected) &&
        (active === pending.from || active === document.body)) toggle?.focus({ preventScroll: true });
    }
    if (navigation.revision !== revision) setNavigation({ revision, collapsed: false, mobileEntry: null });
    else if (navigation.mobileEntry && navigation.mobileEntry !== key) setNavigation({ ...navigation, mobileEntry: null });
  }, [navigation, key, revision, runtime, getEntryKey, mobileOpen]);

  // 기능 : 숨겨지는 탐색의 초점만 이동하고 폭·이력·범위가 경합하면 최종 화면에 처리를 한정한다.
  useEffect(function followWidth() {
    const media = window.matchMedia(desktopQuery);
    // 기능 : 현재 방문의 데스크톱 전환에서 아직 반영 전인 열기도 취소하고 초점은 최종 폭으로 결정한다.
    function change() {
      if (!mounted.current || runtime.getSnapshot().revision !== revision || getEntryKey() !== key) return;
      const active = document.activeElement;
      if (!media.matches) {
        if (desktopSidebar.current?.contains(active)) mobileTrigger.current?.focus({ preventScroll: true });
      } else {
        // 이유 : 렌더의 mobileOpen이 false여도 앞선 클릭이 열기를 예약했을 수 있다.
        setNavigation(value => value.mobileEntry ? { ...value, mobileEntry: null } : value);
        if (!mobileOpen && active === mobileTrigger.current) {
          desktopSidebar.current?.querySelector<HTMLButtonElement>(".app-sidebar-brand button")?.focus({ preventScroll: true });
        }
      }
    }
    media.addEventListener("change", change);
    // 기능 : 이 방문의 폭 변경 구독만 정리한다.
    return function removeListener() { media.removeEventListener("change", change); };
  }, [getEntryKey, key, mobileOpen, revision, runtime]);

  return { collapsed, mobileOpen, desktopSidebar, mobileTrigger, toggleSidebar, openMobile, closeMobile, guardNavigation };
}
