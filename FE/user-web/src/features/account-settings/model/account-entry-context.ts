import { createContext } from "react";
export type AccountEntrySource = { getKey(): string; subscribe(listener: () => void): () => void };
// 기능 : 관리자 개인 설정에 실제 라우터 방문의 읽기와 구독만 공급한다.
export const AccountEntryContext = createContext<AccountEntrySource | null>(null);
