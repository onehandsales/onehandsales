import { createContext } from "react";

export type ServiceEntrySource = { getKey(): string; subscribe(listener: () => void): () => void };
// 기능 : 서비스에 실제 라우터 방문의 읽기·구독 포트만 공급한다.
export const ServiceEntryContext = createContext<ServiceEntrySource | null>(null);
