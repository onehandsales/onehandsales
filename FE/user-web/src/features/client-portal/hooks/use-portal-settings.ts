import { useEffect, useRef, useState } from "react";
import { usePreviewEnvironment } from "@/features/preview";
import { usePortalStore } from "../data/portal-context";
import type { PortalData, PortalIntent, PortalPatch } from "../model/portal-types";

// 기능 : 저장 초안·고정 재시도·저장 후 재조회를 관리하고 이탈한 요청은 폐기한다.
export function usePortalSettings() {
  const { state: preview } = usePreviewEnvironment(); const { store, state } = usePortalStore();
  const [data, setData] = useState<PortalData | null>(null); const [loading, setLoading] = useState(true); const [pending, setPending] = useState(false);
  const [error, setError] = useState(""); const [notice, setNotice] = useState(false); const [retryRead, setRetryRead] = useState(0);
  const request = useRef<AbortController | null>(null); const intent = useRef<PortalIntent | null>(null); const composing = useRef(false);
  const canEdit = preview.session?.role === "owner" && state.scenario !== "denied" && preview.scenario !== "denied";
  // 기능 : 현재 인증된 작업공간만 포털 조회·저장 범위로 사용한다.
  function scope() { if (!preview.session || !preview.workspaceId) throw new Error("Choose a local workspace."); return { actorId: preview.session.id, workspaceId: preview.workspaceId, revision: preview.revision }; }
  // 기능 : 저장 의도를 취소하고 이전 성공·오류 안내를 지우되 저장값은 유지한다.
  function cancel() { request.current?.abort(); request.current = null; intent.current = null; setPending(false); setError(""); setNotice(false); }
  // 기능 : 명시적인 재조회는 오래된 실패 의도를 버리고 저장 상태를 다시 확인한다.
  function reload() { cancel(); setRetryRead(value => value + 1); }
  // 기능 : 조회 시나리오·브랜드·접근 문맥 변경 시 이전 결과와 요청을 폐기한다.
  useEffect(function load() {
    const controller = new AbortController(); request.current?.abort(); request.current = controller; intent.current = null;
    setData(null); setLoading(true); setPending(false); setError(""); setNotice(false);
    if (!preview.session || !preview.workspaceId) return;
    // 기능 : 현재 요청의 성공만 화면에 반영한다.
    function accept(value: PortalData) { if (!controller.signal.aborted) setData(value); }
    // 기능 : 취소 결과를 사용자 오류로 표시하지 않는다.
    function reject(failure: unknown) { if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : "Unable to load portal settings."); }
    // 기능 : 오래된 완료가 새 요청의 로딩 상태를 바꾸지 못하게 한다.
    function finish() { if (request.current === controller) { request.current = null; setLoading(false); } }
    void store.read({ actorId: preview.session.id, workspaceId: preview.workspaceId, revision: preview.revision }, controller.signal).then(accept).catch(reject).finally(finish);
    return function cleanup() { controller.abort(); request.current?.abort(); };
  }, [preview.revision, preview.session, preview.workspaceId, retryRead, state.scenario, state.brandVersion, store]);
  // 기능 : 확정 저장값은 즉시 보존하고 같은 ID 재조회가 끝난 뒤에만 성공 안내를 표시한다.
  async function save(patch?: PortalPatch) {
    if (!data || !canEdit || request.current || composing.current) return false;
    if (patch) intent.current = { requestId: crypto.randomUUID(), settingsId: data.settings.id, revision: data.settings.revision, patch };
    const submitted = intent.current; if (!submitted) return false;
    const controller = new AbortController(); request.current = controller; setPending(true); setNotice(false); setError("");
    try {
      const currentScope = scope(); const saved = await store.save(currentScope, submitted, controller.signal);
      if (controller.signal.aborted) return false;
      // 이유 : 재조회 취소는 이미 끝난 저장을 되돌리지 않으므로 확정값과 revision을 먼저 보존한다.
      setData(current => current?.settings.id === saved.id ? { ...current, settings: saved } : current);
      const fresh = await store.read(currentScope, controller.signal);
      if (controller.signal.aborted) return false;
      setData(fresh); intent.current = null; setNotice(true); return true;
    } catch (failure) { if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : "Unable to save portal settings."); return false; }
    finally { if (request.current === controller) { request.current = null; setPending(false); } }
  }
  return { data, loading, pending, error, notice, setNotice, canEdit, composing, save, cancel, reload, hasIntent: !!intent.current };
}
