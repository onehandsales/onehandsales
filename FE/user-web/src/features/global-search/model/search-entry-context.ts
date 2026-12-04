import { createContext } from "react";

export type SearchEntrySource = { getKey(): string; subscribe(listener: () => void): () => void };
// 기능 : 검색에 실제 라우터 방문의 읽기·구독 포트만 공급한다.
export const SearchEntryContext = createContext<SearchEntrySource | null>(null);
