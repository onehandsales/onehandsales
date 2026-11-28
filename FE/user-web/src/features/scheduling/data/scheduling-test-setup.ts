import { createPreviewRuntime } from "@/mocks/create-preview-runtime";
import { createSchedulingStore } from "./create-scheduling-store";
// 기능 : 예약 경계 테스트에 독립 실행 문맥과 주입 가능한 시계를 제공한다.
export function schedulingSetup(now: () => number = () => Date.UTC(2024, 1, 1, 0)) { const runtime = createPreviewRuntime(); const store = createSchedulingStore(runtime, now); store.connect(); runtime.setSession("preview-a"); const state = runtime.getSnapshot(); return { runtime, store, scope: { actorId: state.session!.id, workspaceId: state.workspaceId!, revision: state.revision } }; }
// 기능 : 독립 요청의 취소 신호를 생성한다.
export function schedulingSignal() { return new AbortController().signal; }
