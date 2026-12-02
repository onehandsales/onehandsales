import { IntroductionHero, IntroductionOverview, IntroductionTestimonial, IntroductionBanners,
  IntroductionTiles, CrmTemplates, CrmFaq, RelatedArticles, introductionContent, useIntroductionEntry } from "@/features/public-introduction";
import type { IntroductionId } from "@/features/public-introduction";
import { SupportAndTrial } from "@/features/public-web";
import "@/styles/public-introduction.css";

// 기능 : 세 소개를 조립하고 화면 진입 수명과 유실 초점 복구를 소개 전용 hook에 위임한다.
export function IntroductionPage({ id }: { id: IntroductionId }) {
  const { entryKey, rememberFocus } = useIntroductionEntry();
  const page = introductionContent[id];
  const crm = id === "crm";
  // 이유 : FAQ·데모·검증 오류는 화면 진입에 속하며 이메일 초안은 상위 공개 공급자의 경로별 수명을 따른다.
  return <div key={entryKey} className={`intro-page intro-page-${id}`} onFocusCapture={rememberFocus}>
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
