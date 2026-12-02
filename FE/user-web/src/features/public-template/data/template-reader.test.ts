import { afterEach, expect, it, vi } from "vitest";
import { createTemplateReader } from "./template-reader";

// 기능 : 조회 수명 검증에 사용한 가상 타이머를 원복한다.
afterEach(() => vi.useRealTimers());

// 기능 : 취소된 조회가 일회 오류를 소비하지 않고 같은 조건의 재시도로 정상 결과를 반환하는지 확인한다.
it("does not consume a failure on cancellation and retries the same template query", async () => {
  vi.useFakeTimers();
  const read = createTemplateReader();
  const input = { type: "Quotes", industry: "", query: "ecommerce", page: 1, scenario: "read-error", revision: 2 } as const;
  const cancelled = new AbortController();
  const first = read(input, cancelled.signal);
  const firstCheck = expect(first).rejects.toMatchObject({ name: "AbortError" });
  cancelled.abort(); await firstCheck;
  expect(vi.getTimerCount()).toBe(0);
  const failed = read(input, new AbortController().signal);
  const failureCheck = expect(failed).rejects.toThrow("could not be loaded");
  await vi.advanceTimersByTimeAsync(100); await failureCheck;
  const retry = read(input, new AbortController().signal);
  await vi.advanceTimersByTimeAsync(100);
  expect((await retry).items[0]?.id).toBe("quote-template--ecommerce-website");
  expect(vi.getTimerCount()).toBe(0);
});
