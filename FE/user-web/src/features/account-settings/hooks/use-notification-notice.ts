import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigationType } from "react-router-dom";
import { usePreviewEnvironment } from "@/features/preview";
import { useNotificationFeedback } from "./notification-feedback-context";
// 기능 : 실제 알림 저장에서 전달된 일회성 안내만 표시하고 이력 복귀에서는 재실행하지 않는다.
export function useNotificationNotice() {
  const feedback = useNotificationFeedback(), { state } = usePreviewEnvironment(), location = useLocation(), navigation = useNavigationType(); const [notice, setNotice] = useState(false); const consumed = useRef(false);
  useEffect(function consume() { const token: unknown = location.state?.notificationNotice; if (consumed.current || navigation !== "PUSH" || typeof token !== "string" || !state.session || !state.workspaceId) return; consumed.current = true; if (feedback.consume(token)) setNotice(true); }, [feedback, state, location.state, navigation]);
  // 기능 : 새 입력·취소·안내 닫기는 저장값과 별개로 성공 안내만 없앤다.
  function dismiss() { setNotice(false); }
  return { notice, dismiss };
}
