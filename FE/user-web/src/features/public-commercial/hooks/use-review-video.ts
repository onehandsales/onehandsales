import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { usePublicExperience } from "@/features/public-web";

// 기능 : 후기 영상 안내의 이력·사용자 수명과 종료 후 사용자가 선택한 초점을 관리한다.
export function useReviewVideo() {
  const [open, setOpen] = useState(false);
  const { key } = useLocation();
  const { scope } = usePublicExperience();
  const entry = `${scope}:${key}`;
  const previousEntry = useRef(entry);
  const posterRef = useRef<HTMLButtonElement>(null);
  const outsideFocus = useRef<HTMLElement | null>(null);

  // 기능 : 새 이력·사용자 범위에서는 이전 안내를 닫고 이미 모달 밖으로 이동한 초점을 기억한다.
  useEffect(function closePreviousVideo() {
    if (previousEntry.current === entry) return;
    previousEntry.current = entry;
    const active = document.activeElement;
    outsideFocus.current = open && active instanceof HTMLElement && active !== document.body && !active.closest("dialog") ? active : null;
    if (open) setOpen(false);
  }, [entry, open]);

  // 기능 : 모달 정리가 포스터로 돌린 초점만 사용자가 옮겨 둔 살아 있는 외부 제어로 되돌린다.
  useEffect(function preserveOutsideFocus() {
    if (open) return;
    const target = outsideFocus.current;
    outsideFocus.current = null;
    if (target?.isConnected && document.activeElement === posterRef.current) target.focus({ preventScroll: true });
  }, [open]);

  return { open, setOpen, posterRef };
}
