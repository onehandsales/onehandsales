import { invitationAccess, PreviewError, type PreviewRuntime, type PreviewScope, type Scenario } from "@/features/preview";
import type { ProjectStore } from "@/features/projects";
import type { ClientStore } from "@/features/clients";
import { abortableDelay } from "@/lib/abortable-delay";
import type { InvoiceData, InvoiceDefaults, InvoicePresentation, InvoiceState, InvoiceStore, SavedSetting } from "../model/invoice-types";
import { validateInvoiceDefaults, validateInvoicePresentation } from "../model/invoice-values";
import { invoiceSeed } from "./invoice-seed";

// 기능 : 청구서 표본·새 문서 기본값·표시 설정을 기존 업무 원본과 분리한 메모리에서 관리한다.
export function createInvoiceStore(runtime: PreviewRuntime, projects: ProjectStore, clients: ClientStore): InvoiceStore {
  const workspaces = new Map<string, InvoiceData>(); const listeners = new Set<() => void>(); const intents = new Map<string, SavedSetting<InvoiceDefaults | InvoicePresentation>>();
  let state: InvoiceState = { version: 0, scenario: "normal", sample: "initial" }; let generation = 0; let failed = false; let previous = runtime.getSnapshot();
  // 기능 : workspace 설정은 표본 전환과 무관하게 한 번만 초기화한다.
  function data(id: string) { let value = workspaces.get(id); if (!value) { value = invoiceSeed(id, "initial"); workspaces.set(id, value); } return value; }
  // 기능 : 외부 구독자에게 새로운 버전을 제공한다.
  function publish() { state = { ...state, version: state.version + 1 }; listeners.forEach(listener => listener()); }
  // 기능 : 요청 문맥·초대 제한·쓰기 권한을 저장소에서도 확인한다.
  function assertScope(scope: PreviewScope, write = false) {
    const current = runtime.getSnapshot();
    if (current.revision !== scope.revision || current.session?.id !== scope.actorId || current.workspaceId !== scope.workspaceId) throw new DOMException("Invoice scope changed", "AbortError");
    if (state.scenario === "denied" || invitationAccess(current)) throw new PreviewError("denied", "Invoices are unavailable in this access scenario.");
    if (write && current.session.role !== "owner") throw new Error("Only the workspace owner can change invoice settings in this preview.");
  }
  // 기능 : 지연 중 취소·권한·workspace·시나리오 변경을 뒤늦은 쓰기보다 먼저 반영한다.
  async function wait(scope: PreviewScope, signal: AbortSignal, write = false) { assertScope(scope, write); const expected = generation; await abortableDelay(state.scenario === "slow" ? 1500 : 120, signal); signal.throwIfAborted(); assertScope(scope, write); if (expected !== generation) throw new DOMException("Invoice request replaced", "AbortError"); }
  // 기능 : 실패 시 기존 설정을 그대로 두고 같은 입력 재시도를 허용한다.
  function failWrite() { if (state.scenario === "write-error" && !failed) { failed = true; throw new Error("Unable to save. Your inputs are preserved. Please try again."); } }
  // 기능 : 저장 설정과 선택한 수록 표본을 조회하며 고객·프로젝트 관계는 기존 ID로 확인한다.
  async function read(scope: PreviewScope, signal: AbortSignal) {
    await wait(scope, signal); if (state.scenario === "read-error" && !failed) { failed = true; throw new PreviewError("read", "Unable to load invoices. Please try again."); }
    const value = structuredClone(data(scope.workspaceId)); const seed = invoiceSeed(scope.workspaceId, state.sample);
    // 기능 : 표시 이름만 기존 관계 ID로 읽으며 원시 금액과 원래 ID는 보존한다.
    value.invoices = state.scenario === "empty" ? [] : seed.invoices.map(function resolve(row) {
      const project = projects.current(scope, row.projectId); const client = clients.client(scope.workspaceId, row.clientId);
      return { ...row, projectName: project?.clientId === row.clientId ? project.name : row.projectName, clientName: client?.displayName ?? row.clientName };
    }); return value;
  }
  // 기능 : 기본값만 명시적으로 저장하고 중복 의도는 최초 저장 결과를 반환한다.
  async function saveDefaults(scope: PreviewScope, input: SavedSetting<InvoiceDefaults>, intent: string, signal: AbortSignal) {
    const values = validateInvoiceDefaults({ ...input.values }); await wait(scope, signal, true); const key = `${scope.workspaceId}:${scope.actorId}:defaults:${intent}`; const replay = intents.get(key); if (replay) return structuredClone(replay) as SavedSetting<InvoiceDefaults>;
    const current = data(scope.workspaceId).defaults; if (input.id !== current.id || input.workspaceId !== scope.workspaceId || input.revision !== current.revision) throw new Error("Invoice defaults changed. Close and reopen before saving.");
    failWrite(); const saved = { ...current, revision: current.revision + 1, values }; data(scope.workspaceId).defaults = saved; intents.set(key, saved); publish(); return structuredClone(saved);
  }
  // 기능 : 표시 설정만 저장하고 문서 원시 금액·입금·기본값은 변경하지 않는다.
  async function savePresentation(scope: PreviewScope, input: SavedSetting<InvoicePresentation>, intent: string, signal: AbortSignal) {
    const values = validateInvoicePresentation({ ...input.values }); await wait(scope, signal, true); const key = `${scope.workspaceId}:${scope.actorId}:presentation:${intent}`; const replay = intents.get(key); if (replay) return structuredClone(replay) as SavedSetting<InvoicePresentation>;
    const current = data(scope.workspaceId).presentation; if (input.id !== current.id || input.workspaceId !== scope.workspaceId || input.revision !== current.revision) throw new Error("Invoice settings changed. Close and reopen before saving.");
    failWrite(); const saved = { ...current, revision: current.revision + 1, values }; data(scope.workspaceId).presentation = saved; intents.set(key, saved); publish(); return structuredClone(saved);
  }
  // 기능 : G57의 새 문서가 소비할 기본값을 독립 snapshot으로 읽되 문서는 생성하지 않는다.
  function documentDefaults(scope: PreviewScope) { assertScope(scope); const source = data(scope.workspaceId).defaults; const value = source.values; return { sourceId: source.id, sourceRevision: source.revision, workspaceId: source.workspaceId, lateFee: value.lateFee === "" ? null : Number(value.lateFee), taxRate: value.taxRate === "" ? null : Number(value.taxRate), dueDays: value.dueDays === "" ? 30 : Number(value.dueDays), clientPaysFees: value.clientPaysFees, taxId: value.taxId, note: value.note }; }
  // 기능 : 장애 시나리오는 설정값을 보존하며 이전 요청과 성공 안내를 무효화한다.
  function setScenario(scenario: Scenario) { generation++; failed = false; state = { ...state, scenario }; publish(); }
  // 기능 : 서로 다른 수록 목록은 명시적 비교 표본으로만 전환한다.
  function setSample(sample: InvoiceState["sample"]) { generation++; state = { ...state, sample }; publish(); }
  // 기능 : 일반 문맥 이동은 메모리를 보존하고 Reset에서만 초기화한다.
  function onScope() { const next = runtime.getSnapshot(); generation++; failed = false; if (next.resetGeneration !== previous.resetGeneration) { workspaces.clear(); intents.clear(); } previous = next; state = { ...state, scenario: "normal", sample: "initial" }; publish(); }
  // 기능 : 앱 공급자 수명에 문맥 구독을 연결한다.
  function connect() { previous = runtime.getSnapshot(); return runtime.subscribe(onScope); }
  // 기능 : 안정된 구독 snapshot을 반환한다.
  function getSnapshot() { return state; }
  // 기능 : 구독 등록과 해제를 제공한다.
  function subscribe(listener: () => void) { listeners.add(listener); return function unsubscribe() { listeners.delete(listener); }; }
  return { connect, getSnapshot, subscribe, setScenario, setSample, read, saveDefaults, savePresentation, documentDefaults };
}
