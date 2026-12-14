import { useEffect, useRef, useState, type SetStateAction } from "react";
import type { useClientEntry } from "./use-client-entry";
import type { PreviewScope } from "@/features/preview";
import { clientDraftIssue } from "../model/client-types";
import type { ClientDraft, ClientStore, ClientCompany, ClientDraftIssue } from "../model/client-types";
export type ClientCreationFailure = { kind: "validation"; issue: ClientDraftIssue } | { kind: "save"; reason: unknown };
// 기능 : 한 번 열린 생성 폼의 입력·제출 ID·취소 신호를 저장 원본과 분리한다.
export function useClientCreation(store: ClientStore, scope: PreviewScope, onCreated: (client: ClientCompany) => void, entry: ReturnType<typeof useClientEntry>) {
  const [draft, updateDraft] = useState<ClientDraft>({ companyName: "", contactName: "", email: "", tagIds: [] }); const [failure, setFailure] = useState<ClientCreationFailure | null>(null); const [pending, setPending] = useState(false);
  const request = useRef<AbortController | null>(null); const closed = useRef(false); const [submissionId] = useState(() => crypto.randomUUID());
  // 기능 : StrictMode 재설정은 허용하고 폼 이탈 시 이전 생성과 제어 수명을 종료한다.
  useEffect(function cancelOnLeave() { closed.current = false; return function cancel() { closed.current = true; request.current?.abort(); request.current = null; }; }, []);
  // 기능 : 같은 방문 안에서도 명시적으로 닫거나 저장 완료한 폼의 이벤트는 거부한다.
  function isActive() { return !closed.current && entry.isCurrent(); }
  // 기능 : 같은 폼의 중복 실행을 막고 실패한 입력을 보존한 채 재시도한다.
  async function submit() { if (!isActive() || request.current) return; const invalid = clientDraftIssue(draft); if (invalid) { setFailure({ kind: "validation", issue: invalid }); return; } const current = new AbortController(); const signal = AbortSignal.any([current.signal, entry.lifetime.controller.signal]); request.current = current; setPending(true); setFailure(null);
    try { const created = await store.create(scope, draft, submissionId, signal); if (!signal.aborted && request.current === current && isActive()) { closed.current = true; onCreated(created); } }
    catch (reason) { if (!signal.aborted && isActive() && !(reason instanceof DOMException && reason.name === "AbortError")) setFailure({ kind: "save", reason }); }
    finally { if (request.current === current) { request.current = null; if (isActive()) setPending(false); } }
  }
  // 기능 : 현재 방문의 편집만 반영하고 제출 중 입력 snapshot은 유지한다.
  function setDraft(value: SetStateAction<ClientDraft>) { if (isActive() && !request.current) { updateDraft(value); setFailure(null); } }
  // 기능 : 요청 취소와 폼 종료를 동기 확정하여 닫기 직후의 재제출도 막는다.
  function cancel() { if (!isActive()) return; closed.current = true; request.current?.abort(); request.current = null; setPending(false); }
  return { draft, setDraft, failure, pending, submit, cancel, isActive };
}
