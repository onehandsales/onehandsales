import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { usePreviewEnvironment } from "@/features/preview";
import type { HelpOutboundKind } from "../data/help-context";

// 기능 : 도움말·문의 안내를 현재 방문과 실행 범위에 묶고 실제 호출자·외부 초점을 보존한다.
export function useHelpNotice() {
  const { key } = useLocation(); const { state, runtime } = usePreviewEnvironment();
  const entry = `${state.revision}:${key}`; const previous = useRef(entry);
  const [notice, setNotice] = useState<HelpOutboundKind | null>(null);
  const caller = useRef<HTMLButtonElement | null>(null); const outside = useRef<HTMLElement | null>(null);
  // 기능 : 이미 외부 제어로 이동한 초점을 모달 정리 뒤 되돌릴 수 있도록 기억한다.
  function rememberOutsideFocus() {
    const active = document.activeElement;
    outside.current = active instanceof HTMLElement && active !== document.body && !active.closest("dialog") ? active : null;
  }
  // 기능 : 새 이력·사용자·작업공간·초기화에서 이전 안내만 폐기한다.
  useEffect(function expireNotice() {
    if (previous.current === entry) return;
    previous.current = entry;
    if (notice !== null) { rememberOutsideFocus(); setNotice(null); }
  }, [entry, notice]);
  // 기능 : 공통 모달이 호출자로 돌린 초점만 사용자가 이미 선택한 외부 제어로 복구한다.
  useEffect(function restoreOutsideFocus() {
    if (notice !== null) return;
    const target = outside.current; outside.current = null;
    if (target?.isConnected && document.activeElement === caller.current) target.focus({ preventScroll: true });
  }, [notice]);
  // 기능 : 오래된 버튼 이벤트를 거부하고 실제 누른 버튼을 복귀 대상으로 고정한다.
  function openNotice(kind: HelpOutboundKind, trigger: HTMLButtonElement) {
    if (runtime.getSnapshot().revision !== state.revision) return;
    caller.current = trigger; trigger.focus({ preventScroll: true }); setNotice(kind);
  }
  // 기능 : 외부 초점을 보존하며 업무·지원 데이터를 만들지 않고 안내만 닫는다.
  function closeNotice() { rememberOutsideFocus(); setNotice(null); }
  return { notice, openNotice, closeNotice };
}
