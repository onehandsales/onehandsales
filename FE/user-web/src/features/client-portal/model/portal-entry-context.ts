import { createContext } from "react";
export type PortalEntrySource = { getKey(): string; subscribe(listener: () => void): () => void };
// 기능 : 관리자 포털에 실제 라우터 방문의 읽기와 구독만 공급한다.
export const PortalEntryContext = createContext<PortalEntrySource | null>(null);
