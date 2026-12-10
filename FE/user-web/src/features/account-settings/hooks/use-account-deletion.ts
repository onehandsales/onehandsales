import { useEffect, useRef, useState } from "react";
import { usePreviewEnvironment } from "@/features/preview";
import { useMockAuth } from "@/features/mock-auth";
import type { DeletionIntent } from "@/features/mock-auth/model/account-deletion-types";
import type { useAccountEntry } from "./use-account-entry";
import { useAccountComposition } from "./use-account-composition";
type ConfirmationContext = { entry: ReturnType<typeof useAccountEntry>; authVersion: number; isCurrent: () => boolean; canConfirm: () => boolean };

// 기능 : 모달의 최신 확인값과 첫 의도를 실제 방문·본인 조회·취소 수명에 연결한다.
export function useAccountDeletion({ entry, authVersion, isCurrent, canConfirm }: ConfirmationContext) {
  const { state: preview } = usePreviewEnvironment(); const { store } = useMockAuth();
  const [value, setValue] = useState(""); const [error, setError] = useState(""); const [pending, setPending] = useState(false);
  const [errorRevision, setErrorRevision] = useState(0);
  const valueRef = useRef(""); const alive = useRef(true); const request = useRef<AbortController | null>(null); const intent = useRef<DeletionIntent | null>(null);
  const displayedIntent = intent.current;
  // 기능 : 닫힌 모달과 변경된 실제 방문·인증 시나리오의 이벤트를 거부한다.
  function current() { return alive.current && isCurrent() && entry.isCurrent() && store.getSnapshot().version === authVersion; }
  const composition = useAccountComposition(entry.key, current);
  // 기능 : 인증 시나리오 변경과 모달 이탈은 현재 요청만 즉시 취소한다.
  useEffect(function lifetime() {
    alive.current = true;
    // 기능 : 정상 프로필 publish와 구분되는 인증 문맥 변경을 동기 취소한다.
    function abortChanged() { if (store.getSnapshot().version !== authVersion) { request.current?.abort(); if (intent.current) store.deletion.cancel(intent.current.requestId); } }
    const release = store.subscribe(abortChanged);
    // 기능 : 종료된 모달의 입력 참조·요청·구독을 새 모달과 분리해 해제한다.
    return function cleanup() { alive.current = false; release(); request.current?.abort(); if (intent.current) store.deletion.cancel(intent.current.requestId); valueRef.current = ""; };
  }, [store, authVersion]);
  // 기능 : 닫기 의도를 받은 즉시 미확정 요청과 입력만 폐기한다.
  function cancel() { if (!current()) return false; alive.current = false; request.current?.abort(); request.current = null; if (intent.current) store.deletion.cancel(intent.current.requestId); intent.current = null; valueRef.current = ""; composition.clear(); setValue(""); setError(""); setPending(false); return true; }
  // 기능 : 연속 입력을 동기 반영하고 실제 수정에서만 이전 실패 의도를 폐기한다.
  function edit(next: string) { if (!current() || !canConfirm() || request.current || valueRef.current === next) return; if (intent.current) store.deletion.cancel(intent.current.requestId); intent.current = null; valueRef.current = next; setValue(next); setError(""); }
  // 기능 : 같은 오류의 반복 제출도 독립 발생으로 전달해 소유 초점을 복구한다.
  function reportError(message: string) { setError(message); setErrorRevision(revision => revision + 1); }
  // 기능 : 가상 확인 여부만 전달하고 첫 요청의 저장·취소·실패를 현재 모달에서 처리한다.
  async function submit() {
    if (!current() || !canConfirm() || request.current || composition.blocked() || !preview.session || !preview.workspaceId || (displayedIntent && displayedIntent !== intent.current)) return false;
    if (!valueRef.current) { reportError("Enter your current password."); return true; }
    const scope = { actorId: preview.session.id, workspaceId: preview.workspaceId, revision: preview.revision };
    const controller = new AbortController(); request.current = controller; setPending(true); setError("");
    const signal = AbortSignal.any([controller.signal, entry.lifetime.controller.signal]);
    try {
      if (!await store.verifyPassword(scope.actorId, valueRef.current, scope.revision, signal)) throw new Error("The password is incorrect. Please try again.");
      if (!current()) return false;
      intent.current ??= store.deletion.begin(scope);
      await store.deletion.confirm(scope, intent.current, true, signal);
      // 이유 : 확정 세션 종료/빈 로그인은 공통 접근 경계가 처리하며 과거 화면을 다시 갱신하지 않는다.
      valueRef.current = "";
    } catch (failure) { if (!signal.aborted && current() && request.current === controller && !(failure instanceof DOMException && failure.name === "AbortError")) reportError(failure instanceof Error ? failure.message : "Unable to confirm. Retry this request."); }
    finally { if (request.current === controller && current()) { request.current = null; setPending(false); } }
    return true;
  }
  return { value, edit, cancel, error, errorRevision, pending, composition, submit, current, requestId: intent.current?.requestId };
}
