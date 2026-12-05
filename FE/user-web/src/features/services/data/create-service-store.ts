import { invitationAccess, PreviewError } from "@/features/preview";
import type { PreviewRuntime, PreviewScope, Scenario } from "@/features/preview";
import { abortableDelay } from "@/lib/abortable-delay";
import { serviceValues } from "../model/service-values";
import type { Service, ServiceDraft, ServiceLibrary, ServiceState, ServiceStore } from "../model/service-types";
import { serviceSeed, serviceTemplates } from "./service-seed";

// 기능 : 서비스 복사·편집·삭제를 workspace별 메모리 원본과 제출 의도에 한정한다.
export function createServiceStore(runtime: PreviewRuntime): ServiceStore {
  const libraries = new Map<string, ServiceLibrary>(); const submissions = new Map<string, string>(); const listeners = new Set<() => void>();
  let sequence = 0; let generation = 0; let failed = false; let previous = runtime.getSnapshot(); let state: ServiceState = { version: 0, contextRevision: 0, scenario: "normal" };
  // 기능 : 기존 업무 저장소를 건드리지 않고 서비스 전용 seed를 지연 생성한다.
  function library(id: string) { let value = libraries.get(id); if (!value) { value = serviceSeed(id); libraries.set(id, value); } return value; }
  // 기능 : 변경 버전을 구독자에게 알린다.
  function publish() { state = { ...state, version: state.version + 1 }; listeners.forEach(listener => listener()); }
  // 기능 : 다른 계정·workspace·초대 제한·소유자 외 변경을 거부한다.
  function assertScope(scope: PreviewScope, writing = false) {
    const current = runtime.getSnapshot();
    if (current.revision !== scope.revision || current.session?.id !== scope.actorId || current.workspaceId !== scope.workspaceId) throw new DOMException("Service scope changed", "AbortError");
    if (state.scenario === "denied" || invitationAccess(current)) throw new PreviewError("denied", "Services are unavailable in this access scenario.");
    if (writing && current.session.role !== "owner") throw new Error("Only the workspace owner can change services in this preview.");
    if (writing && state.scenario === "empty") throw new Error("Choose normal before saving outside the empty preview.");
  }
  // 기능 : 지연 뒤에도 문맥·취소를 재검증하여 늦은 저장을 차단한다.
  async function wait(scope: PreviewScope, signal: AbortSignal, writing = false) { assertScope(scope, writing); const expected = generation; await abortableDelay(state.scenario === "slow" ? 1500 : 150, signal); signal.throwIfAborted(); assertScope(scope, writing); if (expected !== generation) throw new DOMException("Service request replaced", "AbortError"); }
  // 기능 : 원본을 수정하기 전 한 번 실패하여 같은 제출 의도로 재시도한다.
  function failWrite() { if (state.scenario === "write-error" && !failed) { failed = true; throw new Error("Unable to save the service. Your inputs are preserved. Please try again."); } }
  // 기능 : 저장 ID를 현재 workspace 원본에서 복사하여 조회한다.
  function current(scope: PreviewScope, id: string) { assertScope(scope); const row = library(scope.workspaceId).services.find(row => row.id === id); return row && state.scenario !== "empty" ? { ...row } : null; }
  // 기능 : 저장 데이터·빈 표본·조회 실패를 각각 구분한다.
  async function read(scope: PreviewScope, signal: AbortSignal) { await wait(scope, signal); if (state.scenario === "read-error" && !failed) { failed = true; throw new PreviewError("read", "Unable to load services. Please try again."); } const data = library(scope.workspaceId); return { services: state.scenario === "empty" ? [] : data.services.map(row => ({ ...row })), categories: state.scenario === "empty" ? [] : data.categories.map(row => ({ ...row })) }; }
  // 기능 : 같은 제출의 생성 ID를 반환하되 삭제된 결과를 부활시키지 않는다.
  function replay(scope: PreviewScope, key: string) { const id = submissions.get(key); if (!id) return null; const row = current(scope, id); if (!row) throw new Error("This saved service is unavailable. Start a new addition."); return row; }
  // 기능 : 서비스 필드만 저장하고 기존 복사본의 값과 카테고리 원본은 유지한다.
  async function save(scope: PreviewScope, id: string | null, revision: number, input: ServiceDraft, submission: string, signal: AbortSignal) {
    const values = serviceValues({ ...input }); await wait(scope, signal, true); const key = `${scope.workspaceId}:${scope.actorId}:save:${id ?? "new"}:${submission}`; const prior = replay(scope, key); if (prior) return prior;
    const data = library(scope.workspaceId); const existing = id ? current(scope, id) : null;
    if (id && (!existing || existing.revision !== revision)) throw new Error("The service changed or was removed. Reopen it before saving.");
    if (values.categoryId && !data.categories.some(row => row.id === values.categoryId)) throw new Error("Choose a category from this workspace.");
    failWrite(); const row: Service = { ...values, id: id ?? `${scope.workspaceId}:service-created-${++sequence}`, workspaceId: scope.workspaceId, revision: existing ? existing.revision + 1 : 0, templateId: existing?.templateId ?? null };
    data.services = existing ? data.services.map(item => item.id === row.id ? row : item) : [...data.services, row]; submissions.set(key, row.id); publish(); return { ...row };
  }
  // 기능 : 템플릿·업종·분류 ID를 구분하고 한 번의 복사에서만 분류와 서비스를 함께 저장한다.
  async function copy(scope: PreviewScope, templateId: string, submission: string, signal: AbortSignal) {
    const template = serviceTemplates().find(row => row.id === templateId); if (!template) throw new Error("This service template is unavailable.");
    await wait(scope, signal, true); const key = `${scope.workspaceId}:${scope.actorId}:copy:${submission}`; const prior = replay(scope, key); if (prior) return prior;
    failWrite(); const data = library(scope.workspaceId); let category = data.categories.find(row => row.sourceCategoryId === template.category.sourceCategoryId);
    if (!category) { category = { ...template.category, id: `${scope.workspaceId}:service-category-created-${++sequence}` }; data.categories.push(category); }
    const row: Service = { id: `${scope.workspaceId}:service-created-${++sequence}`, workspaceId: scope.workspaceId, revision: 0, templateId, name: template.name, description: template.description, priceMinor: template.priceMinor, currency: template.currency, unit: template.unit, categoryId: category.id };
    data.services.push(row); submissions.set(key, row.id); publish(); return { ...row };
  }
  // 기능 : 확인한 서비스만 삭제하고 성공한 같은 의도의 재실행을 무해하게 처리한다.
  async function remove(scope: PreviewScope, id: string, revision: number, submission: string, signal: AbortSignal) {
    await wait(scope, signal, true); const key = `${scope.workspaceId}:${scope.actorId}:delete:${id}:${submission}`; if (submissions.has(key)) return;
    const existing = current(scope, id); if (!existing || existing.revision !== revision) throw new Error("The service changed or was removed. Reopen it before deleting.");
    failWrite(); const data = library(scope.workspaceId); data.services = data.services.filter(row => row.id !== id); submissions.set(key, id); publish();
  }
  // 기능 : 장애 설정은 저장된 데이터와 분리한다.
  function setScenario(scenario: Scenario) { generation++; failed = false; state = { ...state, contextRevision: generation, scenario }; publish(); }
  // 기능 : 실행 문맥 이동은 요청만 무효화하고 Reset만 저장값과 제출 이력을 지운다.
  function onScope() { const next = runtime.getSnapshot(); generation++; failed = false; state = { ...state, contextRevision: generation, scenario: "normal" }; if (next.resetGeneration !== previous.resetGeneration) { libraries.clear(); submissions.clear(); sequence = 0; } previous = next; publish(); }
  // 기능 : 공급자 수명에 실행 문맥 구독을 연결한다.
  function connect() { previous = runtime.getSnapshot(); return runtime.subscribe(onScope); }
  // 기능 : 저장 버전 구독과 정리를 제공한다.
  function subscribe(listener: () => void) { listeners.add(listener); return function unsubscribe() { listeners.delete(listener); }; }
  // 기능 : 외부 구독에 안정된 snapshot을 반환한다.
  function getSnapshot() { return state; }
  // 기능 : 현재 읽기 권한으로 기존 카탈로그 표본의 독립 복사만 제공한다.
  function templates(scope: PreviewScope) { assertScope(scope); return serviceTemplates().map(row => ({ ...row, category: { ...row.category } })); }
  return { templates, connect, subscribe, getSnapshot, setScenario, read, current, save, copy, remove };
}
