import { createContext } from "react";

export type CompanyEntrySource = { getKey: () => string; subscribe: (listener: () => void) => () => void };

// 기능 : 앱 조립부가 회사 편집 화면에 실제 라우터 방문을 읽는 포트만 제공한다.
export const CompanyEntryContext = createContext<CompanyEntrySource | null>(null);
