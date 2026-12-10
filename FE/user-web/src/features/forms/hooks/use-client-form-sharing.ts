import { useEffect, useRef, useState } from "react";
import type { FormShare } from "../model/form-types";
import { useForms } from "./use-forms";

type Opening = { id: number; selected: string; sharing: boolean };
// 기능 : 고객의 폼 선택·공유 창 수명과 발송 결과를 현재 방문에 연결한다.
export function useClientFormSharing() {
  const query = useForms();
  const [opening, setOpening] = useState<Opening | null>(null);
  const [sent, setSent] = useState<FormShare | null>(null);
  const active = useRef<Opening | null>(null), sequence = useRef(0);
  const trigger = useRef<HTMLButtonElement>(null), focus = useRef<Element | null>(null);
  const forms = query.data?.forms.filter(form => form.published) ?? [];
  const form = forms.find(row => row.id === opening?.selected);
  // 기능 : 새 방문이나 권한 문맥에서는 이전 창과 지연 발송 결과를 폐기한다.
  useEffect(function discardPrevious() {
    active.current = null; setOpening(null); setSent(null); focus.current = null;
  }, [query.entry.key]);
  // 기능 : 발송 뒤 재조회가 끝나면 사라진 창이 소유했던 초점만 진입점으로 돌린다.
  useEffect(function restoreFocus() {
    if (!focus.current || !query.isCurrent() || trigger.current?.disabled) return;
    if (document.activeElement === document.body || document.activeElement === focus.current) trigger.current?.focus();
    focus.current = null;
  });
  // 기능 : 같은 창과 방문에 속한 콜백만 실행한다.
  function current() { return query.entry.isCurrent() && !!opening && active.current === opening; }
  // 기능 : 조회가 준비된 고객에서만 새 선택 창을 연다.
  function open() {
    if (!query.isCurrent() || !query.editable || query.isFetching || active.current) return;
    const next = { id: ++sequence.current, selected: "", sharing: false };
    active.current = next; setOpening(next); setSent(null); trigger.current?.focus();
  }
  // 기능 : 선택 변경은 동기 참조를 바꿔 이전 Continue 이벤트를 무효화한다.
  function select(selected: string) {
    if (!current() || !query.isCurrent() || opening!.sharing) return;
    const next = { ...opening!, selected }; active.current = next; setOpening(next);
  }
  // 기능 : 현재 선택된 발행 폼만 동일 고객의 공유 창으로 전달한다.
  function share() {
    if (!current() || !query.isCurrent() || !form || opening!.sharing) return;
    const next = { ...opening!, sharing: true }; active.current = next; setOpening(next);
  }
  // 기능 : 닫기와 발송 완료는 현재 창만 종료하고 저장된 발송 링크를 유지한다.
  function close(record?: FormShare) {
    if (!current()) return;
    const owner = document.activeElement;
    if (owner === document.body || owner?.closest("dialog")) focus.current = owner;
    active.current = null; setOpening(null); if (record) setSent(record);
  }
  return { query, forms, form, opening, sent, trigger, current, open, select, share, close };
}
