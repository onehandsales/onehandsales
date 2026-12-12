import { personalErrorCopy } from "../model/personal-copy";
import { useLocale } from "@/lib/i18n/use-locale";
import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { Crown } from "lucide-react";
import type { useClientMode } from "../hooks/use-client-mode";
import { useAccountComposition } from "../hooks/use-account-composition";
import { ClientModeGate } from "./client-mode-gate";

// 기능 : 현재 계정 표본·조회 오류·게이트 진입을 표시하고 상위 설정에는 쓰지 않는다.
export function ClientModePanel({ mode, limited }: { mode: ReturnType<typeof useClientMode>; limited: boolean }) {
  const { t } = useLocale();
  const { entry } = mode; const [open, setOpen] = useState<number | null>(null), active = useRef<number | null>(null), sequence = useRef(0);
  const trigger = useRef<HTMLButtonElement>(null), retry = useRef<HTMLButtonElement>(null), status = useRef<HTMLParagraphElement>(null), recovery = useRef<Element | null>(null);
  const composition = useAccountComposition(entry.key, entry.isCurrent);
  // 기능 : 재시도 진행·재실패·복구에서 소유 초점만 이어가고 외부 이동은 보존한다.
  useEffect(function recoverReadFocus() {
    if (!entry.isCurrent() || !recovery.current) return;
    const origin = recovery.current;
    if (document.activeElement !== origin && document.activeElement !== document.body) { recovery.current = null; return; }
    const target = mode.loading ? status.current : mode.error ? retry.current : trigger.current;
    target?.focus(); recovery.current = mode.loading ? target : null;
  }, [mode.loading, mode.error, entry]);
  // 기능 : 실제 현재 조회에서 한 게이트만 열고 동기 중복 진입을 막는다.
  function enter() { if (active.current !== null || composition.blocked() || !mode.canOpen()) return; active.current = ++sequence.current; trigger.current?.focus(); setOpen(active.current); }
  // 기능 : 수락된 실제 실패 재조회만 초점 복귀 대상으로 기억한다.
  function reload() { if (composition.blocked()) return; const origin = document.activeElement; if (mode.retry()) recovery.current = origin; }
  // 기능 : 현재 패널의 조합 확정 키를 안내 진입으로 처리하지 않는다.
  function guardComposition(event: KeyboardEvent<HTMLDivElement>) { if ((event.key === "Enter" || event.key === " ") && (composition.blocked() || event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault(); }
  // 기능 : 닫힌 게이트나 이전 방문의 선택·닫기를 차단한다.
  function currentGate() { return open !== null && active.current === open && mode.canOpen(); }
  // 기능 : 현재 게이트의 임시 안내와 조합 상태만 폐기한다.
  function closeGate() { if (!currentGate()) return; active.current = null; composition.clear(); setOpen(null); }
  return <div className="company-settings-panel client-mode-panel" onCompositionStart={composition.start} onCompositionEnd={composition.end} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) composition.clear(); }} onKeyDown={guardComposition}>
    <header><h2 tabIndex={-1}>{t({ key: "personal.clientMode" })} <Crown size={15} fill="currentColor" aria-hidden="true"/></h2></header>
    {mode.loading ? <p ref={status} tabIndex={-1} className="company-read-state" role="status">{t({ key: "personal.modeLoading" })}</p> : mode.error || !mode.record ? <div className="company-read-state" role="alert"><p>{personalErrorCopy(mode.error ?? "", { key: "personal.errMode" }, t)}</p>{mode.retryable && <button ref={retry} type="button" onClick={reload}>{t({ key: "personal.modeRetry" })}</button>}</div> : <div className="client-mode-body" data-client-mode-id={mode.record.id} data-account-id={mode.record.accountId}>
      <p className="client-mode-current">{t({ key: "personal.modeCurrent", values: { mode: t({ key: "personal.modeContractor" }) } })}</p>
      <p>{t({ key: "personal.modeCurrentHint" })}</p>
      <p>{t({ key: "personal.modeHint" })}</p>{limited && <p className="client-mode-access">{t({ key: "personal.modeInvited" })}</p>}
      <button ref={trigger} type="button" className="client-mode-enable" onClick={enter} aria-haspopup="dialog" aria-expanded={open !== null}>{t({ key: "personal.modeOpen" })}</button>
    </div>}
    {open !== null && !mode.loading && !mode.error && mode.record && <ClientModeGate key={open} entryKey={entry.key} isCurrent={currentGate} canRestoreFocus={mode.canOpen} onClose={closeGate}/>}
  </div>;
}
