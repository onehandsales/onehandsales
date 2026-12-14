import type { PreviewScope } from "@/features/preview";
export type SearchKind = "Client" | "Project" | "Task" | "Invoice" | "Contract" | "Proposal";
export type SearchDisplay = { invoice?: { clientName: string; amount: number; currency: string; issued: string }; status?: string; customStatus?: boolean; date?: { kind: "started" | "due"; value: string } };
export type SearchItem = { kind: SearchKind; id: string; title: string; relation: string; detail: string; path: string; terms: string; display?: SearchDisplay };
export type SearchSource = { getContextKey?(): string | number; subscribe(listener: () => void): () => void; read(scope: PreviewScope, signal: AbortSignal): Promise<SearchItem[]> };
// 기능 : 이름이나 번호가 같아도 객체 종류와 내부 ID로 독립 식별한다.
export function searchIdentity(item: Pick<SearchItem, "kind" | "id">) { return `${item.kind}:${item.id}`; }
// 기능 : 목 검색의 유니코드·대소문자·공백 비교 기준을 한 곳에서 적용한다.
export function normalizeSearch(value: string) { return value.normalize("NFKC").trim().toLocaleLowerCase("en-US"); }
