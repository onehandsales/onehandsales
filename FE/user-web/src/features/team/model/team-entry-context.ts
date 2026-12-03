import { createContext } from "react";

export type TeamEntrySource = { getKey: () => string; subscribe: (listener: () => void) => () => void };

// 기능 : 앱에서 팀 화면에 실제 라우터 방문을 읽는 포트만 제공한다.
export const TeamEntryContext = createContext<TeamEntrySource | null>(null);
