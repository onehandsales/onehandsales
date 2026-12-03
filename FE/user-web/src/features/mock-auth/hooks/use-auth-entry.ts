import { useEffect, useMemo, useReducer } from "react";
import { useLocation } from "react-router-dom";
import { usePreviewEnvironment } from "@/features/preview";
import { useMockAuth } from "../data/auth-context";

// 의미 : 앱이 공급하는 읽기 전용 이력 포트이며 인증 feature는 앱 라우터를 역참조하지 않는다.
export type AuthEntrySource = { getKey: () => string; subscribe: (listener: () => void) => () => void };

// 기능 : 화면 정리 전 이력·사용자·시나리오 변경을 감지하여 이전 인증 이벤트와 요청을 무효화한다.
export function useAuthEntry(source: AuthEntrySource) {
  const location = useLocation(); const { state, runtime } = usePreviewEnvironment(); const { state: auth, store } = useMockAuth();
  const [epoch, restart] = useReducer((value: number) => value + 1, 0);
  // 기능 : 같은 주소로 즉시 돌아와도 이전 방문의 요청 신호를 다시 활성화하지 않는다.
  const lifetime = useMemo(() => ({ key: location.key, revision: state.revision, scenario: auth.scenario, epoch, controller: new AbortController(), leftEntry: false, invalidated: false }), [location.key, state.revision, auth.scenario, epoch]);
  // 기능 : 라우터·실행 범위의 동기 알림에서 지연 요청을 중단하고 다음 렌더에는 새 수명을 제공한다.
  useEffect(function watchEntry() {
    // 이유 : StrictMode의 동일 방문 효과 재연결은 새 요청 신호를 쓰며 이미 취소된 요청 신호는 되살리지 않는다.
    if (lifetime.controller.signal.aborted && !lifetime.invalidated) lifetime.controller = new AbortController();
    // 기능 : 원래 방문이나 실행 범위를 벗어난 순간만 취소하며 정상 가입의 결과 판정은 호출자가 수행한다.
    function invalidate() {
      const moved = source.getKey() !== location.key;
      if (moved) lifetime.leftEntry = true;
      const changed = moved || runtime.getSnapshot().revision !== state.revision || store.getSnapshot().scenario !== auth.scenario;
      if (!lifetime.controller.signal.aborted && changed) {
        lifetime.invalidated = true; lifetime.controller.abort();
      } else if (!changed && lifetime.invalidated) {
        // 이유 : 이동 렌더를 선점하지 않고 같은 이력으로 즉시 돌아온 경우에만 새 수명을 요청한다.
        lifetime.invalidated = false; restart();
      }
    }
    const releases = [source.subscribe(invalidate), runtime.subscribe(invalidate), store.subscribe(invalidate)];
    invalidate();
    // 기능 : 구독과 신호를 정리하되 정상 가입의 자체 범위 전환을 이력 이탈로 오인하지 않는다.
    return function disposeEntry() { releases.forEach(release => release()); lifetime.controller.abort(); };
  }, [source, location.key, state.revision, auth.scenario, runtime, store, lifetime]);
  // 기능 : 렌더 이전에도 실제 이력·범위·시나리오가 일치하는 조작만 허용한다.
  function isCurrent() { return !lifetime.controller.signal.aborted && source.getKey() === location.key && runtime.getSnapshot().revision === state.revision && store.getSnapshot().scenario === auth.scenario; }
  // 기능 : 가입 성공이 만든 새 범위는 허용하되 원래 이력을 떠난 완료 이동은 거부한다.
  function isSameEntry() { return !lifetime.leftEntry && source.getKey() === location.key; }
  return { isCurrent, isSameEntry, lifetime, revision: state.revision };
}
