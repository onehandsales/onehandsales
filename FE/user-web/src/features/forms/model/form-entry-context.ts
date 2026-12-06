import { createContext } from "react";
export type FormEntrySource = { getKey(): string; subscribe(listener: () => void): () => void };
// 기능 : 내부·공개 폼에 실제 라우터 방문의 읽기와 구독만 전달한다.
export const FormEntryContext = createContext<FormEntrySource | null>(null);
