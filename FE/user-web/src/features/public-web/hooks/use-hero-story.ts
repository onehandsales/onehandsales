import { useEffect, useRef } from "react";
import type { PublicStoryCopy } from "@/lib/i18n/public-story-messages";
import { heroStoryFrame, storyProgress } from "../model/hero-story";
import { paintHeroStory } from "../model/paint-hero-story";

// 기능 : 스크롤 위치만으로 장면을 갱신하고 언어·크기·동작 줄이기 변경과 자원 정리를 관리한다.
export function useHeroStory(copy: PublicStoryCopy) {
  const root = useRef<HTMLElement>(null);
  useEffect(function observeStory() {
    const section = root.current;
    const stage = section?.querySelector<HTMLElement>(".hero-story-stage");
    const surface = section?.querySelector<HTMLElement>(".hero-story-surface");
    const canvas = section?.querySelector("canvas");
    if (!section || !stage || !surface || !canvas) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce), (max-height: 599px)");
    const intro = section.querySelector<HTMLElement>(".hero-story-intro");
    const captions = section.querySelectorAll<HTMLElement>(".hero-story-caption");
    let context: CanvasRenderingContext2D | null = null;
    try { context = typeof CanvasRenderingContext2D === "undefined" ? null : canvas.getContext("2d"); } catch { /* 기능 : 캔버스가 차단된 환경에서도 정적인 소개를 유지한다. */ }
    let disposed = false;
    let frameId = 0;
    let previous = "";
    const logo = new Image();

    // 기능 : 실제 스크롤 좌표에서 확장·문구·캔버스를 한 프레임에 맞추고 중복 그리기를 생략한다.
    function draw() {
      frameId = 0;
      if (disposed || !section || !stage || !surface || !canvas || !context || motion.matches) return;
      const top = Number.parseFloat(getComputedStyle(stage).top) || 0;
      const progress = storyProgress(section.getBoundingClientRect().top, section.offsetHeight, stage.offsetHeight, top);
      const frame = heroStoryFrame(progress);
      const inset = (1 - frame.expansion) * (innerWidth < 720 ? 8 : 16);
      surface.style.inset = `0 ${inset}px ${inset}px`;
      surface.style.borderRadius = `${(1 - frame.expansion) * 36}px`;
      if (intro) { intro.style.opacity = String(frame.introduction); intro.style.transform = `translateY(${-32 * (1 - frame.introduction)}px)`; }
      captions.forEach((caption, index) => {
        const opacity = frame.captions[index] ?? 0;
        caption.style.opacity = String(opacity);
        caption.style.transform = `translateY(${24 * (1 - opacity)}px)`;
      });
      section.dataset.scene = String(frame.scene);
      section.dataset.progress = progress.toFixed(5);
      const { width, height } = surface.getBoundingClientRect();
      if (!width || !height) return;
      const ratio = Math.min(devicePixelRatio || 1, 2, 2560 / width, 1600 / height);
      const font = getComputedStyle(section).fontFamily;
      const captionBottom = Math.max(0, ...Array.from(captions, caption => caption.offsetTop + caption.offsetHeight));
      const signature = `${progress}:${width}:${height}:${ratio}:${font}:${captionBottom}:${logo.complete}`;
      if (signature === previous) return;
      previous = signature;
      const pixelWidth = Math.round(width * ratio);
      const pixelHeight = Math.round(height * ratio);
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) { canvas.width = pixelWidth; canvas.height = pixelHeight; }
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);
      paintHeroStory(context, width, height, progress, copy, font, logo.complete && logo.naturalWidth ? logo : undefined, captionBottom);
    }
    // 기능 : 스크롤 이벤트가 몰려도 다음 화면 갱신에 한 번만 그리기를 예약한다.
    function schedule() { if (!disposed && !frameId) frameId = requestAnimationFrame(draw); }
    // 기능 : 글꼴·이미지가 준비된 뒤 같은 스크롤 위치를 완성된 자원으로 다시 그린다.
    function invalidate() { previous = ""; schedule(); }
    // 기능 : 동작 줄이기 또는 캔버스 사용 가능 여부에 맞춰 연출과 정적 소개를 전환한다.
    function configure() {
      section!.dataset.animated = String(Boolean(context) && !motion.matches);
      invalidate();
    }
    // 기능 : 캔버스 자원이 사라지면 빈 화면 대신 읽을 수 있는 소개를 노출한다.
    function loseContext() { context = null; configure(); }
    // 기능 : 브라우저가 캔버스 자원을 복구하면 현재 스크롤 위치부터 다시 그린다.
    function restoreContext() { context = canvas!.getContext("2d"); configure(); }
    configure();
    logo.onload = invalidate;
    logo.src = "/brand/logo-mark.svg";
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", invalidate);
    motion.addEventListener("change", configure);
    canvas.addEventListener("contextlost", loseContext);
    canvas.addEventListener("contextrestored", restoreContext);
    const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(invalidate);
    observer?.observe(stage);
    document.fonts?.ready.then(() => { if (!disposed) invalidate(); });
    document.fonts?.addEventListener("loadingdone", invalidate);
    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      observer?.disconnect();
      logo.onload = null;
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", invalidate);
      motion.removeEventListener("change", configure);
      canvas.removeEventListener("contextlost", loseContext);
      canvas.removeEventListener("contextrestored", restoreContext);
      document.fonts?.removeEventListener("loadingdone", invalidate);
    };
  }, [copy]);
  return root;
}
