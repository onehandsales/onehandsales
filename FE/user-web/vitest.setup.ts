// 기능 : React 19 hook 테스트에서 act 환경 플래그를 명시합니다.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true;
import { createElement, Fragment } from "react";
import { vi } from "vitest";

// 기능 : 개발 제어는 통합 테스트에서만 주입하며 제품 라우트에는 연결하지 않는다.
vi.mock("@/app/layouts/route-frame", async importOriginal => {
  const original = await importOriginal<typeof import("@/app/layouts/route-frame")>();
  const { TestWorkbench } = await import("@/test/test-workbench");
  return { ...original, RouteFrame: (props: Parameters<typeof original.RouteFrame>[0]) => createElement(Fragment, null, createElement(original.RouteFrame, props), createElement(TestWorkbench, { source: props.companyHistoryRouter })) };
});
