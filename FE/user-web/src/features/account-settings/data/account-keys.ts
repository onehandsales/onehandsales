import type { PreviewState } from "@/features/preview";
// 기능 : 개인 조회 캐시를 인증 실행 문맥·사용자·작업공간·시나리오로 격리한다.
export function accountKey(kind: "profile" | "notifications" | "client-mode", preview: PreviewState, scenario: string) { return ["mock-account", kind, preview.session?.id, preview.workspaceId, preview.revision, scenario] as const; }
