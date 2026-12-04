import { useEffect, useRef, useState } from "react";
import { useProjects } from "./use-projects";
import { useProjectEntry } from "./use-project-entry";
import type { ProjectEdit } from "../model/project-edits";

// 기능 : 현재 방문의 제출만 저장하며 동일 제출·이전 취소와 재시도·늦은 완료를 요청별로 격리한다.
export function useProjectAction(isActive: () => boolean = () => true) {
  const { store, scope } = useProjects(); const entry = useProjectEntry();
  const request = useRef<{ controller: AbortController; command: string } | null>(null);
  const latest = useRef<AbortController | null>(null);
  const [status, setStatus] = useState<{ controller: AbortController | null; pending: boolean; error: string }>({ controller: null, pending: false, error: "" });
  // 기능 : 닫기·편집 전환이 현재 요청을 즉시 취소하도록 제공한다.
  function stop() { if (!entry.isCurrent()) return false; request.current?.controller.abort(); request.current = null; latest.current = null; setStatus({ controller: null, pending: false, error: "" }); return true; }
  // 기능 : 이전 렌더의 취소 버튼이 새 요청을 취소하지 못하게 한다.
  function cancel() { if (!entry.isCurrent() || latest.current !== status.controller) return false; return stop(); }
  // 기능 : 실패한 현재 요청의 재시도만 허용해 이전 실패 버튼이 새 의도를 덮지 못하게 한다.
  function canRetry() { return entry.isCurrent() && isActive() && !!status.error && !status.pending && latest.current === status.controller; }
  // 기능 : 방문의 요청 신호를 정리하고 StrictMode 재설정 때 정상 재실행을 허용한다.
  useEffect(function bindEntry() {
    setStatus({ controller: null, pending: false, error: "" });
    return function cleanup() { request.current?.controller.abort(); request.current = null; latest.current = null; };
  }, [entry]);
  // 기능 : 제출 원문과 revision을 고정하고 마지막 유효 요청의 결과만 호출자에게 전달한다.
  async function run(command: ProjectEdit, useCurrentRevision = false) {
    if (!entry.isCurrent() || !isActive()) return false;
    const fingerprint = JSON.stringify(command);
    if (request.current?.command === fingerprint) return false;
    request.current?.controller.abort(); const controller = new AbortController(); request.current = { controller, command: fingerprint }; latest.current = controller;
    const lifetimeSignal = entry.lifetime.controller.signal;
    // 기능 : React 정리 전에 발생한 실제 이동·범위 변경도 저장 대기를 취소한다.
    function abort() { controller.abort(); }
    lifetimeSignal.addEventListener("abort", abort, { once: true });
    setStatus({ controller, pending: true, error: "" });
    try {
      const revision = useCurrentRevision ? store.current(scope, command.projectId)?.revision : command.revision;
      if (revision === undefined) throw new Error("This project is unavailable.");
      await store.edit(scope, { ...command, revision }, controller.signal);
      if (controller.signal.aborted || request.current?.controller !== controller || !entry.isCurrent() || !isActive()) return false;
      setStatus({ controller, pending: false, error: "" }); return true;
    } catch (reason) {
      if (!controller.signal.aborted && request.current?.controller === controller && entry.isCurrent() && isActive()) setStatus({ controller, pending: false, error: reason instanceof Error ? reason.message : "Unable to update project." });
      return false;
    } finally {
      lifetimeSignal.removeEventListener("abort", abort);
      if (request.current?.controller === controller) { request.current = null; setStatus(previous => ({ ...previous, pending: false })); }
    }
  }
  return { run, cancel, stop, canRetry, isCurrent: entry.isCurrent, key: entry.key, pending: status.pending, error: status.error };
}
