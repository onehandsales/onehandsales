import { useMemo, type ReactNode } from "react";
import { usePreviewEnvironment } from "@/features/preview";
import { NotificationFeedbackContext } from "../hooks/notification-feedback-context";
// 기능 : 업무 저장소와 분리된 일회성 화면 안내를 실행 문맥의 UI 수명으로 관리한다.
export function NotificationFeedbackProvider({ children }: { children: ReactNode }) {
  const { state, runtime } = usePreviewEnvironment(); const pending = useMemo(() => ({ revision: state.revision, tokens: new Set<string>() }), [state.revision]);
  const value = useMemo(() => ({
    // 기능 : 저장·재조회가 끝난 UI 의도에 한 번만 사용할 안내 표식을 부여한다.
    prepare() { if (runtime.getSnapshot().revision !== pending.revision) return null; const token = crypto.randomUUID(); pending.tokens.add(token); return token; },
    // 기능 : 뒤로가기·재진입·중복 렌더에서 과거 성공 안내를 다시 실행하지 않는다.
    consume(token: string) { return runtime.getSnapshot().revision === pending.revision && pending.tokens.delete(token); },
  }), [pending, runtime]);
  return <NotificationFeedbackContext.Provider value={value}>{children}</NotificationFeedbackContext.Provider>;
}
