import { Play } from "lucide-react";
import { useLocale } from "@/lib/i18n/use-locale";
import { readReviewSummary } from "../data/review-copy";
import { useRef } from "react";
import type { MouseEvent, ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Dialog } from "@/components/ui/dialog";
import { SignupLink, usePublicExperience, usePublicOrigin } from "@/features/public-web";
import { reviewPoster, reviewCards, reviewDestinations } from "../data/commercial-data";
import { useReviewVideo } from "../hooks/use-review-video";

// 기능 : 확인된 후기 외부 주소와 복귀 상태를 실제 외부 호출 없이 로컬 안내 화면에 인계한다.
function ReviewLink({ id, children, className }: { id: string; children: ReactNode; className?: string }) {
  const { start } = usePublicExperience();
  const { pathname, search, hash, state } = useLocation();
  const navigate = useNavigate();
  const publicPendingOrigin = usePublicOrigin();
  const submitted = useRef(false);
  const destination = reviewDestinations.find(item => item.id === id);
  if (!destination) return <>{children}</>;
  const path = destination.path;
  // 기능 : 일반 클릭의 출처·복귀 상태와 안내 전환을 즉시 확정하고 새 탭은 독립적으로 연다.
  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (submitted.current) return;
    submitted.current = true;
    const publicIntentId = start(`reviews-${id}`, pathname, false, { returnTo: pathname + search + hash, returnState: state });
    void navigate(path, { state: { publicIntentId, publicPendingOrigin }, flushSync: true });
  }
  return <Link to={path} onClick={handleClick} className={className}>{children}</Link>;
}

// 기능 : 참고 후기와 출처를 표시하고 기존 가입 경로를 유지한다.
export function ReviewsHero() {
  const { t } = useLocale();
  return <section className="reviews-heading public-container">
    <h1>{t({ key: "commercialSite.reviewTitle" })}</h1>
    <p>{t({ key: "commercialSite.reviewIntro" })}</p>
    <div className="reviews-ratings">
      <ReviewLink id="g2" className="public-text-link">{t({ key: "commercialSite.g2" })}</ReviewLink>
      <ReviewLink id="capterra" className="public-text-link">{t({ key: "commercialSite.capterra" })}</ReviewLink>
    </div>
    <SignupLink source="reviews-hero">{t({ key: "publicSite.startFree" })}</SignupLink>
  </section>;
}

// 기능 : 자료의 포스터에서 미제공 영상 안내를 열고 초점을 복귀한다.
export function ReviewVideo() {
  const { t } = useLocale();
  const { open, setOpen, posterRef } = useReviewVideo();
  return <section className="review-video public-container" aria-label={t({ key: "commercialSite.video" })}>
    <button ref={posterRef} type="button" className="review-video-poster" aria-label={t({ key: "commercialSite.videoOpen" })} onClick={() => setOpen(true)}>
      <img className="review-poster-image" src={reviewPoster} alt="" width="1400" height="788" loading="lazy"/>
      <span className="review-play"><Play size={22} aria-hidden="true"/>{t({ key: "commercialSite.videoOpen" })}</span>
    </button>
    {open && <Dialog title={t({ key: "commercialSite.videoTitle" })} onClose={() => setOpen(false)}>
      <p>{t({ key: "commercialSite.videoUnavailable" })}</p>
      <button type="button" className="public-button" onClick={() => setOpen(false)}>{t({ key: "commercialSite.backReviews" })}</button>
    </Dialog>}
  </section>;
}

// 기능 : 후기와 출처를 같은 앵커에 보존하고 영어 원문과 현지어 요약을 표시한다.
export function ReviewGrid() {
  const { locale, t } = useLocale();
  return <section className="review-section public-container">
    <h2>{t({ key: "commercialSite.reviewsList" })}</h2>
    <div className="review-grid">{reviewCards.map(card => {
      const localized = readReviewSummary(card.id, locale);
      const role = localized?.[0] ?? card.role;
      return <article className="review-card" id={card.id} key={card.id}>
        <h3>{card.name} <span>{card.sourceHref ? <ReviewLink id={card.id}>{role}</ReviewLink> : role}</span></h3>
        {localized ? <><p>{localized[1]}</p><details><summary>{t({ key: "commercialSite.reviewOriginal" })}</summary><p lang="en">{card.text}</p></details></> : <p lang="en">{card.text}</p>}
      </article>;
    })}</div>
  </section>;
}
