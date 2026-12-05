import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import type { SavedSetting } from "../model/invoice-types";
import { useInvoiceMutation } from "./use-invoice-mutation";

// 기능 : 설정의 최신 초안·첫 제출 snapshot·실패 재시도·열기별 취소와 오류 초점을 관리한다.
export function useInvoiceEditor<T>(initial: SavedSetting<T>, save: (input: SavedSetting<T>, intent: string, signal: AbortSignal) => Promise<SavedSetting<T>>, onSaved: (id: string) => void, onClose: () => void, available: () => boolean, validate: (values: T) => Record<string, string> = () => ({})) {
  const [draft, setDraft] = useState(() => structuredClone(initial)); const latest = useRef(draft);
  const mutation = useInvoiceMutation(); const composing = useRef(false); const endGuard = useRef(false); const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const attempt = useRef<{ input: SavedSetting<T>; id: string } | null>(null);
  const errorFocus = useRef<Element | null>(null); const form = useRef<HTMLFormElement>(null); const [errors, setErrors] = useState<Record<string, string>>({});
  // 기능 : 현재 열기의 유효한 쓰기 제어만 입력과 제출을 허용한다.
  function writable() { return mutation.current() && !mutation.locked() && available(); }
  // 기능 : 렌더 전 연속 변경을 같은 최신 초안에 누적하고 수정 후에는 새 저장 의도로 전환한다.
  function edit(patch: Partial<T>) {
    if (!writable()) return false;
    latest.current = { ...latest.current, values: { ...latest.current.values, ...patch } }; attempt.current = null;
    mutation.cancel(); setErrors({}); setDraft(latest.current); return true;
  }
  // 기능 : 첫 유효 입력을 고정해 중복과 실패 재시도를 분리하며 오류 때 소유한 초점만 이동한다.
  async function submit(event: FormEvent) {
    event.preventDefault(); if (!writable() || composing.current || endGuard.current) return;
    const problems = validate(latest.current.values); setErrors(problems);
    if (Object.keys(problems).length) { const key = Object.keys(problems)[0]; form.current?.querySelector<HTMLElement>(`[name="${key}"]`)?.focus(); return; }
    attempt.current ??= { input: structuredClone(latest.current), id: crypto.randomUUID() };
    const captured = attempt.current; errorFocus.current = document.activeElement;
    const result = await mutation.run(signal => save(captured.input, captured.id, signal));
    if (!mutation.current()) return;
    if (result) { latest.current = result; setDraft(result); attempt.current = null; onSaved(result.id); }

  }
  // 기능 : 오류가 실제로 렌더된 뒤 현재 폼이 소유한 초점만 오류 설명으로 옮긴다.
  useEffect(function focusFailure() { if (mutation.error && mutation.current() && (document.activeElement === errorFocus.current || document.activeElement === document.body)) { errorFocus.current = null; form.current?.querySelector<HTMLElement>('[data-save-error]')?.focus(); } }, [mutation]);
  // 기능 : 조합과 조합 종료 직후 Enter는 기본 제출까지 막는다.
  function keyDown(event: KeyboardEvent) { if (event.key === "Enter" && (composing.current || endGuard.current || event.nativeEvent.isComposing || event.keyCode === 229)) { event.preventDefault(); compositionEnd(); } }
  // 기능 : 새 조합은 이전 종료 예약을 폐기한다.
  function compositionStart() { if (!mutation.current()) return; if (timer.current) clearTimeout(timer.current); composing.current = true; endGuard.current = false; }
  // 기능 : 조합 종료와 같은 차례의 제출을 차단한다.
  function compositionEnd() { if (!mutation.current()) return; composing.current = false; endGuard.current = true; if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(() => { endGuard.current = false; timer.current = null; }, 0); }
  // 기능 : 닫기 콜백은 같은 열기에 한 번만 전달한다.
  function close() { if (mutation.close()) onClose(); }
  // 기능 : 입력 조합 예약은 편집기 해제 시 폐기한다.
  useEffect(function cleanupComposition() { return () => { if (timer.current) clearTimeout(timer.current); }; }, []);
  return { draft, edit, submit, close, form, errors, current: mutation.current, pending: mutation.pending, error: mutation.error, formEvents: { onKeyDown: keyDown, onCompositionStart: compositionStart, onCompositionEnd: compositionEnd } };
}
