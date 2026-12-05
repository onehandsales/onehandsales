import { createContext } from "react";

export type ContractEntrySource = { getKey(): string; subscribe(listener: () => void): () => void };
// 기능 : 계약에 실제 라우터 방문의 읽기·구독 포트만 공급한다.
export const ContractEntryContext = createContext<ContractEntrySource | null>(null);
