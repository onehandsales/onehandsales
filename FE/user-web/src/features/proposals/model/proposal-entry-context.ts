import { createContext } from "react";

export type ProposalEntrySource = { getKey(): string; subscribe(listener: () => void): () => void };
// 기능 : 제안서에 실제 라우터 방문의 읽기·구독 포트만 공급한다.
export const ProposalEntryContext = createContext<ProposalEntrySource | null>(null);
