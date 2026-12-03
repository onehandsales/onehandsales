import { useEffect, useRef, useState, type SetStateAction } from "react";
import type { useClientEntry } from "./use-client-entry";
import type { PreviewScope } from "@/features/preview";
import { clientDraftIssue } from "../model/client-types";
import type { ClientDraft, ClientStore, ClientCompany } from "../model/client-types";
// 기능 : 한 번 열린 생성 폼의 입력·제출 ID·취소 신호를 저장 원본과 분리한다.
export function useClientCreation(store: ClientStore, scope: PreviewScope, onCreated: (client: ClientCompany) => void, entry: ReturnType<typeof useClientEntry>) {
  const [draft, updateDraft] = useState<ClientDraft>({ companyName: "", contactName: "", email: "", tagIds: [] }); const [error, setError] = useState(""); const [pending, setPending] = useState(false);
  const request = useRef<AbortController | null>(null); const [submissionId] = useState(() => crypto.randomUUID());
  // 기능 : 폼 이탈 시 진행 중 생성이 뒤늦게 저장되지 않게 취소한다.
  useEffect(function cancelOnLeave() { return function cancel() { request.current?.abort(); request.current = null; }; }, []);
  // 기능 : 같은 폼의 중복 실행을 막고 실패한 입력을 보존한 채 재시도한다.
  async function submit() { if (!entry.isCurrent() || request.current) return; const invalid = clientDraftIssue(draft); if (invalid) { setError(invalid.message); return; } const current = new AbortController(); const signal = AbortSignal.any([current.signal, entry.lifetime.controller.signal]); request.current = current; setPending(true); setError("");
    try { const created = await store.create(scope, draft, submissionId, signal); if (!signal.aborted && request.current === current && entry.isCurrent()) onCreated(created); }
    catch (reason) { if (!signal.aborted && entry.isCurrent() && !(reason instanceof DOMException && reason.name === "AbortError")) setError(reason instanceof Error ? reason.message : "Unable to add client."); }
    finally { if (request.current === current) { request.current = null; if (entry.isCurrent()) setPending(false); } }
  }
  // 기능 : 현재 방문의 편집만 반영하고 제출 중 입력 snapshot은 유지한다.
  function setDraft(value: SetStateAction<ClientDraft>) { if (entry.isCurrent() && !request.current) updateDraft(value); }
  // 기능 : 현재 생성 요청을 즉시 취소하여 닫기 직후의 늦은 저장을 막는다.
  function cancel() { if (!entry.isCurrent()) return; request.current?.abort(); request.current = null; setPending(false); }
  return { draft, setDraft, error, pending, submit, cancel };
}
