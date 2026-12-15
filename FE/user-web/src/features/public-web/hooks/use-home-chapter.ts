import { useEffect, useRef } from "react";
import type { PublicStoryCopy } from "@/lib/i18n/public-story-messages";
import { clampStory, storyProgress } from "../model/hero-story";
import { paintHomeChapter, type HomeChapterVisual } from "../model/paint-home-chapter";

// 기능 : 각 홈 구간의 실제 내용 크기에 맞춰 고정을 적용하고 스크롤 그림과 자원 수명을 관리한다.
export function useHomeChapter(visual: HomeChapterVisual, copy: PublicStoryCopy) {
  const root = useRef<HTMLElement>(null);
  useEffect(function observeChapter() {
    const section = root.current;
    const stage = section?.querySelector<HTMLElement>(".home-chapter-stage");
    const surface = section?.querySelector<HTMLElement>(".home-chapter-surface");
    const content = section?.querySelector<HTMLElement>(".home-chapter-content");
    const picture = section?.querySelector<HTMLElement>(".home-chapter-visual");
    const controls = section?.querySelector<HTMLElement>(".home-chapter-bottom");
    const canvas = section?.querySelector("canvas");
    if (!section || !stage || !surface || !content || !picture || !controls || !canvas) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce), (max-height: 599px)");
    let context: CanvasRenderingContext2D | null = null;
    try { context = typeof CanvasRenderingContext2D === "undefined" ? null : canvas.getContext("2d"); } catch { /* 기능 : 캔버스 차단 환경은 기존 HTML 제품 그림으로 대체한다. */ }
    let disposed = false;
    let frameId = 0;
    let previous = "";
    const logo = new Image();

    // 기능 : 글이나 입력 영역이 화면보다 길면 고정을 해제해 모든 내용을 자연스럽게 읽고 조작하게 한다.
    function configure() {
      const style = getComputedStyle(surface!);
      const padding = Number.parseFloat(style.paddingTop) + Number.parseFloat(style.paddingBottom);
      const gap = Number.parseFloat(style.rowGap) || 0;
      const visualHeight = Number.parseFloat(getComputedStyle(picture!).minHeight) || 0;
      const stacked = innerWidth < 900;
      const required = (stacked ? content!.offsetHeight + visualHeight : Math.max(content!.offsetHeight, visualHeight)) + padding + controls!.offsetHeight + gap * (stacked ? 2 : 1);
      section!.dataset.canvas = String(Boolean(context));
      section!.dataset.pinned = String(Boolean(context) && !motion.matches && required <= innerHeight - 65);
      previous = ""; schedule();
    }
    // 기능 : 현재 보이는 구간만 그리며 역스크롤과 선택 변경에도 같은 위치의 그림을 복원한다.
    function draw() {
      frameId = 0;
      if (disposed || !context || !section || !stage || !surface || !canvas || !picture) return;
      const sectionRect = section.getBoundingClientRect();
      if (sectionRect.top > innerHeight + 100 || sectionRect.bottom < -100) {
        if (canvas.width !== 1) { canvas.width = 1; canvas.height = 1; previous = ""; }
        return;
      }
      const progress = motion.matches ? .5 : section.dataset.pinned === "true"
        ? storyProgress(sectionRect.top, section.offsetHeight, stage.offsetHeight, Number.parseFloat(getComputedStyle(stage).top) || 0)
        : clampStory((innerHeight - sectionRect.top) / (innerHeight + sectionRect.height));
      section.dataset.progress = progress.toFixed(5);
      const rect = surface.getBoundingClientRect();
      const art = picture.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const ratio = Math.min(devicePixelRatio || 1, 2, 2560 / rect.width, 1600 / rect.height);
      const font = getComputedStyle(section).fontFamily;
      const area = { x: art.left - rect.left, y: art.top - rect.top, width: art.width, height: art.height };
      const signature = `${progress}:${rect.width}:${rect.height}:${ratio}:${font}:${JSON.stringify(area)}:${logo.complete}`;
      if (signature === previous) return;
      previous = signature;
      const width = Math.round(rect.width * ratio), height = Math.round(rect.height * ratio);
      if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, rect.width, rect.height);
      paintHomeChapter(context, { width: rect.width, height: rect.height, progress, visual, copy, font, area, logo: logo.complete && logo.naturalWidth ? logo : undefined });
    }
    // 기능 : 여러 스크롤 이벤트를 한 번의 화면 그리기로 모은다.
    function schedule() { if (!disposed && !frameId) frameId = requestAnimationFrame(draw); }
    // 기능 : 캔버스 손실 시 HTML 제품 그림과 일반 문서 흐름을 노출한다.
    function loseContext() { context = null; configure(); }
    // 기능 : 캔버스 복구 시 현재 선택과 스크롤 위치를 다시 그린다.
    function restoreContext() { context = canvas!.getContext("2d"); configure(); }
    configure(); logo.onload = configure; logo.src = "/brand/logo-mark.svg";
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", configure);
    motion.addEventListener("change", configure);
    canvas.addEventListener("contextlost", loseContext);
    canvas.addEventListener("contextrestored", restoreContext);
    const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(configure);
    observer?.observe(content); observer?.observe(controls); observer?.observe(stage);
    document.fonts?.ready.then(() => { if (!disposed) configure(); });
    document.fonts?.addEventListener("loadingdone", configure);
    return () => {
      disposed = true; cancelAnimationFrame(frameId); observer?.disconnect(); logo.onload = null;
      window.removeEventListener("scroll", schedule); window.removeEventListener("resize", configure);
      motion.removeEventListener("change", configure);
      canvas.removeEventListener("contextlost", loseContext); canvas.removeEventListener("contextrestored", restoreContext);
      document.fonts?.removeEventListener("loadingdone", configure);
    };
  }, [visual, copy]);
  return root;
}
