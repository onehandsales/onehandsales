import { useState } from "react";
import type { ReactNode } from "react";
import { HelpContext } from "../data/help-context";
import type { HelpReaction } from "../data/help-context";
import { usePreviewEnvironment } from "@/features/preview";
import { useLocation } from "react-router-dom";
// 기능 : 기사별 평가 메모리를 소유하고 실행 범위와 확정 이력을 지난 저장은 거부한다.
export function HelpProvider({ children, getEntryKey }: { children: ReactNode; getEntryKey: () => string }) {
  const { state, runtime } = usePreviewEnvironment();
  const { key } = useLocation();
  const [reactions, setReactions] = useState<Record<string, HelpReaction>>({});
  // 기능 : 화면 effect의 정리 시점과 무관하게 현재 라우터 이력과 제출 이력을 비교한다.
  function isEntryCurrent(entryKey: string) { return getEntryKey() === entryKey; }
  // 기능 : 현재 범위·이력에서 성공한 선택만 해당 기사의 방문 메모리에 반영한다.
  function save(id: string, value: HelpReaction) { if (runtime.getSnapshot().revision !== state.revision || !isEntryCurrent(key)) return; setReactions(current => ({ ...current, [id]: value })); }
  return <HelpContext.Provider value={{ reactions, save, isEntryCurrent }}>{children}</HelpContext.Provider>;
}
