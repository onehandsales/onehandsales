import { invitationAccess, type PreviewRuntime, type PreviewScope } from "@/features/preview";
import { eventTypePath, type SchedulingStore } from "@/features/scheduling";
import { abortableDelay } from "@/lib/abortable-delay";
import type { ProposalStore } from "../model/proposal-types";
import { automationIssue, type AutomationInput, type AutomationScenario, type AutomationSettings, type ProposalAutomation } from "../model/proposal-automation";

// 기능 : 문서 한정 규칙·기본 설정을 보관하고 제안서/예약 저장소는 읽기 참조로만 소비한다.
export function createProposalAutomationStore(runtime: PreviewRuntime, proposals: Pick<ProposalStore, "current" | "subscribe" | "getSnapshot">, scheduling: Pick<SchedulingStore, "current" | "read" | "subscribe" | "getSnapshot">, now: () => number = Date.now) {
  const documents = new Map<string, AutomationSettings>();
  const intents = new Map<string, { fingerprint: string; result?: ProposalAutomation | AutomationSettings }>();
  const listeners = new Set<() => void>();
  let state = { version: 0, accessRevision: 0, scenario: "normal" as AutomationScenario };
  let referenceContexts = [proposals.getSnapshot().contextRevision, scheduling.getSnapshot().contextRevision];
  let previous = runtime.getSnapshot(); let generation = 0; let sequence = 0; let failed = false;
  // 기능 : 참조 변경도 조회 구독자에게 알리되 저장된 규칙 값은 소급 수정하지 않는다.
  function publish() { state = { ...state, version: state.version + 1 }; listeners.forEach(listener => listener()); }
  // 기능 : 현재 계정·문서·작업공간·보관 및 owner 권한을 저장소에서 재검사한다.
  function target(scope: PreviewScope, id: string, writing = false) {
    const current = runtime.getSnapshot();
    if (current.revision !== scope.revision || current.session?.id !== scope.actorId || current.workspaceId !== scope.workspaceId) throw new DOMException("Automation scope changed", "AbortError");
    if (state.scenario === "denied" || invitationAccess(current)) throw new Error("Automation access denied.");
    const row = proposals.current(scope, id);
    if (!row || row.workspaceId !== scope.workspaceId) throw new Error("Proposal unavailable.");
    if (writing && (current.session.role !== "owner" || row.archivedAt !== null)) throw new Error("Only the owner can change automation on an unarchived proposal.");
    if (writing && state.scenario === "empty") throw new Error("Choose normal before saving outside the empty preview.");
    return row;
  }
  // 기능 : 미설정 문서는 기본 체크값만 반환하며 조회로 저장 객체를 생성하지 않는다.
  function current(scope: PreviewScope, id: string): AutomationSettings {
    target(scope, id); return structuredClone(documents.get(id) ?? { reminder: true, revision: 0, rules: [] });
  }
  // 기능 : 실제 유형 삭제 기능 없이 선언된 목 참조 오류를 재현한다.
  function event(scope: PreviewScope, id: string) {
    const row = scheduling.current(scope, id);
    return row && row.workspaceId === scope.workspaceId && state.scenario !== "unavailable-event" ? row : null;
  }
  // 기능 : 요청 시작·종료와 의존 저장소 시나리오 변경 사이의 늦은 결과를 폐기한다.
  async function wait(scope: PreviewScope, id: string, signal: AbortSignal, writing = false) {
    target(scope, id, writing); const expected = generation;
    const contexts = [proposals.getSnapshot().contextRevision, scheduling.getSnapshot().contextRevision];
    await abortableDelay(state.scenario === "slow" ? 1500 : 150, signal); signal.throwIfAborted(); target(scope, id, writing);
    if (generation !== expected || contexts[0] !== proposals.getSnapshot().contextRevision || contexts[1] !== scheduling.getSnapshot().contextRevision) throw new DOMException("Automation request replaced", "AbortError");
  }
  // 기능 : 규칙과 현재 예약 유형·링크를 같은 문서 범위에서 재조회한다.
  async function read(scope: PreviewScope, id: string, signal: AbortSignal) {
    await wait(scope, id, signal); const expected = generation;
    if (state.scenario === "read-error" && !failed) { failed = true; throw new Error("Unable to load automations. Please retry."); }
    const options = await scheduling.read(scope, signal); signal.throwIfAborted(); target(scope, id);
    if (generation !== expected) throw new DOMException("Automation request replaced", "AbortError");
    const readOnly = target(scope, id).archivedAt !== null;
    if (state.scenario === "empty") return { settings: { reminder: true, revision: 0, rules: [] } as AutomationSettings, events: [], readOnly: true };
    return { settings: current(scope, id), events: options.eventTypes.map(row => ({ id: row.id, name: row.draft.name, path: eventTypePath(row), available: !!event(scope, row.id) })), readOnly };
  }
  // 기능 : 실패 전 의도를 잠가 재시도에 다른 대상이나 변경된 입력이 섞이지 않게 한다.
  function intent(scope: PreviewScope, submission: string, value: unknown) {
    if (!submission) throw new Error("A save intent is required.");
    const key = JSON.stringify([scope.workspaceId, scope.actorId, submission]); const fingerprint = JSON.stringify(value);
    const prior = intents.get(key);
    if (prior && prior.fingerprint !== fingerprint) throw new Error("This retry belongs to the original inputs. Start a new save intent to change them.");
    const record = prior ?? { fingerprint }; intents.set(key, record); return record;
  }
  // 기능 : 한 번의 목 저장 실패는 저장값을 변경하지 않고 같은 의도 재시도를 허용한다.
  function failWrite() { if (state.scenario === "write-error" && !failed) { failed = true; throw new Error("Unable to save automation. Original inputs are preserved for retry."); } }
  // 기능 : 하위 저장은 독립 규칙 ID를 한 번만 생성하고 수락·발송·예약을 실행하지 않는다.
  async function create(scope: PreviewScope, id: string, input: AutomationInput, submission: string, signal: AbortSignal) {
    const draft = { ...input }; target(scope, id, true); const issue = automationIssue(draft); if (issue) throw new Error(issue);
    const receipt = intent(scope, submission, ["rule", id, draft]); await wait(scope, id, signal, true);
    if (receipt.result) return structuredClone(receipt.result as ProposalAutomation);
    const proposal = target(scope, id, true); if (!event(scope, draft.eventTypeId)) throw new Error("This event type is unavailable in this workspace.");
    failWrite(); const settings = current(scope, id);
    const rule: ProposalAutomation = { ...draft, id: `${scope.workspaceId}:proposal-automation-${++sequence}`, proposalId: id, workspaceId: scope.workspaceId, clientId: proposal.clientId, projectId: proposal.projectId, createdAt: now(), state: "configured-local-only" };
    settings.rules.push(rule); settings.revision++; documents.set(id, settings); receipt.result = structuredClone(rule); publish(); return structuredClone(rule);
  }
  // 기능 : 상위 저장은 기본 리마인더 설정만 변경하고 하위에서 저장한 규칙을 보존한다.
  async function saveReminder(scope: PreviewScope, id: string, revision: number, reminder: boolean, submission: string, signal: AbortSignal) {
    target(scope, id, true); if (typeof reminder !== "boolean") throw new Error("Choose a reminder setting.");
    const receipt = intent(scope, submission, ["reminder", id, revision, reminder]); await wait(scope, id, signal, true);
    if (receipt.result) return structuredClone(receipt.result as AutomationSettings);
    const settings = current(scope, id); if (settings.revision !== revision) throw new Error("Automation settings changed. Close and reopen before saving.");
    failWrite(); settings.reminder = reminder; settings.revision++; documents.set(id, settings); receipt.result = structuredClone(settings); publish(); return structuredClone(settings);
  }
  // 기능 : 시나리오 변경에서 요청만 무효화하고 저장한 규칙은 유지한다.
  function setScenario(scenario: AutomationScenario) { generation++; failed = false; state = { ...state, scenario, accessRevision: state.accessRevision + 1 }; publish(); }
  // 기능 : 같은 앱 이동·로그아웃은 보존하고 명시적 Reset에서만 규칙을 비운다.
  function onScope() { const next = runtime.getSnapshot(); generation++; failed = false; state = { ...state, scenario: "normal" }; if (next.resetGeneration !== previous.resetGeneration) { documents.clear(); intents.clear(); sequence = 0; } previous = next; publish(); }
  // 기능 : 참조 저장소 권한/시나리오 변경은 이전 화면 초안과 요청까지 무효화한다.
  function onReference() {
    const next = [proposals.getSnapshot().contextRevision, scheduling.getSnapshot().contextRevision];
    if (next.some((value, index) => value !== referenceContexts[index])) { generation++; state = { ...state, accessRevision: state.accessRevision + 1 }; }
    referenceContexts = next; publish();
  }
  // 기능 : 앱 수명 동안 실행 문맥 및 읽기 참조의 변경을 구독한다.
  function connect() { previous = runtime.getSnapshot(); const stops = [runtime.subscribe(onScope), proposals.subscribe(onReference), scheduling.subscribe(onReference)]; return function cleanup() { stops.forEach(stop => stop()); }; }
  // 기능 : 안정된 조회 키를 제공한다.
  function getSnapshot() { return state; }
  // 기능 : 규칙 변경 구독자를 등록하고 해제한다.
  function subscribe(listener: () => void) { listeners.add(listener); return function cleanup() { listeners.delete(listener); }; }
  return { connect, getSnapshot, subscribe, setScenario, read, current, create, saveReminder };
}
export type ProposalAutomationStore = ReturnType<typeof createProposalAutomationStore>;
