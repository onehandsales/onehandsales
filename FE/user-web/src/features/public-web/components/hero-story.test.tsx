import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { LocaleProvider } from "@/lib/i18n/locale-provider";
import { HeroStory } from "./hero-story";

let container: HTMLDivElement;
let root: Root;
const removeMotion = vi.fn();
const disconnect = vi.fn();

// 기능 : 실제 소개 컴포넌트를 캔버스가 없는 환경에서 연결하고 전역 자원 정리를 관찰한다.
beforeEach(() => {
  vi.stubGlobal("CanvasRenderingContext2D", undefined);
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: removeMotion }));
  vi.stubGlobal("requestAnimationFrame", vi.fn(() => 17));
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect = disconnect; });
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

// 기능 : 다음 검증에 전역 대체 값이나 컴포넌트가 남지 않게 정리한다.
afterEach(async () => { await act(async () => root.unmount()); container.remove(); vi.unstubAllGlobals(); vi.clearAllMocks(); });

it("캔버스가 없어도 세 업무의 설명과 소개 이동을 제공한다", async () => {
  await act(async () => root.render(<LocaleProvider storage={{ getItem: () => "ko", setItem: () => {} }}><HeroStory/></LocaleProvider>));
  expect(container.querySelector(".hero-story")?.getAttribute("data-animated")).toBe("false");
  expect(container.querySelectorAll("h2")).toHaveLength(3);
  expect(container.textContent).toContain("고객을 알면,");
  expect(container.textContent).toContain("청구서로 이어지도록.");
  const target = document.createElement("div");
  target.id = "onehand-home-intro"; target.tabIndex = -1; target.scrollIntoView = vi.fn();
  document.body.append(target);
  await act(async () => container.querySelector("button")!.click());
  expect(target.scrollIntoView).toHaveBeenCalled();
  expect(document.activeElement).toBe(target);
  target.remove();
});

it("경로 이탈 시 예약 프레임·크기 관찰·이벤트를 해제한다", async () => {
  const remove = vi.spyOn(window, "removeEventListener");
  await act(async () => root.render(<LocaleProvider storage={{ getItem: () => "en", setItem: () => {} }}><HeroStory/></LocaleProvider>));
  await act(async () => root.render(null));
  expect(cancelAnimationFrame).toHaveBeenCalledWith(17);
  expect(disconnect).toHaveBeenCalledTimes(1);
  expect(removeMotion).toHaveBeenCalledWith("change", expect.any(Function));
  expect(remove).toHaveBeenCalledWith("scroll", expect.any(Function));
  expect(remove).toHaveBeenCalledWith("resize", expect.any(Function));
  remove.mockRestore();
});
