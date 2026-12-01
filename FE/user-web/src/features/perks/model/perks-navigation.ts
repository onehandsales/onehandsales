import type { PreviewState } from "@/features/preview";
export type PerksOrigin = { actorId: string; workspaceId: string; pathname: string; search: string; hash: string; state: unknown };
let returnIntent: { actorId: string; workspaceId: string; revision: number; url: string } | null = null;
// 기능 : 같은 사용자/작업공간의 대시보드 별칭을 표준화하고 외부·자기 참조·다른 설정 복귀를 배제한다.
export function perksDashboardOrigin(value: unknown, preview: PreviewState): PerksOrigin | null {
  if (!value || typeof value !== "object") return null;
  const entry = value as PerksOrigin;
  if (!preview.session || entry.actorId !== preview.session.id || entry.workspaceId !== preview.workspaceId || typeof entry.pathname !== "string" || !/^\/app\/*$/i.test(entry.pathname) || typeof entry.search !== "string" || typeof entry.hash !== "string") return null;
  if ((entry.search && !entry.search.startsWith("?")) || (entry.hash && !entry.hash.startsWith("#"))) return null;
  return { ...entry, pathname: "/app" };
}
// 기능 : 명시적 대시보드 복귀에만 메뉴 재진입 초점을 한 번 예약하고 다른 출발 화면은 본문 기본 초점을 사용한다.
export function requestPerksReturn(preview: PreviewState, origin: PerksOrigin | null) {
  returnIntent = origin && preview.session && preview.workspaceId ? { actorId: preview.session.id, workspaceId: preview.workspaceId, revision: preview.revision, url: origin.pathname + origin.search + origin.hash } : null;
}
// 기능 : StrictMode 효과 재시작에서도 초점 의도를 실제 복귀 전까지 소비하지 않는다.
export function hasPerksReturn(preview: PreviewState, url: string) {
  const intent = returnIntent;
  return !!intent && intent.actorId === preview.session?.id && intent.workspaceId === preview.workspaceId && intent.revision === preview.revision && intent.url === url;
}
// 기능 : 현재 위치·사용자·차수가 같은 복귀 의도를 한 번만 소비해 이력 이동에서 재실행하지 않는다.
export function consumePerksReturn(preview: PreviewState, url: string) {
  const matches = hasPerksReturn(preview, url); returnIntent = null; return matches;
}
