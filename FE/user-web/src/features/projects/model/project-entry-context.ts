import { createContext } from "react";

export type ProjectEntrySource = { getKey: () => string; subscribe: (listener: () => void) => () => void };

// 기능 : 앱 조립 지점에서 프로젝트 화면에 실제 라우터 방문의 읽기 포트를 제공한다.
export const ProjectEntryContext = createContext<ProjectEntrySource | null>(null);
