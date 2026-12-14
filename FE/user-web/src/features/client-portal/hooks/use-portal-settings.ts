import type { Message } from "@/lib/i18n/translate";
import { PortalError } from "../model/portal-types";
import { useEffect, useRef, useState } from "react";
import { usePreviewEnvironment } from "@/features/preview";
import { usePortalStore } from "../data/portal-context";
import { usePortalEntry } from "./use-portal-entry";
import { usePortalComposition } from "./use-portal-composition";
import type { PortalData, PortalIntent, PortalPatch, PortalSettings } from "../model/portal-types";

// 기능 : 방문·독립 조회·첫 저장 의도와 확정 결과를 분리하고 재조회는 쓰기를 반복하지 않는다.
export function usePortalSettings() {
  const { state: preview } = usePreviewEnvironment(); const { store, state } = usePortalStore(); const entry = usePortalEntry();
  const [data, setData] = useState<PortalData | null>(null); const latest = useRef<PortalData | null>(null);
  const [loading, setLoading] = useState(true); const [pending, setPending] = useState(false); const [error, setError] = useState<Message | null>(null); const [notice, setNotice] = useState(false);
  const [retryRead, setRetryRead] = useState(0); const [epoch, setEpoch] = useState(0); const serial = useRef(0);
  const readRequest = useRef<AbortController | null>(null); const request = useRef<AbortController | null>(null);
  const intent = useRef<{ input: PortalIntent; saved: PortalSettings | null } | null>(null); const readError = useRef(false); const readVersion = useRef(-1);
  const composition = usePortalComposition(entry.key, entry.isCurrent);
  const canEdit = preview.session?.role === "owner" && state.scenario !== "denied" && preview.scenario !== "denied";
  // 기능 : 현재 인증된 작업공간만 읽기와 저장의 행위자로 사용한다.
  function scope() { if (!preview.session || !preview.workspaceId) throw new Error("Choose a workspace."); return { actorId: preview.session.id, workspaceId: preview.workspaceId, revision: preview.revision }; }
  // 기능 : 현재 방문과 같은 요청 세대의 제어만 허용한다.
  function current() { return entry.isCurrent() && serial.current === epoch; }
  // 기능 : 현재 원본 조회가 완료된 뒤에만 링크·새 변경을 허용한다.
  function ready() { return current() && !loading && !!latest.current && !readRequest.current && !readError.current && readVersion.current === store.getSnapshot().version; }
  // 기능 : 저장 렌더 전의 요청 잠금과 실제 현재 권한을 함께 검사한다.
  function writable() { return ready() && canEdit && !request.current && !composition.blocked(); }
  // 기능 : 결과의 소유 복사본을 현재 표시와 다음 명령에 함께 반영한다.
  function accept(value: PortalData) { latest.current = value; setData(value); readVersion.current = store.getSnapshot().version; readError.current = false; }
  // 기능 : 요청 세대는 같은 처리 구간의 이전 취소·완료가 새 의도를 바꾸지 못하게 한다.
  function advance() { serial.current++; setEpoch(serial.current); }
  // 기능 : 취소는 확정값을 보존하며 저장 중 생략된 정상 publish의 조회만 복구한다.
  function cancel() { if (!current()) return false; request.current?.abort(); request.current = null; intent.current = null; advance(); setPending(false); setError(null); setNotice(false); if (readError.current || readVersion.current !== store.getSnapshot().version) { setLoading(true); setRetryRead(value => value + 1); } return true; }
  // 기능 : 현재 실패 조회 또는 명시 저장값 재조회만 새 읽기로 시작한다.
  function reload() { if (!current() || readRequest.current || request.current || (!readError.current && !error)) return false; intent.current = null; advance(); setNotice(false); setError(null); setLoading(true); setRetryRead(value => value + 1); return true; }
  // 기능 : 정상 publish는 표시와 헤더 초안을 유지한 채 조회하고 외부 방문은 별도 수명으로 폐기한다.
  useEffect(function load() {
    if (request.current) return;
    const controller = new AbortController(); readRequest.current?.abort(); readRequest.current = controller; setLoading(true); readError.current = false;
    const signal = AbortSignal.any([controller.signal, entry.lifetime.controller.signal]);
    // 기능 : 현재 조회만 결과를 표시하며 실패 의도와 파일 초안은 소유자가 유지한다.
    function loaded(value: PortalData) { if (!signal.aborted && entry.isCurrent() && readRequest.current === controller) { accept(value); if (!intent.current) setError(null); } }
    // 기능 : 현재 조회 실패를 기존 표시값과 구분해 변경 제어를 제한한다.
    function failed(failure: unknown) { if (!signal.aborted && entry.isCurrent() && readRequest.current === controller) { readError.current = true; setError({ key: `portalError.${failure instanceof PortalError ? failure.code : "read"}` }); } }
    // 기능 : 이전 조회의 finally는 다음 조회나 저장 잠금을 해제하지 않는다.
    function finished() { if (readRequest.current === controller) { readRequest.current = null; setLoading(false); } }
    void store.read(scope(), signal).then(loaded).catch(failed).finally(finished);
    return function cleanup() { controller.abort(); };
    // 이유 : 변경된 원본 버전과 명시 조회만 읽기를 시작하며 저장 publish는 저장 요청의 후속 읽기가 담당한다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entry.key, state.version, retryRead, store]);
  // 기능 : StrictMode 재연결과 이탈에서 요청을 해제하고 저장 원본은 유지한다.
  useEffect(function lifetime() { return function cleanup() { readRequest.current?.abort(); request.current?.abort(); }; }, []);
  // 기능 : 최초 의도는 한 번 저장하고 확정 후 실패는 같은 설정 ID의 조회만 재시도한다.
  async function save(patch?: PortalPatch) {
    if (!current() || !canEdit || request.current || readRequest.current || composition.blocked()) return false;
    if (patch) { if (!ready()) return false; intent.current = { input: { requestId: crypto.randomUUID(), settingsId: latest.current!.settings.id, revision: latest.current!.settings.revision, patch: { ...patch } }, saved: null }; }
    const attempt = intent.current; if (!attempt) return false;
    const controller = new AbortController(); const signal = AbortSignal.any([controller.signal, entry.lifetime.controller.signal]); request.current = controller; advance(); setPending(true); setNotice(false); setError(null);
    // 기능 : 비동기 완료는 현재 방문의 동일 요청에만 적용한다.
    function owns() { return !signal.aborted && entry.isCurrent() && request.current === controller && intent.current === attempt; }
    try {
      const currentScope = scope();
      if (!attempt.saved) { const saved = await store.save(currentScope, attempt.input, signal); if (!owns()) return false; attempt.saved = saved; if (latest.current) accept({ ...latest.current, settings: saved }); }
      const fresh = await store.read(currentScope, signal); if (!owns()) return false;
      if (fresh.settings.id !== attempt.input.settingsId) throw new PortalError("verify", "The saved portal ID could not be verified.");
      accept(fresh); intent.current = null; setNotice(true); return true;
    } catch (failure) { if (owns()) { readError.current = !!attempt.saved; setError({ key: `portalError.${failure instanceof PortalError ? failure.code : attempt.saved ? "verify" : "save"}` }); } return false; }
    finally { if (request.current === controller) { request.current = null; setPending(false); } }
  }
  // 기능 : 현재 성공 안내만 닫고 이전 닫기로 새 결과를 제거하지 않는다.
  function dismiss() { if (!current() || !notice) return false; setNotice(false); return true; }
  return { data, loading, pending, error, notice, canEdit, composition, save, cancel, reload, hasIntent: !!intent.current, committed: !!intent.current?.saved, current, ready, writable, entry, dismiss };
}
