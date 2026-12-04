import { useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import type { PreviewScope } from "@/features/preview";
import { useBookkeepingStore } from "../data/bookkeeping-context";
import { categoryValues } from "../model/bookkeeping-values";
import type { CategoryDraft, LedgerCategory } from "../model/bookkeeping-types";
import { useBookkeepingEntry } from "./use-bookkeeping-entry";
import { useBookkeepingMutation } from "./use-bookkeeping-mutation";

// 기능 : 분류의 열기별 초안·조합·첫 제출 의도와 오류 초점을 현재 방문에 한정한다.
export function useCategoryDraft(scope: PreviewScope, onSaved: (row: LedgerCategory) => void, onClose: () => void) {
  const { store } = useBookkeepingStore(); const entry = useBookkeepingEntry(); const mutation = useBookkeepingMutation(entry);
  const [draft, setDraft] = useState<CategoryDraft>({ name: "", color: "" }); const latest = useRef(draft);
  const [intent] = useState(() => crypto.randomUUID()); const attempted = useRef<CategoryDraft | null>(null);
  const visit = useMemo(() => ({ key: entry.key, closed: false }), [entry.key]); const composing = useRef(false); const compositionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const name = useRef<HTMLInputElement>(null); const palette = useRef<HTMLDivElement>(null); const [invalid, setInvalid] = useState<keyof CategoryDraft | null>(null);
  // 기능 : 조합 종료 예약을 이탈·StrictMode 정리에서 해제한다.
  useEffect(function lifetime() { return () => { if (compositionTimer.current !== null) clearTimeout(compositionTimer.current); composing.current = false; }; }, [entry.key]);
  // 기능 : 닫힌 모달과 실제 이동 뒤의 이전 이벤트를 즉시 거부한다.
  function isCurrent() { return !visit.closed && entry.isCurrent(); }
  // 기능 : 연속 입력을 최신 초안에 병합하되 최초 유효 제출 뒤에는 수정하지 않는다.
  function change(patch: Partial<CategoryDraft>) { if (!isCurrent() || attempted.current || mutation.isPending()) return; latest.current = { ...latest.current, ...patch }; setDraft(latest.current); setInvalid(null); mutation.setError(""); }
  // 기능 : 조합을 시작하며 이전 종료 예약을 무효화한다.
  function compositionStart() { if (!isCurrent()) return; if (compositionTimer.current !== null) clearTimeout(compositionTimer.current); composing.current = true; }
  // 기능 : 조합 종료 이벤트와 같은 구간의 암묵적 제출을 막는다.
  function compositionEnd() { if (!isCurrent()) return; if (compositionTimer.current !== null) clearTimeout(compositionTimer.current); compositionTimer.current = setTimeout(() => { compositionTimer.current = null; if (isCurrent()) composing.current = false; }, 0); }
  // 기능 : 조합 Enter와 keyCode 229가 기본 제출을 유발하지 않게 한다.
  function keyDown(event: KeyboardEvent<HTMLFormElement>) { if (event.key === "Enter" && (composing.current || event.nativeEvent.isComposing || event.keyCode === 229)) { event.preventDefault(); if (!composing.current) { compositionStart(); compositionEnd(); } } }
  // 기능 : 첫 오류의 이름 또는 색 선택으로 초점을 옮기고 유효한 snapshot만 저장한다.
  async function submit() {
    if (!isCurrent() || composing.current || mutation.isPending()) return;
    try { attempted.current ??= categoryValues(latest.current); }
    catch (reason) { const field = !latest.current.name.trim() || latest.current.name.trim().length > 200 ? "name" : "color"; setInvalid(field); mutation.setError((reason as Error).message); (field === "name" ? name.current : palette.current?.querySelector<HTMLButtonElement>("button"))?.focus(); return; }
    const captured = attempted.current;
    const result = await mutation.run(async signal => { const saved = await store.createCategory(scope, captured, intent, signal); const data = await store.read(scope, signal); const found = data.categories.find(row => row.id === saved.id); if (!found) throw new Error("Saved category could not be reloaded. Retry the same request."); return found; });
    if (result && isCurrent()) { visit.closed = true; onSaved(result); }
  }
  // 기능 : 닫기를 동기 확정하여 이전 Cancel이 재열린 모달을 닫지 못하게 한다.
  function close() { if (!isCurrent()) return; visit.closed = true; mutation.cancel(); onClose(); }
  return { draft, change, submit, close, compositionStart, compositionEnd, keyDown, name, palette, invalid, mutation, locked: attempted.current !== null };
}
