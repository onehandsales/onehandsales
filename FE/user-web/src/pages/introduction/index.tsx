import { IntroductionHero, IntroductionOverview, IntroductionTestimonial, IntroductionBanners,
  IntroductionTiles, CrmTemplates, CrmFaq, RelatedArticles, introductionContent } from "@/features/public-introduction";
import type { IntroductionId } from "@/features/public-introduction";
import { useLocation } from "react-router-dom";
import { SupportAndTrial, usePublicExperience } from "@/features/public-web";
import "@/styles/public-introduction.css";

// 기능 : 세 소개를 조립하고 이력·사용자 범위가 바뀌면 이전 화면의 일시적인 제어 상태를 폐기한다.
export function IntroductionPage({ id }: { id: IntroductionId }) {
  const { key } = useLocation();
  const { scope } = usePublicExperience();
  const page = introductionContent[id];
  const crm = id === "crm";
  // 이유 : FAQ·데모·검증 오류는 화면 진입에 속하며 이메일 초안은 상위 공개 공급자의 경로별 수명을 따른다.
  return <div key={`${scope}:${key}`} className={`intro-page intro-page-${id}`}>
    <IntroductionHero page={page} /><IntroductionOverview page={page} />
    {!crm && <IntroductionTestimonial page={page} />}
    <IntroductionBanners page={page} />
    {crm && <><IntroductionTestimonial page={page} /><CrmTemplates /></>}
    <IntroductionTiles page={page} />
    <SupportAndTrial />
    {crm && <CrmFaq />}
    {id === "small-businesses" && <RelatedArticles />}
  </div>;
}
