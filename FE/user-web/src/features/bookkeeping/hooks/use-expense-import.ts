import { useEffect, useRef, useState } from "react";
import { invitationAccess, usePreviewEnvironment } from "@/features/preview";
import { useBookkeepingStore } from "../data/bookkeeping-context";
import { ExpenseCsvError } from "../data/expense-import-commands";
import { csvMappingComplete, emptyCsvMapping, type CsvField, type CsvImportInput, type CsvImportReceipt, type CsvIssue, type CsvSelection } from "../model/expense-csv";
import type { LedgerExpense } from "../model/bookkeeping-types";
import { readExpenseCsv } from "../model/read-expense-csv";
import { useBookkeepingEntry } from "./use-bookkeeping-entry";
type Phase = "file" | "reading" | "mapping" | "processing" | "error" | "reading-saved" | "saved-error" | "done";
type ImportView = { phase: Phase; selection: CsvSelection | null; mapping: typeof emptyCsvMapping; error: string; issues: CsvIssue[]; receipt: CsvImportReceipt | null; savedRows: LedgerExpense[]; cycle: number };
// 기능 : 현재 방문의 파일·최신 매핑·첫 저장 의도와 확정 결과 조회를 독립된 수명으로 관리한다.
export function useExpenseImport() {
  const { state: preview } = usePreviewEnvironment(), { store, state } = useBookkeepingStore(), entry = useBookkeepingEntry();
  const [view, setView] = useState<ImportView>({ phase: "file", selection: null, mapping: { ...emptyCsvMapping }, error: "", issues: [], receipt: null, savedRows: [], cycle: 0 });
  const latest = useRef(view), cycle = view.cycle;
  const active = useRef<AbortController | null>(null), candidate = useRef<File | null>(null), intent = useRef<{ id: string; input: CsvImportInput } | null>(null), committed = useRef<CsvImportReceipt | null>(null);
  const heading = useRef<HTMLHeadingElement>(null), focusOrigin = useRef<Element | null>(null), composing = useRef(false), settling = useRef(false), compositionTicket = useRef(0);
  const scope = { actorId: preview.session!.id, workspaceId: preview.workspaceId!, revision: preview.revision };
  const canRead = !invitationAccess(preview) && state.scenario !== "denied", canWrite = canRead && preview.session?.role === "owner" && state.scenario !== "empty";
  // 기능 : 같은 입력 단계의 연속 변경은 최신 값을 사용하고 이전 단계·파일의 제어는 거부한다.
  function isCurrent() { return entry.isCurrent() && latest.current.cycle === cycle; }
  // 기능 : 렌더 전에 최신 전체 초안을 반영하고 단계·요청 전환에서 이전 제어를 폐기한다.
  function update(patch: Partial<ImportView>, transition = true) { latest.current = { ...latest.current, ...patch, cycle: latest.current.cycle + (transition ? 1 : 0) }; setView(latest.current); }
  // 기능 : 취소된 조합 예약이 다음 가져오기를 잠그지 않게 정리한다.
  function clearComposition() { compositionTicket.current++; composing.current = false; settling.current = false; }
  // 기능 : 현재 입력의 새 조합을 시작한다.
  function compositionStart() { if (!isCurrent()) return; clearComposition(); composing.current = true; }
  // 기능 : 조합 종료 직후 같은 처리 구간의 Enter·클릭 제출을 막는다.
  function compositionEnd() { if (!isCurrent() || !composing.current) return; composing.current = false; settling.current = true; const ticket = ++compositionTicket.current; queueMicrotask(function release() { if (compositionTicket.current === ticket) settling.current = false; }); }
  // 기능 : 합성 제출에도 조합 종료 보호를 적용한다.
  function compositionBlocked() { return composing.current || settling.current; }
  // 기능 : 이탈·문맥 변경에서 파일 참조와 요청을 해제하며 StrictMode 재구독을 허용한다.
  useEffect(function lifetime() { return function dispose() { active.current?.abort(); active.current = null; candidate.current = null; clearComposition(); }; }, [entry.key]);
  // 기능 : 단계·Retry 진행으로 사라진 소유 초점만 복구하고 외부 초점은 보존한다.
  useEffect(function restoreImportFocus() { const origin = focusOrigin.current; if (!origin || !entry.isCurrent()) return; if (document.activeElement === document.body || document.activeElement === origin && origin.matches(":disabled")) heading.current?.focus(); focusOrigin.current = null; }, [view.cycle, entry]);
  // 기능 : 현재 요청의 늦은 완료·오류·finally가 새 요청에 적용되는지 검사한다.
  function requestCurrent(controller: AbortController) { return entry.isCurrent() && !controller.signal.aborted && active.current === controller; }
  // 기능 : 최신 매핑을 동기 반영하고 실제 변경에서만 실패 의도를 해제한다.
  function changeMapping(field: CsvField, column: string) {
    if (!isCurrent() || !canWrite || active.current || latest.current.phase !== "mapping" || latest.current.mapping[field] === column) return;
    if (column && !latest.current.selection?.parsed.columns.some(value => value.id === column)) return;
    intent.current = null; update({ mapping: { ...latest.current.mapping, [field]: column }, error: "", issues: [] }, false);
  }
  // 기능 : 선택 취소는 유지하고 새 파일은 이전 읽기만 취소하며 저장 중 파일 교체는 거부한다.
  async function chooseFile(file?: File) {
    if (!file || !isCurrent() || !canWrite || committed.current || !["file", "reading"].includes(latest.current.phase)) return;
    active.current?.abort(); const controller = new AbortController(); active.current = controller; candidate.current = file;
    focusOrigin.current = document.activeElement; intent.current = null; update({ error: "", issues: [], receipt: null, phase: "reading" });
    try { const value = await readExpenseCsv(file, `csv-file:${crypto.randomUUID()}`, AbortSignal.any([controller.signal, entry.signal()])); if (!requestCurrent(controller)) return; update({ selection: value, mapping: { ...emptyCsvMapping }, phase: "file" }); }
    catch (reason) { if (requestCurrent(controller)) update({ error: reason instanceof Error ? reason.message : "Unable to read CSV.", phase: "file" }); }
    finally { if (active.current === controller) active.current = null; }
  }
  // 기능 : 실제 현재 파일 읽기 오류만 재시도한다.
  function retryRead() { if (!isCurrent() || latest.current.phase !== "file" || !latest.current.error || active.current) return; return chooseFile(candidate.current ?? undefined); }
  // 기능 : 명시적 취소는 현재 초안만 폐기하고 확정된 비용·영수증은 조회 복구 대상으로 유지한다.
  function clear() {
    if (!isCurrent()) return; active.current?.abort(); active.current = null; clearComposition(); focusOrigin.current = document.activeElement;
    if (committed.current) { update({ phase: "saved-error", error: "Expenses were saved locally. Read the saved result to verify them." }); return; }
    candidate.current = null; intent.current = null; update({ selection: null, mapping: { ...emptyCsvMapping }, error: "", issues: [], phase: "file" });
  }
  // 기능 : 확정 ID의 조회만 실행하며 후속 조회 오류로 저장 의도를 재실행하지 않는다.
  async function lookup(controller: AbortController, saved: CsvImportReceipt) {
    update({ error: "", phase: "reading-saved" });
    try { const result = await store.readExpenseImport(scope, saved.id, AbortSignal.any([controller.signal, entry.signal()])); if (requestCurrent(controller)) update({ receipt: result.receipt, savedRows: result.expenses, phase: "done" }); }
    catch (reason) { if (requestCurrent(controller)) update({ error: reason instanceof Error ? reason.message : "Unable to read saved expenses.", phase: "saved-error" }); }
  }
  // 기능 : 현재 확정 결과의 실패 조회만 재시도하며 이전 Retry를 차단한다.
  async function readSaved() {
    if (!isCurrent() || !canRead || !committed.current || active.current || latest.current.phase !== "saved-error") return;
    const controller = new AbortController(); active.current = controller; focusOrigin.current = document.activeElement;
    try { await lookup(controller, committed.current); } finally { if (active.current === controller) active.current = null; }
  }
  // 기능 : 첫 유효 전체 파일·매핑을 고정하고 동기 잠금으로 중복 저장을 차단한다.
  async function submit() {
    const current = latest.current;
    if (!isCurrent() || compositionBlocked() || active.current || committed.current || !canWrite || !["mapping", "error"].includes(current.phase) || !current.selection || current.error && current.phase === "mapping" || !csvMappingComplete(current.selection.parsed, current.mapping)) return;
    const request = intent.current ?? { id: `csv-import:${crypto.randomUUID()}`, input: { fileId: current.selection.id, fileName: current.selection.name, text: current.selection.text, mapping: { ...current.mapping } } }; intent.current = request;
    const controller = new AbortController(); active.current = controller; focusOrigin.current = document.activeElement; update({ error: "", issues: [], phase: "processing" });
    try { const result = await store.importExpenses(scope, request.input, request.id, AbortSignal.any([controller.signal, entry.signal()])); if (!requestCurrent(controller)) return; committed.current = result; update({ receipt: result }); await lookup(controller, result); }
    catch (reason) { if (requestCurrent(controller)) update({ error: reason instanceof Error ? reason.message : "Unable to import expenses.", issues: reason instanceof ExpenseCsvError ? reason.issues : [], phase: "error" }); }
    finally { if (active.current === controller) active.current = null; }
  }
  // 기능 : 오류 수정으로 복귀하되 실제 변경 전까지 최초 실패 의도를 보존한다.
  function editMapping() { if (!isCurrent() || !canWrite || active.current || committed.current || !latest.current.selection || !["file", "error"].includes(latest.current.phase) || latest.current.phase === "file" && !!latest.current.error) return; focusOrigin.current = document.activeElement; update({ error: "", issues: [], phase: "mapping" }); }
  // 기능 : 명시적 추가 가져오기나 종류 변경에서만 완료 결과를 폐기한다.
  function newImport() { if (!isCurrent() || active.current) return; committed.current = null; candidate.current = null; intent.current = null; clearComposition(); focusOrigin.current = document.activeElement; update({ receipt: null, savedRows: [], selection: null, mapping: { ...emptyCsvMapping }, error: "", issues: [], phase: "file" }); }
  // 기능 : 종류·도움말 제어가 렌더 전 저장 잠금을 존중하도록 한다.
  function isBusy() { return active.current !== null; }
  return { ...view, scope, canRead, canWrite, heading, isCurrent, isBusy, compositionStart, compositionEnd, compositionBlocked, changeMapping, chooseFile, retryRead, clear, submit, readSaved, editMapping, newImport, startMapping: editMapping };
}
