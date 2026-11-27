import { useEffect, useRef, useState } from "react";
import type { PreviewScope } from "@/features/preview";
import { useTimeStore } from "../data/time-context";
import type { ManualTimeDraft } from "../model/time-types";
// 기능 : 수동 폼의 제출 의도와 취소 수명을 실행 타이머에서 독립시킨다.
export function useManualTime(scope: PreviewScope, initial: ManualTimeDraft, onSaved: () => void) {
  const { store } = useTimeStore(); const [draft, setDraft] = useState(initial); const [pending, setPending] = useState(false); const [error, setError] = useState(""); const request = useRef<AbortController | null>(null); const [submission] = useState(() => crypto.randomUUID());
  // 기능 : 화면 이탈 뒤 늦은 저장과 후속 성공 이동을 차단한다.
  useEffect(function lifetime() { return () => request.current?.abort(); }, []);
  // 기능 : 성공한 저장소 결과가 있을 때만 성공 이동을 실행한다.
  async function save() { if (request.current) return; const controller = new AbortController(); request.current = controller; setPending(true); setError(""); try { await store.manual(scope, draft, submission, controller.signal); if (!controller.signal.aborted) onSaved(); } catch (reason) { if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Unable to save time."); } finally { if (request.current === controller) { request.current = null; if (!controller.signal.aborted) setPending(false); } } }
  // 기능 : 닫기 의도 시점에 즉시 저장 요청을 무효화한다.
  function cancel() { request.current?.abort(); request.current = null; }
  return { draft, setDraft, pending, error, save, cancel };
}
