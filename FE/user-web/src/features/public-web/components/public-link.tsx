import { Link, useLocation, useNavigate } from "react-router-dom";
import { useRef, type ReactNode } from "react";
import { localPublicPath } from "../model/public-destinations";
import { usePublicExperience } from "../data/public-context";
import type { PublicIntentOptions } from "../data/public-context";
import { usePublicOrigin } from "../hooks/use-public-origin";
import { usePreviewEnvironment } from "@/features/preview";

// 기능 : 소셜 안내 링크만 실행 문맥과 출발 이력을 검사하고 일반 공개 메뉴의 의존성과 분리한다.
function SocialDestinationLink({ path, children, className }: { path: string; children: ReactNode; className?: string }) {
  const origin = usePublicOrigin();
  const { pathname } = useLocation();
  const { runtime, state } = usePreviewEnvironment();
  // 기능 : 소셜 안내의 중복 진입과 이동·범위 변경 직후의 이전 이벤트를 막고 수정 키 동작은 보존한다.
  function guardSocialNavigation(event: React.MouseEvent<HTMLAnchorElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const source = pathname.replace(/^\/outbound\//i, "/outbound/").replace(/\/+$/, "");
    if (source === path || runtime.getSnapshot().revision !== state.revision || (origin && (window.history.state?.key ?? "default") !== origin.key)) event.preventDefault();
  }
  return <Link to={path} state={{ companyOrigin: origin?.path, companyOriginKey: origin?.key, companyOriginEntry: origin }} className={className} onClick={guardSocialNavigation}>{children}</Link>;
}

// 기능 : 일반 공개 메뉴는 기본 로컬 링크로 연결하고 소셜 안내에만 출발 이력·범위 보호를 적용한다.
export function PublicLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  const origin = usePublicOrigin();
  const path = localPublicPath(href);
  return path === "/outbound/linkedin" || path === "/outbound/twitter"
    ? <SocialDestinationLink path={path} className={className}>{children}</SocialDestinationLink>
    : <Link to={path} state={{ publicPendingOrigin: origin }} className={className}>{children}</Link>;
}

type AuthLinkProps = { source: string; children: ReactNode; className?: string; intentOptions?: PublicIntentOptions };

// 기능 : 공개 진입의 출발 상태를 고정해 기존 인증 화면으로 한 번만 인계한다.
export function PublicAuthLink({ source, children, className, intentOptions, destination }: AuthLinkProps & { destination: "/login" | "/signup" }) {
  const { start } = usePublicExperience();
  const { pathname, search, hash, state } = useLocation();
  const navigate = useNavigate();
  const navigating = useRef(false);
  // 기능 : 일반 클릭의 복귀 정보와 화면 전환을 즉시 확정하고 새 탭은 독립적인 기본 이동으로 남긴다.
  function handleClick(event: React.MouseEvent<HTMLAnchorElement>) {
    if (!event.defaultPrevented && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && event.button === 0) {
      event.preventDefault();
      if (pathname === destination || navigating.current) return;
      navigating.current = true;
      const publicIntentId = start(source, pathname, false, { returnTo: pathname + search + hash, returnState: state, ...intentOptions });
      void navigate(destination, { state: { publicIntentId }, flushSync: true });
    }
  }
  return <Link to={destination} className={className} onClick={handleClick}>{children}</Link>;
}

// 기능 : 공개 가입 행동에 공통 버튼 표현과 기존 가입 인계 목적지를 제공한다.
export function SignupLink({ className = "public-button", ...props }: AuthLinkProps) {
  return <PublicAuthLink {...props} className={className} destination="/signup" />;
}
