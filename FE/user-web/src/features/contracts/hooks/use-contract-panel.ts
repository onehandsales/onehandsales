import { useEffect, useRef, useState } from "react";
import type { useContracts } from "./use-contracts";

type Panel = { kind: "preview" | "conversion" | "signature" | null; epoch: number; origin: HTMLElement | null };
// 기능 : 계약 모달 열기마다 제어 세대를 분리하고 현재 조회가 준비된 뒤 소유 초점만 돌린다.
export function useContractPanel(query: ReturnType<typeof useContracts>) {
  const [view, render] = useState<Panel>({ kind: null, epoch: 0, origin: null }); const latest = useRef(view);
  const [notice, setNotice] = useState<number | null>(null); const noticeRef = useRef<number | null>(null);
  const focus = useRef<{ owner: Element | null; origin: HTMLElement | null } | null>(null);
  // 기능 : 닫혔다 다시 열린 같은 종류의 모달도 이전 콜백과 구분한다.
  function current() { return query.entry.isCurrent() && latest.current === view; }
  // 기능 : 현재 조회의 제어만 새 모달을 열고 렌더 전 중복 열기를 막는다.
  function open(kind: NonNullable<Panel["kind"]>) {
    if (!current() || view.kind || !query.isCurrent() || query.isError || query.isFetching) return;
    latest.current = { kind, epoch: view.epoch + 1, origin: document.activeElement instanceof HTMLElement ? document.activeElement : null }; focus.current = null; render(latest.current);
  }
  // 기능 : 현재 모달의 닫기만 소비하고 완료 안내와 복귀 초점을 개별 수명으로 남긴다.
  function close(completed = false) {
    if (!current() || !view.kind) return false;
    const active = document.activeElement;
    if (active === document.body || active?.closest("dialog")) focus.current = { owner: active, origin: view.origin };
    latest.current = { kind: null, epoch: view.epoch + 1, origin: null }; render(latest.current);
    if (completed) { noticeRef.current = latest.current.epoch; setNotice(noticeRef.current); }
    return true;
  }
  // 기능 : 현재 성공 안내만 닫고 이전 안내의 닫기로 새 안내를 지우지 않는다.
  function dismissNotice() { if (!query.entry.isCurrent() || notice === null || noticeRef.current !== notice) return; noticeRef.current = null; setNotice(null); }
  useEffect(function restoreFocus() {
    const target = focus.current; if (!target || !query.entry.isCurrent() || view.kind) return;
    const active = document.activeElement;
    if (active !== document.body && active !== target.owner && active !== target.origin && active?.isConnected) { focus.current = null; return; }
    if (!query.isCurrent() || query.isFetching) return;
    focus.current = null;
    if (query.isError) document.querySelector<HTMLElement>('.contract-workspace > [role="alert"] button')?.focus();
    else if (target.origin?.isConnected && !target.origin.matches(":disabled")) target.origin.focus();
    else document.querySelector<HTMLElement>('.contract-paper-area .contract-document h1')?.focus();
  });
  return { view, current, open, close, notice, dismissNotice };
}
