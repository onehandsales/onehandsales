import { ClientExperience, FinanceOverview, LandingHero, ProductOverview, SupportAndTrial, Testimonials } from "@/features/public-web";

// 기능 : 첫 방문자가 업무 소개와 가능한 행동을 찾아 기존 목적지로 이동하도록 공개 홈을 조립한다.
export function PublicPage() {
  return <div className="public-home"><LandingHero /><ProductOverview /><ClientExperience /><FinanceOverview /><Testimonials /><SupportAndTrial story /></div>;
}
