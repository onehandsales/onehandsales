import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { LocaleProvider } from "@/lib/i18n/locale-provider";
import { HomeChapter } from "./home-chapter";

let container: HTMLDivElement;
let root: Root;
const disconnect = vi.fn();
const removeMotion = vi.fn();

// 기능 : 캔버스가 없는 문서에서 실제 입력과 다음 구간 이동을 검증한다.
beforeEach(() => {
  vi.stubGlobal("CanvasRenderingContext2D", undefined);
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: removeMotion }));
  vi.stubGlobal("requestAnimationFrame", vi.fn(() => 19));
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect = disconnect; });
  container = document.createElement("div"); document.body.append(container); root = createRoot(container);
});

// 기능 : 렌더된 문서와 브라우저 대체 값을 다음 검증과 분리한다.
afterEach(async () => { await act(async () => root.unmount()); container.remove(); vi.unstubAllGlobals(); vi.clearAllMocks(); });

it("대체 화면에서도 이메일 입력을 유지하며 다음 소개와 초점으로 이동한다", async () => {
  await act(async () => root.render(<LocaleProvider storage={{ getItem: () => "ko", setItem: () => {} }}>
    <HomeChapter id="test-first" visual="welcome" number="01" next="test-next"><h2>업무 소개</h2><input aria-label="이메일" defaultValue="review@example.test"/></HomeChapter>
    <section id="test-next" tabIndex={-1}>다음 소개</section>
  </LocaleProvider>));
  const section = container.querySelector(".home-chapter")!;
  expect(section.getAttribute("data-canvas")).toBe("false");
  expect(section.getAttribute("data-pinned")).toBe("false");
  const next = container.querySelector<HTMLElement>("#test-next")!;
  next.scrollIntoView = vi.fn();
  const url = location.href;
  await act(async () => container.querySelector<HTMLButtonElement>(".home-chapter-bottom button")!.click());
  expect(next.scrollIntoView).toHaveBeenCalled(); expect(document.activeElement).toBe(next);
  expect(container.querySelector("input")?.value).toBe("review@example.test"); expect(location.href).toBe(url);
});

it("경로를 나갈 때 여러 구간의 관찰과 프레임을 남기지 않는다", async () => {
  await act(async () => root.render(<LocaleProvider storage={{ getItem: () => "ko", setItem: () => {} }}><HomeChapter id="test-last" visual="start" number="08"><h2>시작하기</h2></HomeChapter></LocaleProvider>));
  expect(container.querySelector(".home-chapter-bottom button")).toBeNull();
  await act(async () => root.render(null));
  expect(cancelAnimationFrame).toHaveBeenCalledWith(19);
  expect(disconnect).toHaveBeenCalledTimes(1);
  expect(removeMotion).toHaveBeenCalledWith("change", expect.any(Function));
});
