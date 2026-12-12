import { useLocale } from "@/lib/i18n/use-locale";
import { publicHistoryIndex,usePublicExperience,usePublicOrigin } from "@/features/public-web";
import type { ReactNode } from "react";
import { Link,useLocation,useNavigate } from "react-router-dom";
import type { CompanyDestinationId } from "../data/company-destinations";
import { findCompanyDestination } from "../data/company-destinations";
import { readCompanyOrigin,useCompanyNavigationGuard } from "../model/company-history";
// 기능 : 외부 CTA에 전체 출발 URL·이력·메모리 수명을 연결해 정확한 로컬 복귀를 지원한다.
export function CompanyOutboundLink({ id, children, className }: { id: CompanyDestinationId; children: ReactNode; className?: string }) {
  const origin = usePublicOrigin();
  const navigate = useNavigate(), claimNavigation = useCompanyNavigationGuard();
  const returnState = { companyOrigin: origin?.path, companyOriginKey: origin?.key, companyOriginEntry: origin };
  // 기능 : 일반 클릭만 현재 방문에서 한 번 이동하고 수정 키·새 탭은 독립된 링크 동작을 유지한다.
  function open(event: React.MouseEvent<HTMLAnchorElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (claimNavigation()) void navigate(`/outbound/${id}`, { state: returnState, flushSync: true });
  }
  return <Link className={className} to={`/outbound/${id}`} state={returnState} onClick={open}>{children}</Link>;
}
// 기능 : 확인된 외부 목적지를 안내하고 실제 전송 없이 이전 로컬 화면으로 돌아간다.
export function CompanyOutbound({ id }: { id: string }) {
  const { t } = useLocale();
  const destination = findCompanyDestination(id); const location = useLocation(); const navigate = useNavigate();
  const { scope } = usePublicExperience();
  const claimNavigation = useCompanyNavigationGuard();
  // 기능 : 유효한 출발 이력까지 중간 이동을 건너뛰고 새로고침·교체·직접 진입은 고정 경로로 복귀한다.
  function returnToSource() {
    if (!claimNavigation()) return;
    const origin = readCompanyOrigin(location.state?.companyOriginEntry, scope);
    const index = publicHistoryIndex();
    if (origin && index !== undefined && index > origin.index) void navigate(origin.index - index);
    else void navigate(destination?.origin ?? "/", { replace: true, flushSync: true });
  }
  return <section className="company-outbound company-heading public-container">
    <h1>{t({ key: destination?.title ?? "commercialSite.outboundMissing" })}</h1>
    <p>{t({ key: destination?.description ?? "commercialSite.outboundUnavailable" })}</p>
    {destination && <dl><dt>{t({ key: "commercialSite.externalDestination" })}</dt><dd><bdi>{destination.source}</bdi></dd></dl>}
    <div className="company-actions">
      <button type="button" className="public-button" onClick={returnToSource}>{t({ key: "publicSite.backPage" })}</button>
      <Link className="public-feature-link" to="/">{t({ key: "publicSite.backHome" })}</Link>
    </div>
  </section>;
}
