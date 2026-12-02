import { useEffect, useRef, type FocusEvent } from "react";
import { useLocation } from "react-router-dom";
import { usePublicExperience } from "@/features/public-web";

// 기능 : 소개의 이력·사용자 수명을 구분하고 재생성으로 유실된 내부 초점만 본문으로 복구한다.
export function useIntroductionEntry() {
  const { key } = useLocation();
  const { scope } = usePublicExperience();
  const focused = useRef<HTMLElement | null>(null);
  const entryKey = `${scope}:${key}`;

  // 기능 : 소개 안에서 마지막으로 초점을 받은 요소를 재진입 복구 대상으로 기억한다.
  function rememberFocus(event: FocusEvent<HTMLDivElement>) { focused.current = event.target; }

  // 기능 : 제거된 요소 때문에 body로 유실된 초점만 복구하고 살아 있는 사용자·페이지 초점은 보존한다.
  useEffect(function restoreEntryFocus() {
    if (focused.current && !focused.current.isConnected && document.activeElement === document.body) {
      document.querySelector<HTMLElement>("#main-content")?.focus({ preventScroll: true });
    }
    focused.current = null;
  }, [entryKey]);

  return { entryKey, rememberFocus };
}
