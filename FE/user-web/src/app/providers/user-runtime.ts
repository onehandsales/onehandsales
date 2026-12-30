import { QueryClient } from "@tanstack/react-query";

// 기능 : 앱이 지정한 한 가지 adapter만 생성한다. 구성 누락·실패는 다른 모드로 복구하지 않는다.
export function selectUserRuntime<T>(mode: unknown, adapters: { mock?: () => T; live?: () => T }): T {
  if (mode === "mock" && adapters.mock) return adapters.mock();
  if (mode === "live" && adapters.live) return adapters.live();
  throw new Error("configuration");
}

// 기능 : 미리보기의 기존 동작을 유지하고 live에서는 오프라인 최초 실행과 자동 재전송을 분리한다.
export function createUserQueryClient(mode: "mock" | "live") {
  return selectUserRuntime(mode, {
    mock: () => new QueryClient({ defaultOptions: {
      queries: { retry: false, refetchOnWindowFocus: false, staleTime: 0 }, mutations: { retry: false },
    } }),
    live: () => new QueryClient({ defaultOptions: {
      queries: { retry: false, retryOnMount: false, staleTime: Infinity, networkMode: "always",
        refetchOnWindowFocus: false, refetchOnReconnect: false, refetchOnMount: false },
      mutations: { retry: false, networkMode: "always", gcTime: 0 },
    } }),
  });
}
