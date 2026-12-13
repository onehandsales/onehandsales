import { useLocale } from "@/lib/i18n/use-locale";
import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { readPublicOrigin, usePublicExperience, usePublicOrigin, usePublicOriginBack } from "@/features/public-web";

// 기능 : 카드·본문 관련 기사가 같은 탭의 전체 출발 URL과 이력을 전달하게 한다.
export function ArticleLink({ to, children }: { to: string; children: ReactNode }) {
  const origin = usePublicOrigin();
  return <Link to={to} state={{ articleOrigin: origin }}>{children}</Link>;
}

// 기능 : 같은 메모리의 출발 이력으로 복귀하고 직접 진입·새 탭·초기화는 기본 블로그로 연결한다.
export function ArticleBackLink() {
  const { t } = useLocale();
  const { state } = useLocation();
  const { scope } = usePublicExperience();
  const candidate = readPublicOrigin(state?.articleOrigin, scope);
  const origin = candidate && /^\/(blog(?:[/?#]|$)|software\/small-businesses(?:[?#]|$))/.test(candidate.path) ? candidate : undefined;
  const handleBack = usePublicOriginBack(origin);
  const backLabel = origin?.path.startsWith("/software/") ? "resources.backSmallBusiness"
    : origin?.path.startsWith("/blog/") ? "resources.backPreviousArticle" : "resources.backBlog";
  return <Link className="article-back" to={origin?.path ?? "/blog"} onClick={handleBack}>← {t({ key: backLabel })}</Link>;
}
