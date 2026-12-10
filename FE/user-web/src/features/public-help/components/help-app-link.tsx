import type { MouseEvent, ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { usePreviewEnvironment } from "@/features/preview";

// 기능 : 도움말의 앱 진입에서 익명 인증과 가상 앱을 구분하고 명시적 취소에 필요한 출발 정보를 전달한다.
export function HelpAppLink({ children, onNavigate, target: destination = "/app" }: { children: ReactNode; onNavigate?: () => void; target?: "/app" | "/app/settings/branding" }) {
  const location = useLocation(); const { state, runtime } = usePreviewEnvironment();
  const navigate = useNavigate();
  const target = state.session ? destination : "/login?returnTo=" + encodeURIComponent(destination);
  const origin = { helpAuthOrigin: location.pathname + location.search + location.hash, helpAuthReturnState: location.state };
  // 기능 : 오래된 범위의 클릭은 거부하고 일반 클릭만 안내를 닫으며 수정 키 링크는 유지한다.
  function enterApp(event: MouseEvent<HTMLAnchorElement>) {
    if (runtime.getSnapshot().revision !== state.revision) { event.preventDefault(); return; }
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.defaultPrevented) return;
    event.preventDefault(); onNavigate?.();
    // 이유 : 이동을 즉시 확정해 중복 클릭 이력을 막고 재진입에 남는 별도 제출 잠금은 만들지 않는다.
    void navigate(target, { state: origin, flushSync: true });
  }
  return <Link to={target} state={origin} onClick={enterApp}>{children}</Link>;
}
