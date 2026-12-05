import { createContext } from "react";

export type DashboardEntrySource = { getKey(): string; subscribe(listener: () => void): () => void };
// 기능 : 대시보드에 실제 라우터 방문의 읽기·구독 포트만 공급한다.
export const DashboardEntryContext = createContext<DashboardEntrySource | null>(null);
