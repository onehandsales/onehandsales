import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { PreviewScope } from "@/features/preview";
import { useBookkeepingStore } from "../data/bookkeeping-context";
import { copyExpense, expenseDraftFromRow, expenseValues, ExpenseValidationError } from "../model/expense-values";
import type { ExpenseDraft, LedgerExpense } from "../model/bookkeeping-types";
import { useBookkeepingEntry } from "./use-bookkeeping-entry";
import { useBookkeepingMutation } from "./use-bookkeeping-mutation";
import { useExpenseImage } from "./use-expense-image";
// 기능 : 열기별 비용 초안·조합·이미지·최초 제출 의도를 저장 원본과 분리한다.
export function useExpenseDraft(scope: PreviewScope, onSaved: (row: LedgerExpense) => void, onClose: () => void, projectId?: string, existing?: LedgerExpense) {
  const { store, state } = useBookkeepingStore(); const entry = useBookkeepingEntry(); const mutation = useBookkeepingMutation(entry);
  const [draft, setDraft] = useState(() => existing ? expenseDraftFromRow(existing) : { ...store.initialExpenseDraft(), ...(projectId ? { projectId } : {}) }); const latest = useRef(draft);
  const [noteOpen, setNoteOpen] = useState(() => !!existing?.note); const [intent] = useState(() => crypto.randomUUID()); const attempted = useRef<ExpenseDraft | null>(null);
  const visit = useMemo(() => ({ key: entry.key, closed: false }), [entry.key]); const composing = useRef(false); const compositionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const element = useRef<HTMLFormElement>(null); const [invalid, setInvalid] = useState<keyof ExpenseDraft | null>(null); const client = useQueryClient();
  const projectKey = ["ledger-project-choices", scope, state.scenario, state.version];
  const projects = useQuery({ queryKey: projectKey, queryFn: ({ signal }) => store.expenseProjects(scope, signal), retry: false, gcTime: 0 });
  // 기능 : 실제 이동·닫기 이후의 이전 이벤트를 즉시 거부한다.
  function isCurrent() { return !visit.closed && entry.isCurrent(); }
  // 기능 : 첫 유효 제출과 동기 요청 잠금을 입력 제어에 공유한다.
  function isLocked() { return attempted.current !== null || mutation.isPending(); }
  // 기능 : 연속 입력을 최신 초안에 합치고 제출 후 수정은 거부한다.
  function change(patch: Partial<ExpenseDraft>) { if (!isCurrent() || isLocked()) return; latest.current = { ...latest.current, ...patch }; setDraft(latest.current); setInvalid(null); mutation.setError(""); }
  // 기능 : 렌더 전 교체도 포함한 현재 첨부 ID를 이미지 제어에 제공한다.
  function getAttachment() { return latest.current.attachment; }
  const image = useExpenseImage(entry, isCurrent, isLocked, attachment => change({ attachment }), getAttachment);
  // 기능 : 조합 종료 예약을 이탈·StrictMode 정리에서 해제한다.
  useEffect(function lifetime() { return () => { if (compositionTimer.current !== null) clearTimeout(compositionTimer.current); composing.current = false; }; }, [entry.key]);
  // 기능 : 연속 조합의 이전 종료 예약을 해제한다.
  function compositionStart() { if (!isCurrent()) return; if (compositionTimer.current !== null) clearTimeout(compositionTimer.current); composing.current = true; }
  // 기능 : 조합 종료와 같은 이벤트 구간의 제출을 거부한다.
  function compositionEnd() { if (!isCurrent()) return; if (compositionTimer.current !== null) clearTimeout(compositionTimer.current); compositionTimer.current = setTimeout(() => { compositionTimer.current = null; if (isCurrent()) composing.current = false; }, 0); }
  // 기능 : 조합 Enter·229가 암묵적으로 비용을 저장하지 않게 한다.
  function keyDown(event: KeyboardEvent<HTMLFormElement>) { if (event.key === "Enter" && (composing.current || event.nativeEvent.isComposing || event.keyCode === 229)) { event.preventDefault(); if (!composing.current) { compositionStart(); compositionEnd(); } } }
  // 기능 : 현재 초안에서만 메모 입력을 펼친다.
  function openNote() { if (isCurrent() && !isLocked()) setNoteOpen(true); }
  // 기능 : 현재 실패한 프로젝트 조회만 재시도하고 이전 Retry는 거부한다.
  function retryProjects() { const current = client.getQueryState(projectKey); if (!isCurrent() || mutation.isPending() || state.version !== store.getSnapshot().version || !projects.isError || current?.status !== "error" || current.error !== projects.error || current.fetchStatus !== "idle") return false; void projects.refetch(); return true; }
  // 기능 : 첫 유효 snapshot을 고정하고 같은 저장 ID를 재조회한 경우에만 성공을 알린다.
  async function submit() {
    if (!isCurrent() || composing.current || image.blocked() || mutation.isPending() || projects.isFetching || projects.isError) return;
    try { if (!attempted.current) { expenseValues(latest.current); attempted.current = copyExpense(latest.current); } }
    catch (reason) { if (reason instanceof ExpenseValidationError) { setInvalid(reason.field); element.current?.querySelector<HTMLElement>(`[data-expense-field="${reason.field}"]`)?.focus(); } mutation.setError((reason as Error).message); return; }
    const input = attempted.current;
    const row = await mutation.run(async signal => { const saved = existing ? await store.updateExpense(scope, existing, input, intent, signal) : await store.createExpense(scope, input, intent, signal); const data = await store.read(scope, signal); const found = data.expenses.find(value => value.id === saved.id && value.revision === saved.revision); if (!found) throw new Error("Saved expense could not be reloaded. Retry this request."); return found; });
    if (row && isCurrent()) { visit.closed = true; onSaved(row); }
  }
  // 기능 : 닫기를 동기 확정하여 이전 취소가 재열린 폼을 닫지 않게 한다.
  function close() { if (!isCurrent()) return; visit.closed = true; image.stop(); mutation.cancel(); onClose(); }
  return { draft, change, image, noteOpen, openNote, submit, close, compositionStart, compositionEnd, keyDown, mutation, projects, retryProjects, locked: attempted.current !== null, invalid, element, isCurrent };
}
