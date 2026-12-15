import { describe, expect, it } from "vitest";
import { heroStoryFrame, storyProgress } from "./hero-story";

describe("공개 홈 스크롤 장면", () => {
  it("고정 헤더와 장면 높이를 제외한 이동 구간을 앞뒤 동일하게 해석한다", () => {
    expect(storyProgress(64, 4000, 800, 64)).toBe(0);
    expect(storyProgress(-1536, 4000, 800, 64)).toBe(.5);
    expect(storyProgress(-3136, 4000, 800, 64)).toBe(1);
    expect(storyProgress(200, 4000, 800, 64)).toBe(0);
    expect(storyProgress(-9000, 4000, 800, 64)).toBe(1);
    expect(storyProgress(-100, 800, 800, 64)).toBe(0);
  });
  it("되돌아온 위치가 이전 재생 순서나 시간에 영향을 받지 않는다", () => {
    const forward = [.1, .3, .45, .6, .8, 1].map(heroStoryFrame);
    const backward = [1, .8, .6, .45, .3, .1].map(heroStoryFrame).reverse();
    expect(backward).toEqual(forward);
    expect(heroStoryFrame(-1)).toEqual(heroStoryFrame(0));
    expect(heroStoryFrame(Infinity)).toEqual(heroStoryFrame(0));
    expect(heroStoryFrame(2)).toEqual(heroStoryFrame(1));
  });
  it("전환 중 빈 장면 없이 세 화면의 가시 비율 합이 항상 1이다", () => {
    for (let step = 0; step <= 1000; step++) {
      const frame = heroStoryFrame(step / 1000);
      expect(frame.weights.reduce((sum, weight) => sum + weight, 0)).toBeCloseTo(1);
      for (const value of [...frame.weights, ...frame.captions, frame.expansion, frame.taskTravel, frame.invoiceReveal]) {
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThanOrEqual(1);
      }
      if (step) {
        const previous = heroStoryFrame((step - 1) / 1000);
        frame.weights.forEach((weight, index) => expect(Math.abs(weight - (previous.weights[index] ?? 0))).toBeLessThan(.01));
      }
    }
  });
  it("고객·프로젝트·청구서 순서와 시작·종료 문구 상태를 유지한다", () => {
    expect(heroStoryFrame(0).introduction).toBe(1);
    expect(heroStoryFrame(.3).scene).toBe(0);
    expect(heroStoryFrame(.6).scene).toBe(1);
    expect(heroStoryFrame(1).scene).toBe(2);
    expect(heroStoryFrame(1).captions).toEqual([0, 0, 1]);
  });
});
