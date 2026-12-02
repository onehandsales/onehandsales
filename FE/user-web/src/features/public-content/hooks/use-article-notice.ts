import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { usePublicExperience } from "@/features/public-web";

// 기능 : 기사 안내를 방문·사용자 범위에 묶고 만료 때 호출 요소와 사용자가 옮긴 초점을 보존한다.
export function useArticleNotice() {
  const { key } = useLocation();
  const { scope } = usePublicExperience();
  const entry = `${scope}:${key}`;
  const previousEntry = useRef(entry);
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const outsideFocus = useRef<HTMLElement | null>(null);

  // 기능 : 새 이력·사용자·작업공간에서는 이전 안내를 닫고 모달 밖의 현재 초점을 기억한다.
  useEffect(function expireNotice() {
    if (previousEntry.current === entry) return;
    previousEntry.current = entry;
    const active = document.activeElement;
    outsideFocus.current = open && active instanceof HTMLElement && active !== document.body && !active.closest("dialog") ? active : null;
    if (open) setOpen(false);
  }, [entry, open]);

  // 기능 : 모달 정리가 호출 버튼으로 돌린 초점만 사용자가 선택한 살아 있는 외부 제어로 복원한다.
  useEffect(function preserveChosenFocus() {
    if (open) return;
    const target = outsideFocus.current;
    outsideFocus.current = null;
    if (target?.isConnected && document.activeElement === triggerRef.current) target.focus({ preventScroll: true });
  }, [open]);

  // 기능 : 클릭 환경과 무관하게 실제 호출 버튼을 복귀 초점으로 고정한 뒤 로컬 안내를 연다.
  function openNotice() { triggerRef.current?.focus({ preventScroll: true }); setOpen(true); }
  // 기능 : URL·공개 인계·업무 데이터 변경 없이 안내를 닫는다.
  function closeNotice() { setOpen(false); }
  return { open, triggerRef, openNotice, closeNotice };
}
