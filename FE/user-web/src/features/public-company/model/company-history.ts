import { useLayoutEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { publicHistoryIndex, readPublicOrigin, usePublicExperience } from "@/features/public-web";
import { usePreviewEnvironment } from "@/features/preview";

export type CompanyHistoryRouter = {
  getLocation: () => { key: string; pathname: string; search: string; hash: string };
  getAction: () => string;
  subscribe: (listener: () => void) => () => void;
};

// 의미 : 현재 앱에서 직접 관찰한 이력만 보관하며 새 공급자·Reset 때 이전 탭 수명의 기록을 폐기한다.
let historyScope = "";
const entries = new Map<number, { key: string; path: string }>();
let currentEntry: (() => string | undefined) | undefined;
const navigationListeners = new Set<() => void>();

// 기능 : 공통 라우트에서 방문·교체·분기된 이력을 기록해 외부 안내의 오래된 출발 정보를 거부한다.
export function useCompanyHistory(router: CompanyHistoryRouter) {
  const { scope } = usePublicExperience();
  const { runtime, state } = usePreviewEnvironment();
  // 기능 : 라우터 확정과 실행 문맥 변경을 즉시 기록해 화면 반영 전의 이력 교체·분기도 추적한다.
  useLayoutEffect(function recordCompanyHistory() {
    entries.clear(); historyScope = scope;
    let lastKey: string | undefined;
    // 기능 : 공급자가 살아 있고 같은 실행 문맥일 때만 실제 라우터의 현재 이력 키를 제공한다.
    function readCurrentEntry() { return runtime.getSnapshot().revision === state.revision ? router.getLocation().key : undefined; }
    currentEntry = readCurrentEntry;
    // 기능 : 확정된 새 이력만 기록하고 이동을 기다리던 제어의 잠금을 해제한다.
    function record() {
      const location = router.getLocation(), index = publicHistoryIndex();
      if (!readCurrentEntry() || index === undefined || lastKey === location.key) return;
      if (router.getAction() === "PUSH") {
        for (const entryIndex of entries.keys()) if (entryIndex >= index) entries.delete(entryIndex);
      }
      entries.set(index, { key: location.key, path: location.pathname + location.search + location.hash });
      lastKey = location.key;
      navigationListeners.forEach(listener => listener());
    }
    record();
    const unsubscribeRouter = router.subscribe(record);
    // 기능 : React 정리 전에도 이전 사용자·작업공간·Reset 이력을 즉시 폐기한다.
    const unsubscribeRuntime = runtime.subscribe(function invalidateScope() { entries.clear(); navigationListeners.forEach(listener => listener()); });
    // 기능 : 이 소유자의 구독과 이력만 정리해 새 공급자에 과거 방문을 남기지 않는다.
    return function dispose() {
      unsubscribeRouter(); unsubscribeRuntime();
      if (currentEntry === readCurrentEntry) { currentEntry = undefined; historyScope = ""; entries.clear(); }
    };
  }, [router, runtime, state.revision, scope]);
}

// 기능 : 현재 방문의 이동만 한 번 허용하고 새 이력·문맥 이후에는 재실행하되 오래된 이벤트를 거부한다.
export function useCompanyNavigationGuard() {
  const location = useLocation(), { scope } = usePublicExperience();
  const claimed = useRef(false);
  useLayoutEffect(function watchNavigation() {
    // 기능 : 확정 이동과 문맥 변경에서만 이전 이동 잠금을 해제한다.
    function release() { claimed.current = false; }
    navigationListeners.add(release);
    return () => { navigationListeners.delete(release); };
  }, []);
  // 기능 : DOM 정리 여부와 무관하게 실제 라우터 키·실행 범위가 일치하는 이벤트만 소비한다.
  return function claimNavigation() {
    if (claimed.current || historyScope !== scope || currentEntry?.() !== location.key) return false;
    claimed.current = true; return true;
  };
}

// 기능 : 같은 메모리 수명에서 아직 존재하는 출발 주소·키·이력 위치가 모두 일치할 때만 복귀를 허용한다.
export function readCompanyOrigin(value: unknown, scope: string) {
  const origin = readPublicOrigin(value, scope);
  const observed = origin && historyScope === scope && currentEntry?.() ? entries.get(origin.index) : undefined;
  return observed?.key === origin?.key && observed?.path === origin?.path ? origin : undefined;
}
