import { useEffect, useRef, useState } from "react";
import { usePreviewEnvironment } from "@/features/preview";
import { useMockAuth } from "@/features/mock-auth";
import type { DeletionIntent } from "@/features/mock-auth/model/account-deletion-types";

// 기능 : 가상 확인 입력은 모달에만 보관하고 고정 요청의 취소·재시도 수명을 관리한다.
export function useAccountDeletion() {
  const { state: preview } = usePreviewEnvironment(); const { store } = useMockAuth();
  const [value, setValue] = useState(""); const [error, setError] = useState(""); const [pending, setPending] = useState(false);
  const [errorRevision, setErrorRevision] = useState(0);
  const composing = useRef(false); const request = useRef<AbortController | null>(null); const intent = useRef<DeletionIntent | null>(null);
  // 기능 : 모달 이탈에서 입력을 가진 컴포넌트와 미확정 요청을 함께 폐기한다.
  useEffect(function lifetime() { return function cleanup() { request.current?.abort(); if (intent.current) store.deletion.cancel(intent.current.requestId); composing.current = false; }; }, [store]);
  // 기능 : 닫기 의도를 받은 즉시 취소해 React 정리 전 완료되는 요청도 차단한다.
  function cancel() { request.current?.abort(); request.current = null; if (intent.current) store.deletion.cancel(intent.current.requestId); intent.current = null; composing.current = false; setValue(""); setError(""); setPending(false); }
  // 기능 : 수정은 같은 대상의 새 확인으로 구분하고 이전 실패 의도를 버린다.
  function edit(next: string) { if (request.current) return; if (intent.current) store.deletion.cancel(intent.current.requestId); intent.current = null; setValue(next); setError(""); }
  // 기능 : 같은 오류 문구의 반복 제출도 별도 오류 발생으로 전달해 초점을 복구한다.
  function reportError(message: string) { setError(message); setErrorRevision(revision => revision + 1); }
  // 기능 : 가상 문자열만 검사하고 비밀번호 원문을 adapter·캐시·요청 이력으로 전달하지 않는다.
  async function submit() {
    if (request.current || composing.current || !preview.session || !preview.workspaceId) return;
    if (value !== "DELETE-PREVIEW") { reportError("Enter DELETE-PREVIEW only. Do not enter a real password."); return; }
    const scope = { actorId: preview.session.id, workspaceId: preview.workspaceId, revision: preview.revision };
    const controller = new AbortController(); request.current = controller; setPending(true); setError("");
    try {
      intent.current ??= store.deletion.begin(scope);
      await store.deletion.confirm(scope, intent.current, true, controller.signal);
      // 이유 : 이동은 공통 세션 경계가 처리하며 여기서 과거 returnTo나 성공 토스트를 만들지 않는다.
      setValue("");
    } catch (failure) { if (!controller.signal.aborted && !(failure instanceof DOMException && failure.name === "AbortError")) reportError(failure instanceof Error ? failure.message : "Unable to confirm locally. Retry this request."); }
    finally { if (request.current === controller) { request.current = null; setPending(false); } }
  }
  return { value, edit, cancel, error, errorRevision, pending, composing, submit, requestId: intent.current?.requestId };
}
