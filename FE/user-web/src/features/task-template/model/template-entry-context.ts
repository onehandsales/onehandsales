import { createContext } from "react";

export type TemplateEntrySource = { getKey: () => string; subscribe: (listener: () => void) => () => void };
// 기능 : 앱 조립 지점의 실제 라우터 방문을 작업 기능에 읽기 전용으로 전달한다.
export const TemplateEntryContext = createContext<TemplateEntrySource | null>(null);
// 기능 : 닫힌 패널의 하위 입력과 요청을 React 정리 이전에도 함께 차단한다.
export const TemplatePanelLifetime = createContext<{ isCurrent: () => boolean; signal: AbortSignal } | null>(null);
