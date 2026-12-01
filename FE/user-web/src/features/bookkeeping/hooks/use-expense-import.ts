import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { invitationAccess, usePreviewEnvironment } from "@/features/preview";
import { useBookkeepingStore } from "../data/bookkeeping-context";
import { ExpenseCsvError } from "../data/expense-import-commands";
import { csvMappingComplete, emptyCsvMapping, type CsvField, type CsvImportInput, type CsvImportReceipt, type CsvIssue, type CsvSelection } from "../model/expense-csv";
import { readExpenseCsv } from "../model/read-expense-csv";
type Phase = "file" | "reading" | "mapping" | "processing" | "error" | "reading-saved" | "saved-error" | "done";
// 기능 : 파일·매핑 초안과 원자 저장/재조회 상태를 분리하고 이탈·교체의 늦은 결과를 폐기한다.
export function useExpenseImport() {
  const { state: preview } = usePreviewEnvironment(), { store, state } = useBookkeepingStore();
  const [selection, setSelection] = useState<CsvSelection | null>(null), [mapping, setMapping] = useState({ ...emptyCsvMapping }), [phase, setPhase] = useState<Phase>("file");
  const [error, setError] = useState(""), [issues, setIssues] = useState<CsvIssue[]>([]), [receipt, setReceipt] = useState<CsvImportReceipt | null>(null);
  const [focusRevision, setFocusRevision] = useState(0);
  const [savedRows, setSavedRows] = useState<Awaited<ReturnType<typeof store.readExpenseImport>>["expenses"]>([]);
  const active = useRef<AbortController | null>(null), candidate = useRef<File | null>(null), intent = useRef<{ id: string; input: CsvImportInput } | null>(null), committed = useRef<CsvImportReceipt | null>(null);
  const heading = useRef<HTMLHeadingElement>(null), focusOrigin = useRef<Element | null>(null), composing = useRef(false);
  const scope = { actorId: preview.session!.id, workspaceId: preview.workspaceId!, revision: preview.revision };
  const canRead = !invitationAccess(preview) && state.scenario !== "denied", canWrite = canRead && preview.session?.role === "owner" && state.scenario !== "empty";
  const mutation = useMutation({ mutationFn: ({ input, id, signal }: { input: CsvImportInput; id: string; signal: AbortSignal }) => store.importExpenses(scope, input, id, signal), retry: false, networkMode: "always" });
  // 기능 : 이력·문맥으로 언마운트된 파일 읽기와 확정 전 저장을 중단한다.
  useEffect(() => () => { active.current?.abort(); candidate.current = null; }, []);
  // 기능 : 같은 단계의 파일 제거도 초점을 복구하되 살아 있는 조작 요소와 사용자가 옮긴 초점은 보존한다.
  useEffect(function restoreImportFocus() { const origin = focusOrigin.current; if (!origin || phase === "reading" || phase === "processing" || phase === "reading-saved") return; focusOrigin.current = null; if (document.activeElement === document.body || document.activeElement === origin && origin.matches(":disabled")) heading.current?.focus(); }, [phase, focusRevision]);
  // 기능 : 새 입력은 이전 요청·오류·성공을 분리하되 같은 열 재선택은 초안을 보존한다.
  function changeMapping(field: CsvField, column: string) { if (mapping[field] === column || active.current) return; intent.current = null; setMapping(value => ({ ...value, [field]: column })); setError(""); setIssues([]); }
  // 기능 : 새 파일을 읽되 선택 취소는 기존 파일을 유지하고 실패하면 명시적 재읽기를 제공한다.
  async function chooseFile(file?: File) {
    if (!file || !canWrite || committed.current) return;
    active.current?.abort(); const controller = new AbortController(); active.current = controller; candidate.current = file;
    focusOrigin.current = document.activeElement; intent.current = null; setError(""); setIssues([]); setReceipt(null); setPhase("reading");
    try { const value = await readExpenseCsv(file, `csv-file:${crypto.randomUUID()}`, controller.signal); if (active.current !== controller) return; setSelection(value); setMapping({ ...emptyCsvMapping }); setPhase("file"); }
    catch (reason) { if (controller.signal.aborted) return; setError(reason instanceof Error ? reason.message : "Unable to read CSV."); setPhase("file"); }
    finally { if (active.current === controller) active.current = null; }
  }
  // 기능 : 명시적 취소는 파일/매핑과 조합 상태를 폐기하고 제거된 진입점의 초점만 복구하며 확정 비용은 보존한다.
  function clear() { active.current?.abort(); active.current = null; composing.current = false; focusOrigin.current = document.activeElement; setFocusRevision(value => value + 1); if (committed.current) { setPhase("saved-error"); setError("Expenses were saved locally. Read the saved result to verify them."); return; } candidate.current = null; intent.current = null; setSelection(null); setMapping({ ...emptyCsvMapping }); setError(""); setIssues([]); setPhase("file"); }
  // 기능 : 저장된 요청 ID의 결과만 재조회하며 다시 가져오기를 실행하지 않는다.
  async function readSaved(controller = new AbortController()) {
    if (!committed.current || active.current && active.current !== controller) return;
    active.current = controller; focusOrigin.current ??= document.activeElement; setError(""); setPhase("reading-saved");
    try { const result = await store.readExpenseImport(scope, committed.current.id, controller.signal); if (active.current !== controller || controller.signal.aborted) return; setReceipt(result.receipt); setSavedRows(result.expenses); setPhase("done"); }
    catch (reason) { if (!controller.signal.aborted) { setError(reason instanceof Error ? reason.message : "Unable to read saved expenses."); setPhase("saved-error"); } }
    finally { if (active.current === controller) active.current = null; }
  }
  // 기능 : 중복 실행·IME 제출을 차단하고 최초 요청 snapshot으로 저장 후 실제 ID를 재조회한다.
  async function submit() {
    if (composing.current || active.current || committed.current || !canWrite || !selection || !csvMappingComplete(selection.parsed, mapping)) return;
    const request = intent.current ?? { id: `csv-import:${crypto.randomUUID()}`, input: { fileId: selection.id, fileName: selection.name, text: selection.text, mapping: { ...mapping } } }; intent.current = request;
    const controller = new AbortController(); active.current = controller; focusOrigin.current = document.activeElement; setError(""); setIssues([]); setPhase("processing");
    try { const result = await mutation.mutateAsync({ ...request, signal: controller.signal }); committed.current = result; if (controller.signal.aborted || active.current !== controller) return; setReceipt(result); await readSaved(controller); }
    catch (reason) { if (controller.signal.aborted || active.current !== controller) return; setError(reason instanceof Error ? reason.message : "Unable to import expenses."); setIssues(reason instanceof ExpenseCsvError ? reason.issues : []); setPhase("error"); }
    finally { if (active.current === controller) active.current = null; }
  }
  // 기능 : 오류 수정으로 돌아가되 수정 전 동일 요청 재시도의 snapshot은 보존한다.
  function editMapping() { if (active.current || committed.current) return; focusOrigin.current = document.activeElement; setError(""); setIssues([]); setPhase("mapping"); }
  // 기능 : 명시적인 추가 가져오기에서만 완료 영수증과 제출 의도를 초기화한다.
  function newImport() { committed.current = null; setReceipt(null); setSavedRows([]); clear(); }
  return { scope, phase, selection, mapping, receipt, savedRows, error, issues, canRead, canWrite, heading, composing, changeMapping, chooseFile, retryRead: () => chooseFile(candidate.current ?? undefined), clear, submit, readSaved, editMapping, newImport, startMapping: () => { if (selection && !error && !active.current && canWrite) editMapping(); } };
}
