import { useLayoutEffect, useRef, type MouseEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { usePublicExperience } from "../data/public-context";
import { publicHistoryIndex, type PublicOrigin } from "../model/public-origin";

// 기능 : 같은 탭의 현재 URL·이력 위치·메모리 수명을 공개 화면의 복귀 정보로 만든다.
export function usePublicOrigin() {
  const location = useLocation();
  const { scope } = usePublicExperience();
  const index = publicHistoryIndex();
  return index === undefined ? undefined : { path: location.pathname + location.search + location.hash, key: location.key, index, scope };
}

// 기능 : 같은 방문에서 출발 이력으로의 중복 이동을 막고 보조 클릭에는 원래 링크를 제공한다.
export function usePublicOriginBack(origin: PublicOrigin | undefined) {
  const { key } = useLocation();
  const navigate = useNavigate();
  const moving = useRef(false);
  const scope = origin?.scope;

  // 기능 : 다른 방문이나 목 범위에서는 새로운 복귀를 허용한다.
  useLayoutEffect(function resetBackRequest() {
    moving.current = false;
  }, [key, scope]);

  // 기능 : 보존된 출발 이력에 한 번만 이동해 주소와 읽던 위치를 복원한다.
  function goBack(event: MouseEvent<HTMLAnchorElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const index = publicHistoryIndex();
    if (!origin || index === undefined || index <= origin.index) return;
    event.preventDefault();
    if (moving.current) return;
    moving.current = true;
    void navigate(origin.index - index);
  }

  return goBack;
}
