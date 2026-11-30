import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { Crown } from "lucide-react";
import { useClientMode } from "../hooks/use-client-mode";
import { ClientModeGate } from "./client-mode-gate";

// 기능 : 현재 계정 표본·조회 오류·게이트 진입을 표시하고 상위 설정에는 쓰지 않는다.
export function ClientModePanel() {
  const mode = useClientMode(); const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null), retry = useRef<HTMLButtonElement>(null), recovery = useRef<Element | null>(null), composing = useRef(false);
  // 기능 : 조회 재시도로 사라진 버튼의 초점만 복구하고 다른 곳으로 이동한 초점은 유지한다.
  useEffect(function recoverReadFocus() {
    if (!mode.loading && recovery.current) { const origin = recovery.current; recovery.current = null; if (document.activeElement === origin || document.activeElement === document.body) (mode.error ? retry.current : trigger.current)?.focus(); }
  }, [mode.loading, mode.error]);
  // 기능 : 조회된 본인의 게이트만 한 번 열고 닫기 초점을 실제 진입 버튼으로 정한다.
  function enter() { if (open || composing.current || mode.loading || mode.error || !mode.record) return; trigger.current?.focus(); setOpen(true); }
  // 기능 : 같은 사용자/시나리오의 조회를 다시 시도하고 오류 초점을 추적한다.
  function reload() { if (composing.current || mode.loading) return; recovery.current = document.activeElement; void mode.retry(); }
  // 기능 : 조합 시작과 종료를 현재 패널의 버튼 실행 경계에 반영한다.
  function startComposition() { composing.current = true; }
  // 기능 : 조합 종료 뒤 일반 키보드 조작을 다시 허용한다.
  function endComposition() { composing.current = false; }
  // 기능 : 조합 확정 키를 모드 안내 진입으로 처리하지 않는다.
  function guardComposition(event: KeyboardEvent<HTMLDivElement>) { if ((event.key === "Enter" || event.key === " ") && (composing.current || event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault(); }
  // 기능 : 게이트의 임시 선택과 조합 상태만 폐기한다.
  function closeGate() { composing.current = false; setOpen(false); }
  return <div className="company-settings-panel client-mode-panel" onCompositionStart={startComposition} onCompositionEnd={endComposition} onKeyDown={guardComposition}>
    <header><h2 tabIndex={-1}>Client Mode <Crown size={15} fill="currentColor" aria-hidden="true"/></h2></header>
    {mode.loading ? <p className="company-read-state" role="status">Loading Client Mode…</p> : mode.error || !mode.record ? <div className="company-read-state" role="alert"><p>{mode.error ?? "Client Mode is unavailable."}</p><button ref={retry} type="button" onClick={reload}>Retry Client Mode</button></div> : <div className="client-mode-body" data-client-mode-id={mode.record.id} data-account-id={mode.record.accountId}>
      <p className="client-mode-current">Account mode: <strong>Contractor</strong></p>
      <p>Your account is currently set to 'Contractor' mode, which means you can send contracts and invoices to your clients.</p>
      <p>To switch to 'Client' mode, where you can manage contracts as a client and send payouts, you must enable dual-mode.</p>
      <button ref={trigger} type="button" className="client-mode-enable" onClick={enter} aria-haspopup="dialog" aria-expanded={open}>Enable Dual-Mode</button>
    </div>}
    {open && !mode.loading && !mode.error && mode.record && <ClientModeGate onClose={closeGate}/>}
  </div>;
}
