import { createContext } from "react";
export type SchedulingEntrySource = { getKey(): string; subscribe(listener: () => void): () => void };
// 기능 : 예약 내부·공개 화면에 실제 라우터 방문의 읽기와 구독만 전달한다.
export const SchedulingEntryContext = createContext<SchedulingEntrySource | null>(null);
