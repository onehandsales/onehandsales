import { previewReturnPath, type PreviewState } from "@/features/preview";
export type ReferralEntry = { actorId: string; workspaceId: string; pathname: string; search: string; hash: string; state: unknown; trigger?: "account" };
export type FocusIntent = { actorId: string; workspaceId: string; revision: number; url: string; target: "entry" | "affiliate" | "account" };
let pendingFocus: FocusIntent | null = null;
// 기능 : 같은 사용자의 내부 출발 문맥만 복귀에 사용하고 경로 표기만 다른 자기 참조도 거부한다.
export function referralEntry(value: unknown, preview: PreviewState): ReferralEntry | null {
  if (!value || typeof value !== "object") return null;
  const entry = value as ReferralEntry;
  if (entry.actorId !== preview.session?.id || entry.workspaceId !== preview.workspaceId || typeof entry.pathname !== "string" || typeof entry.search !== "string" || typeof entry.hash !== "string") return null;
  if ((entry.search && !entry.search.startsWith("?")) || (entry.hash && !entry.hash.startsWith("#")) || /[?#\\]/.test(entry.pathname) || /^\/app\/(?:pending\/)?referral\/*$/i.test(entry.pathname)) return null;
  const url = entry.pathname + entry.search + entry.hash;
  return previewReturnPath(url) === url ? entry : null;
}
// 기능 : 명시적 닫기/연결 복귀의 초점 의도만 메모리에 한 번 보관해 과거 이력에서 재실행하지 않는다.
export function requestReferralFocus(preview: PreviewState, url: string, target: FocusIntent["target"]) { pendingFocus = preview.session && preview.workspaceId ? { actorId: preview.session.id, workspaceId: preview.workspaceId, revision: preview.revision, url, target } : null; }
// 기능 : 현재 명시적 복귀 의도를 조회하되 조회만으로 소비하지 않는다.
export function peekReferralFocus() { return pendingFocus; }
// 기능 : 같은 복귀 의도만 한 번 소비해 오래된 이력·비동기 처리가 새 의도를 지우지 않게 한다.
export function consumeReferralFocus(intent: FocusIntent) { if (pendingFocus !== intent) return false; pendingFocus = null; return true; }
