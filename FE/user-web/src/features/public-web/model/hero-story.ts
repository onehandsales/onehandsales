export type HeroScene = 0 | 1 | 2;

// 기능 : 화면 밖과 유효하지 않은 스크롤 값도 정해진 구간으로 제한한다.
export function clampStory(value: number, min = 0, max = 1): number {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min;
}

// 기능 : 동일한 스크롤 위치가 항상 동일한 장면을 만들도록 경계가 부드러운 보간 값을 계산한다.
export function storyRange(value: number, start: number, end: number): number {
  const progress = clampStory((value - start) / (end - start));
  return progress * progress * (3 - 2 * progress);
}

// 기능 : 현재 요소 위치와 고정 화면 높이로 연출 구간의 진행률을 계산한다.
export function storyProgress(top: number, sectionHeight: number, stageHeight: number, stickyTop: number): number {
  return sectionHeight > stageHeight ? clampStory((stickyTop - top) / (sectionHeight - stageHeight)) : 0;
}

// 기능 : 스크롤의 앞뒤 이동 순서와 무관하게 같은 확장·장면·문구 상태를 반환한다.
export function heroStoryFrame(value: number) {
  const progress = clampStory(value);
  const toProjects = storyRange(progress, .35, .51);
  const toInvoices = storyRange(progress, .68, .84);
  const weights: [number, number, number] = [1 - toProjects, toProjects - toInvoices, toInvoices];
  const introduction = 1 - storyRange(progress, .13, .23);
  const scene: HeroScene = toInvoices >= .5 ? 2 : toProjects >= .5 ? 1 : 0;
  return {
    progress, weights, introduction, scene,
    expansion: storyRange(progress, 0, .17),
    captions: weights.map(weight => weight * (1 - introduction)),
    taskTravel: storyRange(progress, .47, .66),
    invoiceReveal: storyRange(progress, .78, .98),
  };
}
