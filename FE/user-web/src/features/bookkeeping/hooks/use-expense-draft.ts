import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { PreviewScope } from "@/features/preview";
import { useBookkeepingStore } from "../data/bookkeeping-context";
import { copyExpense, expenseFileError, expenseValues } from "../model/expense-values";
import type { ExpenseDraft, LedgerExpense } from "../model/bookkeeping-types";
import { useBookkeepingMutation } from "./use-bookkeeping-mutation";
// 기능 : 비용 초안·파일 오류·프로젝트 조회·재시도 의도를 저장된 비용과 분리한다.
export function useExpenseDraft(scope: PreviewScope, onSaved: (row: LedgerExpense) => void, onClose: () => void) {
  const { store, state } = useBookkeepingStore(); const mutation = useBookkeepingMutation(); const [draft, setDraft] = useState(store.initialExpenseDraft);
  const [fileError, setFileError] = useState(""); const [noteOpen, setNoteOpen] = useState(false); const [intent] = useState(() => crypto.randomUUID()); const attempted = useRef<ExpenseDraft | null>(null); const composing = useRef(false);
  const projects = useQuery({ queryKey: ["ledger-project-choices", scope, state.scenario, state.version], queryFn: ({ signal }) => store.expenseProjects(scope, signal), retry: false, gcTime: 0 });
  // 기능 : 같은 ID 재선택도 다른 초안 값을 보존하고 입력 검증 오류만 지운다.
  function change(patch: Partial<ExpenseDraft>) { if (attempted.current || mutation.pending) return; setDraft(value => ({ ...value, ...patch })); mutation.setError(""); }
  // 기능 : 파일 선택 취소·잘못된 교체는 기존 파일을 보존하고 유효 파일만 초안에 둔다.
  function chooseFile(file?: File) { if (!file || attempted.current || mutation.pending) return; const issue = expenseFileError(file); setFileError(issue); if (!issue) change({ attachment: { id: `ledger-file:${crypto.randomUUID()}`, name: file.name, file } }); }
  // 기능 : 파일 제거는 초안만 변경하고 이전 파일 오류를 폐기한다.
  function removeFile() { setFileError(""); change({ attachment: null }); }
  // 기능 : 검증 후 최초 의도를 고정하고 실제 저장 ID를 재조회한 경우에만 성공을 알린다.
  async function submit() {
    if (composing.current || fileError || mutation.pending || projects.isFetching || projects.isError) return;
    try { if (!attempted.current) { expenseValues(draft); attempted.current = copyExpense(draft); } } catch (reason) { mutation.setError((reason as Error).message); return; }
    const input = attempted.current;
    const row = await mutation.run(async signal => { const saved = await store.createExpense(scope, input, intent, signal); const data = await store.read(scope, signal); const found = data.expenses.find(value => value.id === saved.id); if (!found) throw new Error("Saved expense could not be reloaded. Retry this request."); return found; });
    if (row) onSaved(row);
  }
  // 기능 : 취소·닫기는 메모·파일·오류와 진행 중 요청을 함께 폐기한다.
  function close() { mutation.cancel(); onClose(); }
  return { draft, change, chooseFile, removeFile, fileError, clearFileError: () => setFileError(""), noteOpen, setNoteOpen, submit, close, composing, mutation, projects, locked: attempted.current !== null };
}
