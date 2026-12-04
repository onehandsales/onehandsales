import type { PreviewState } from "@/features/preview";

export type SearchOrigin = { documentId: string; revision: number; actorId: string; workspaceId: string; pathname: string; search: string; hash: string; state: unknown };

// 기능 : 같은 메모리 문서·범위의 내부 복귀 주소만 허용하고 객체 ID 표기는 보존한다.
export function searchOrigin(value: unknown, preview: PreviewState, documentId: string): SearchOrigin | null {
  if (!value || typeof value !== "object") return null;
  const origin = value as Partial<SearchOrigin>;
  if (!preview.session || origin.documentId !== documentId || origin.revision !== preview.revision || origin.actorId !== preview.session.id || origin.workspaceId !== preview.workspaceId || typeof origin.pathname !== "string" || typeof origin.search !== "string" || typeof origin.hash !== "string") return null;
  if (!/^\/app(?:\/|$)/i.test(origin.pathname) || /[\\?#\s]/.test(origin.pathname) || (origin.search !== "" && !origin.search.startsWith("?")) || (origin.hash !== "" && !origin.hash.startsWith("#"))) return null;
  try {
    decodeURIComponent(origin.pathname);
    const parsed = new URL(origin.pathname, "https://preview.invalid");
    if (parsed.origin !== "https://preview.invalid" || parsed.pathname !== origin.pathname) return null;
  } catch { return null; }
  return { ...origin, pathname: /^\/app\/*$/i.test(origin.pathname) ? "/app" : origin.pathname } as SearchOrigin;
}
