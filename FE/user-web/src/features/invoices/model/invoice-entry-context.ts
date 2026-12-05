import { createContext } from "react";

export type InvoiceEntrySource = { getKey(): string; subscribe(listener: () => void): () => void };
// 기능 : 청구서에 실제 라우터 방문의 읽기·구독 포트만 공급한다.
export const InvoiceEntryContext = createContext<InvoiceEntrySource | null>(null);
