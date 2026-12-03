import { useLayoutEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { usePreviewEnvironment } from "@/features/preview";
import { useHelpExperience, type HelpReaction } from "../data/help-context";

// 기능 : 평가의 마지막 의도·실패·취소·초점을 현재 기사 방문과 실행 범위 안에서만 처리한다.
export function useHelpFeedback(id: string) {
  const { state, runtime } = usePreviewEnvironment(); const { reactions, save, isEntryCurrent } = useHelpExperience();
  const { key } = useLocation(); const entry = `${state.revision}:${key}:${id}`; const currentEntry = useRef(entry);
  const [choice, setChoice] = useState<HelpReaction | undefined>(reactions[id]);
  const [status, setStatus] = useState<"idle" | "pending" | "saved" | "error">("idle");
  const token = useRef(0); const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = useRef<HelpReaction | null>(null); const failed = useRef(false);
  const region = useRef<HTMLElement>(null); const focusRequest = useRef<{ from: HTMLElement; value: HelpReaction } | null>(null);
  const saved = reactions[id]; const lastSaved = useRef(saved); const shown = useRef(choice);
  // 기능 : 성공 직후 재진입도 최신 저장값을 쓰고 제거될 제어의 기존 선택을 기억한다.
  useLayoutEffect(function rememberChoices() { lastSaved.current = saved; shown.current = choice; }, [saved, choice]);
  // 기능 : 같은 기사 새 이력은 미완료 선택만 폐기하고 마지막 성공 값으로 표시를 복구한다.
  useLayoutEffect(function registerFeedbackLifetime() {
    const active = document.activeElement;
    if (shown.current && active instanceof HTMLButtonElement && region.current?.contains(active) && !active.hasAttribute("data-reaction")) focusRequest.current = { from: active, value: shown.current };
    currentEntry.current = entry; setChoice(lastSaved.current); setStatus("idle");
    // 기능 : 이탈한 이벤트·타이머·예약 초점이 이후 방문에 영향을 주지 못하게 한다.
    return function clearFeedbackLifetime() { currentEntry.current = ""; token.current += 1; if (timer.current) clearTimeout(timer.current); pending.current = null; focusRequest.current = null; };
  }, [entry]);
  // 기능 : 제거된 진행 제어의 초점만 선택 버튼으로 복구하고 이미 옮긴 외부 초점은 보존한다.
  useLayoutEffect(function restoreFeedbackFocus() {
    const request = focusRequest.current;
    if (request?.from.isConnected) return;
    focusRequest.current = null;
    if (request && !request.from.isConnected && document.activeElement === document.body) region.current?.querySelector<HTMLElement>(`[data-reaction="${request.value}"]`)?.focus();
  });
  // 기능 : 범위·이력 변경 직후 화면 정리 전의 오래된 명령도 현재 snapshot으로 거부한다.
  function isCurrent() { return currentEntry.current === entry && runtime.getSnapshot().revision === state.revision && isEntryCurrent(key); }
  // 기능 : 곧 제거될 평가 진행·재시도 제어에 남은 초점만 기록한다.
  function rememberFocus(value: HelpReaction) {
    const active = document.activeElement;
    if (active instanceof HTMLButtonElement && region.current?.contains(active) && !active.hasAttribute("data-reaction")) focusRequest.current = { from: active, value };
  }
  // 기능 : 빠른 재선택은 이전 예약을 취소하며 같은 처리의 중복 클릭은 무시한다.
  function submit(value: HelpReaction) {
    if (!isCurrent() || pending.current === value) return;
    if (timer.current) clearTimeout(timer.current);
    rememberFocus(value); const operation = ++token.current; pending.current = value; setChoice(value); setStatus("pending");
    // 기능 : 현재 방문의 완료만 저장하고 취소된 처리에서는 일회 실패를 소비하지 않는다.
    function finish() {
      if (!isCurrent() || token.current !== operation) return;
      rememberFocus(value); pending.current = null;
      if (state.scenario === "write-error" && !failed.current) { failed.current = true; setStatus("error"); return; }
      save(id, value); setStatus("saved");
    }
    timer.current = setTimeout(finish, state.scenario === "slow" ? 1500 : 100);
  }
  // 기능 : 진행 중인 선택만 취소하고 이미 끝난 저장·실패 표시는 보존하며 제거될 버튼의 초점을 복구한다.
  function cancel() {
    if (!isCurrent()) return;
    if (choice) rememberFocus(choice);
    if (pending.current === null) return;
    token.current += 1; if (timer.current) clearTimeout(timer.current); pending.current = null; setChoice(saved); setStatus("idle");
  }
  return { choice, status, submit, cancel, region };
}
