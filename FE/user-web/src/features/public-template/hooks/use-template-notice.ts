import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { usePublicExperience } from "@/features/public-web";

// 기능 : 파일·미확인 목적지 안내를 현재 방문에 묶고 실제 호출 버튼과 외부 초점을 보존한다.
export function useTemplateNotice<T>() {
  const { key } = useLocation();
  const { scope } = usePublicExperience();
  const entry = `${scope}:${key}`;
  const previousEntry = useRef(entry);
  const [notice, setNotice] = useState<T | null>(null);
  const caller = useRef<HTMLButtonElement | null>(null);
  const outsideFocus = useRef<HTMLElement | null>(null);

  // 기능 : 같은 URL의 새 이력이나 사용자 범위 변경에서 안내를 폐기하고 현재 외부 초점을 기억한다.
  useEffect(function expireNotice() {
    if (previousEntry.current === entry) return;
    previousEntry.current = entry;
    const active = document.activeElement;
    outsideFocus.current = notice !== null && active instanceof HTMLElement && active !== document.body && !active.closest("dialog") ? active : null;
    if (notice !== null) setNotice(null);
  }, [entry, notice]);

  // 기능 : 모달 정리가 호출 버튼으로 돌린 초점만 사용자가 이미 선택한 외부 제어로 복원한다.
  useEffect(function preserveChosenFocus() {
    if (notice !== null) return;
    const target = outsideFocus.current;
    outsideFocus.current = null;
    if (target?.isConnected && document.activeElement === caller.current) target.focus({ preventScroll: true });
  }, [notice]);

  // 기능 : 여러 파일 버튼 중 실제로 누른 버튼을 초점 복귀 대상으로 고정한 뒤 안내만 연다.
  function openNotice(value: T, trigger: HTMLButtonElement) {
    caller.current = trigger;
    trigger.focus({ preventScroll: true });
    setNotice(value);
  }
  // 기능 : 공개 선택·파일·업무 데이터를 바꾸지 않고 안내를 닫는다.
  function closeNotice() { setNotice(null); }
  return { notice, openNotice, closeNotice };
}
