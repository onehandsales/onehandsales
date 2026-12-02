import { Link, useLocation, useNavigate } from "react-router-dom";
import { useRef, type ReactNode } from "react";
import { localPublicPath } from "../model/public-destinations";
import { usePublicExperience } from "../data/public-context";
import type { PublicIntentOptions } from "../data/public-context";
import { usePublicOrigin } from "../hooks/use-public-origin";

// 기능 : 공개 링크를 로컬 목적지로 연결하고 소셜 안내에는 전체 출발 이력과 메모리 수명을 전달한다.
export function PublicLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  const origin = usePublicOrigin();
  const path = localPublicPath(href);
  const social = path === "/outbound/linkedin" || path === "/outbound/twitter";
  return <Link to={path} state={social ? { companyOrigin: origin?.path, companyOriginKey: origin?.key, companyOriginEntry: origin } : undefined} className={className}>{children}</Link>;
}

// 기능 : 가입 CTA의 출처·복귀 상태를 한 번 인계하고 즉시 화면을 전환해 재진입 잠금을 남기지 않는다.
export function SignupLink({ source, children, className = "public-button", intentOptions }: { source: string; children: ReactNode; className?: string; intentOptions?: PublicIntentOptions }) {
  const { start } = usePublicExperience();
  const { pathname, search, hash, state } = useLocation();
  const navigate = useNavigate();
  const navigating = useRef(false);
  // 기능 : 일반 클릭의 복귀 정보와 화면 전환을 즉시 확정하고 새 탭은 독립적인 기본 이동으로 남긴다.
  function handleClick(event: React.MouseEvent<HTMLAnchorElement>) {
    if (!event.defaultPrevented && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && event.button === 0) {
      event.preventDefault();
      if (pathname === "/signup" || navigating.current) return;
      navigating.current = true;
      const publicIntentId = start(source, pathname, false, { returnTo: pathname + search + hash, returnState: state, ...intentOptions });
      void navigate("/signup", { state: { publicIntentId }, flushSync: true });
    }
  }
  return <Link to="/signup" className={className} onClick={handleClick}>{children}</Link>;
}
