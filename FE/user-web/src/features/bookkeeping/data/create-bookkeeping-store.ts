import { expenseImportCommands } from "./expense-import-commands";
import { bankConnectionCommands } from "./bank-connection-commands";
import { expenseExportCommands } from "./expense-export-commands";
import { incomeCommands } from "./income-commands";
import { initialIncome } from "../model/income-values";
import type { ClientStore } from "@/features/clients";
import { invitationAccess, PreviewError, type PreviewRuntime, type PreviewScope, type Scenario } from "@/features/preview";
import type { ProjectStore } from "@/features/projects";
import { bulkExpenseCommands } from "./bulk-expense-commands";
import { expenseCommands } from "./expense-commands";
import { copyExpense, initialExpense } from "../model/expense-values";
import type { InvoiceStore } from "@/features/invoices";
import { abortableDelay } from "@/lib/abortable-delay";
import { categoryValues } from "../model/bookkeeping-values";
import type { CategoryDraft, LedgerCategory, LedgerData, LedgerIncome, LedgerState } from "../model/bookkeeping-types";
import { bookkeepingSeed } from "./bookkeeping-seed";

// 기능 : 장부·입금 투영·CSV 원자 저장을 연결하고 은행 시도는 독립 메모리 경계로 구성한다.
export function createBookkeepingStore(runtime: PreviewRuntime, invoices: InvoiceStore, projects: ProjectStore, clients: ClientStore, now: () => number = Date.now) {
  const workspaces = new Map<string, LedgerData>(); const listeners = new Set<() => void>();
  const attempts = new Map<string, { input: CategoryDraft; result?: LedgerCategory }>(); const settings = new Map<string, { value: boolean; saved: boolean }>();
  let state: LedgerState = { version: 0, contextRevision: 0, scenario: "normal" }; let generation = 0; let sequence = 0; let failed = false; let previous = runtime.getSnapshot();
  // 기능 : 장부 표본만 작업공간에 지연 초기화한다.
  function data(id: string) { let value = workspaces.get(id); if (!value) { value = bookkeepingSeed(id); workspaces.set(id, value); } return value; }
  // 기능 : 저장 또는 연결된 입금 변경을 모든 장부 소비 화면에 알린다.
  function publish() { state = { ...state, version: state.version + 1 }; listeners.forEach(listener => listener()); }
  // 기능 : 쓰기는 소유자로 제한하고 변경된 문맥의 늦은 요청을 차단한다.
  function assertScope(scope: PreviewScope, write = false) {
    const current = runtime.getSnapshot();
    if (current.revision !== scope.revision || current.workspaceId !== scope.workspaceId || current.session?.id !== scope.actorId) throw new DOMException("Bookkeeping scope changed", "AbortError");
    if (state.scenario === "denied" || invitationAccess(current)) throw new PreviewError("denied", "Bookkeeping is unavailable in this access scenario.");
    if (write && current.session.role !== "owner") throw new PreviewError("denied", "Only the workspace owner can change bookkeeping in this preview.");
    if (write && state.scenario === "empty") throw new Error("Choose normal before saving outside the empty preview.");
  }
  // 기능 : 지연 전후의 취소·권한·시나리오를 확인한다.
  async function wait(scope: PreviewScope, signal: AbortSignal, write = false) { assertScope(scope, write); const expected = generation; await abortableDelay(state.scenario === "slow" ? 1500 : 120, signal); signal.throwIfAborted(); assertScope(scope, write); if (generation !== expected) throw new DOMException("Bookkeeping request replaced", "AbortError"); }
  // 기능 : 첫 저장 실패는 원본을 변경하지 않고 재시도를 허용한다.
  function failWrite() { if (state.scenario === "write-error" && !failed) { failed = true; throw new Error("Unable to save. Your original inputs are preserved. Please retry."); } }
  // 기능 : 입금 ID만 한 번씩 투영하고 누적 Paid를 중복 집계하거나 미수록 세전·세후 정보를 만들지 않는다.
  async function read(scope: PreviewScope, signal: AbortSignal): Promise<LedgerData> {
    const expected = generation; await wait(scope, signal);
    if (state.scenario === "read-error" && !failed) { failed = true; throw new PreviewError("read", "Unable to load bookkeeping. Please retry."); }
    if (state.scenario === "empty") return { categories: [], expenses: [], incomes: [], includePersonal: true };
    const source = await invoices.read(scope, signal); signal.throwIfAborted(); assertScope(scope);
    if (generation !== expected) throw new DOMException("Bookkeeping query replaced", "AbortError");
    const receipts = new Map<string, LedgerIncome>();
    for (const document of source.documents) for (const receipt of document.receipts) {
      if (receipt.workspaceId !== scope.workspaceId || receipt.invoiceId !== document.id) continue;
      receipts.set(receipt.id, { id: `${scope.workspaceId}:ledger-receipt:${receipt.id}`, workspaceId: scope.workspaceId, name: `Invoice ${document.number}`, amountMinor: receipt.amountMinor, currency: receipt.currency, day: receipt.day, tax: null, source: "invoice", invoiceId: document.id, receiptId: receipt.id, clientId: receipt.clientId, projectId: receipt.projectId });
    }
    const original = data(scope.workspaceId); const result: LedgerData = structuredClone({ ...original, expenses: [] }); result.expenses = original.expenses.map(copyExpense); result.incomes.push(...receipts.values()); return result;
  }
  // 기능 : 첫 유효 입력과 요청 ID를 고정하여 실패·중복 제출에 같은 분류 결과를 반환한다.
  async function createCategory(scope: PreviewScope, input: CategoryDraft, intent: string, signal: AbortSignal) {
    assertScope(scope, true); const values = categoryValues(input); const key = `${scope.workspaceId}:${scope.actorId}:${intent}`;
    let attempt = attempts.get(key); if (!attempt) { attempt = { input: values }; attempts.set(key, attempt); }
    await wait(scope, signal, true); if (attempt.result) return { ...attempt.result }; failWrite();
    const row: LedgerCategory = { ...attempt.input, id: `${scope.workspaceId}:ledger-category-created-${++sequence}`, workspaceId: scope.workspaceId, locked: false, group: "OTHER EXPENSES" };
    data(scope.workspaceId).categories.push(row); attempt.result = row; publish(); return { ...row };
  }
  // 기능 : 개인 비용 표시 설정만 저장하고 거래 자체의 분류·금액을 보존한다.
  async function setIncludePersonal(scope: PreviewScope, value: boolean, intent: string, signal: AbortSignal) {
    assertScope(scope, true); const key = `${scope.workspaceId}:${scope.actorId}:${intent}`;
    if (!settings.has(key)) settings.set(key, { value, saved: false }); await wait(scope, signal, true);
    const attempt = settings.get(key)!; if (attempt.saved) return attempt.value; failWrite();
    data(scope.workspaceId).includePersonal = attempt.value; attempt.saved = true; publish(); return attempt.value;
  }
  // 기능 : 저장 ID를 거래 도메인 안에서만 증가시킨다.
  function nextId() { return ++sequence; }
  const imports = expenseImportCommands({ data, assertScope, wait, failWrite, publish, nextId, read });
  const incomes = incomeCommands({ data, assertScope, wait, failWrite, publish, nextId });
  const bulk = bulkExpenseCommands({ data, assertScope, wait, failWrite, publish });
  const expenses = expenseCommands({ data, assertScope, wait, failWrite, publish, nextId }, projects);
  // 기능 : 프로젝트 조회 중 장부 시나리오가 바뀌면 이전 선택지 결과를 폐기한다.
  async function expenseProjects(scope: PreviewScope, signal: AbortSignal) { const expected = generation; const rows = await expenses.expenseProjects(scope, signal); if (expected !== generation) throw new DOMException("Expense choices replaced", "AbortError"); return rows; }
  // 기능 : 필터용 고객·프로젝트 선택지를 공개 읽기 경계에서 가져오고 변경된 접근 범위는 폐기한다.
  async function expenseChoices(scope: PreviewScope, signal: AbortSignal) { const expected = generation; await wait(scope, signal); const [clientData, projectData] = await Promise.all([clients.read(scope, signal), projects.read(scope, signal)]); signal.throwIfAborted(); assertScope(scope); if (expected !== generation) throw new DOMException("Filter choices replaced", "AbortError"); return { clients: clientData.clients.map(row => ({ id: row.id, name: row.displayName })), projects: projectData.map(row => ({ id: row.id, name: row.name, clientId: row.clientId })) }; }
  // 기능 : 빠른 기간 선택이 사용하는 검증 가능한 시계를 제공한다.
  function currentTime() { return now(); }
  // 기능 : 은행 시도는 빈 장부와 독립적으로 허용하되 소유자 권한을 재확인한다.
  function assertBankOwner(scope: PreviewScope) { assertScope(scope); if (runtime.getSnapshot().session?.role !== "owner") throw new PreviewError("denied", "Only the workspace owner can continue a bank connection in this preview."); }
  // 기능 : 은행 장애 주입은 장부 저장 장애와 독립적인 상태를 읽는다.
  function bankScenario() { return state.scenario; }
  const bank = bankConnectionCommands({ assertOwner: assertBankOwner, wait, scenario: bankScenario });
  const exports = expenseExportCommands({ assertScope, read, expenseChoices, wait, failWrite, currentTime });
  // 기능 : 신규 입력의 날짜만 주입된 UTC 시계로 초기화한다.
  function initialIncomeDraft() { return initialIncome(now()); }
  // 기능 : 신규 비용 날짜만 검증 가능한 UTC 시계로 초기화한다.
  function initialExpenseDraft() { return initialExpense(now()); }
  // 기능 : 같은 시나리오 재선택도 요청 문맥을 교체하고 기존 장부 거래는 유지한다.
  function setScenario(scenario: Scenario) { bank.invalidate(); generation++; failed = false; state = { ...state, scenario, contextRevision: state.contextRevision + 1 }; publish(); }
  // 기능 : 문맥 교체는 진행 시도를 취소하고 Reset에서만 장부·은행·CSV 요청 메모리를 비운다.
  function onScope() { const next = runtime.getSnapshot(); bank.invalidate(); generation++; failed = false; if (next.resetGeneration !== previous.resetGeneration) { workspaces.clear(); attempts.clear(); settings.clear(); expenses.reset(); bulk.reset(); incomes.reset(); exports.reset(); bank.reset(); imports.reset(); sequence = 0; } previous = next; state = { ...state, scenario: "normal", contextRevision: state.contextRevision + 1 }; publish(); }
  // 기능 : 실행 문맥과 청구서 변경 구독을 앱 수명에 연결한다.
  function connect() { previous = runtime.getSnapshot(); const stopRuntime = runtime.subscribe(onScope); const stopInvoices = invoices.subscribe(publish); const stopProjects = projects.subscribe(publish); const stopClients = clients.subscribe(publish); return function disconnect() { stopRuntime(); stopInvoices(); stopProjects(); stopClients(); }; }
  // 기능 : 구독을 등록하고 정리 함수를 제공한다.
  function subscribe(listener: () => void) { listeners.add(listener); return function unsubscribe() { listeners.delete(listener); }; }
  // 기능 : 안정된 버전 snapshot을 반환한다.
  function getSnapshot() { return state; }
  return { importExpenses: imports.importExpenses, readExpenseImport: imports.readExpenseImport, readBankStatus: bank.readBankStatus, continueBank: bank.continueBank, cancelBank: bank.cancelBank, prepareExpenseExport: exports.prepareExpenseExport, readExpenseExport: exports.readExpenseExport, createIncome: incomes.createIncome, deleteIncome: incomes.deleteIncome, initialIncomeDraft, connect, subscribe, getSnapshot, read, createCategory, setIncludePersonal, setScenario, bulkExpenses: bulk.bulkExpenses, initialExpenseDraft, createExpense: expenses.createExpense, expenseProjects, expenseChoices, currentTime };
}
export type BookkeepingStore = ReturnType<typeof createBookkeepingStore>;
