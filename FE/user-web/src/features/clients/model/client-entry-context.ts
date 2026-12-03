import { createContext } from "react";

export type ClientEntrySource = { getKey: () => string; subscribe: (listener: () => void) => () => void };

// 기능 : 앱 조립 지점에서 고객 화면에 실제 라우터 방문의 읽기 포트를 제공한다.
export const ClientEntryContext = createContext<ClientEntrySource | null>(null);
