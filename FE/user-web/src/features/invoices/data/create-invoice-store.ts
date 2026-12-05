import { invoiceReceiptAdapter } from "./invoice-receipt-adapter";
import { invoiceDeliveryAdapter } from "./invoice-delivery-adapter";
import type { InvoicePaymentStore } from "../model/payment-types";
import type { AuthStore } from "@/features/mock-auth";
import { invoiceTimeAdapter } from "./invoice-time-adapter";
import type { ServiceStore } from "@/features/services";
import { copyContent, invoiceTotals, validateInvoiceContent } from "../model/invoice-content";
import type { CompanyStore } from "@/features/company-setup";
import { copyInvoice, invoiceDue, invoiceRecurrence, validateInvoiceDetails } from "../model/invoice-document";
import { invitationAccess, PreviewError, type PreviewRuntime, type PreviewScope, type Scenario } from "@/features/preview";
import type { ProjectStore } from "@/features/projects";
import type { ClientStore } from "@/features/clients";
import { abortableDelay } from "@/lib/abortable-delay";
import type { InvoiceCreateDraft, InvoiceDocument, InvoiceDetails, InvoiceData, InvoiceDefaults, InvoicePresentation, InvoiceState, InvoiceStore, SavedSetting } from "../model/invoice-types";
import { validateInvoiceDefaults, validateInvoicePresentation } from "../model/invoice-values";
import { invoiceSeed } from "./invoice-seed";

// 기능 : 청구서 표본·새 문서 기본값·표시 설정을 기존 업무 원본과 분리한 메모리에서 관리한다.
export function createInvoiceStore(runtime: PreviewRuntime, projects: ProjectStore, clients: ClientStore, options: { payments?: InvoicePaymentStore; company?: CompanyStore; auth?: AuthStore; services?: ServiceStore; now?: () => number } = {}): InvoiceStore {
  const workspaces = new Map<string, InvoiceData>(); const listeners = new Set<() => void>(); const intents = new Map<string, SavedSetting<InvoiceDefaults | InvoicePresentation>>();
  const creations = new Map<string, { input: InvoiceCreateDraft; defaults: ReturnType<InvoiceStore["documentDefaults"]>; id?: string }>();
  const edits = new Map<string, InvoiceDocument>(); let sequence = 0;
  const now = options.now ?? Date.now;
  const delivery = invoiceDeliveryAdapter({ current: currentDocument, documents: scope => data(scope.workspaceId).documents, wait, fail: failWrite, publish, now, clients, projects, payments: options.payments, generation: () => generation });
  const receipt = invoiceReceiptAdapter({ current: currentDocument, wait, fail: failWrite, publish, now, payments: options.payments, generation: () => generation });
  const time = invoiceTimeAdapter(projects, currentDocument, wait, failWrite, () => generation);
  // 기능 : 문서 ID와 현재 범위를 확인하는 시간 어댑터의 읽기 경계를 제공한다.
  function currentDocument(scope: PreviewScope, id: string) { assertScope(scope); const row = data(scope.workspaceId).documents.find(value => value.id === id); if (!row) throw new Error("Invoice unavailable."); return row; }
  let state: InvoiceState = { contextRevision: 0, version: 0, scenario: "normal", sample: "initial" }; let generation = 0; let failed = false; let previous = runtime.getSnapshot();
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
    const source = data(scope.workspaceId); const value = { ...source, defaults: structuredClone(source.defaults), presentation: structuredClone(source.presentation), documents: source.documents.map(copyInvoice) }; const seed = invoiceSeed(scope.workspaceId, state.sample);
    // 기능 : 표시 이름만 기존 관계 ID로 읽으며 원시 금액과 원래 ID는 보존한다.
    value.invoices = state.scenario === "empty" ? [] : seed.invoices.map(function resolve(row) {
      const project = projects.current(scope, row.projectId); const client = clients.client(scope.workspaceId, row.clientId);
      return { ...row, projectName: project?.clientId === row.clientId ? project.name : row.projectName, clientName: client?.displayName ?? row.clientName };
    }); value.projectIds = projects.projects(scope.workspaceId).map(project => project.id); value.invoices.push(...value.documents.map(copyInvoice)); return value;
  }
  // 기능 : 기본값만 명시적으로 저장하고 중복 의도는 최초 저장 결과를 반환한다.
  async function saveDefaults(scope: PreviewScope, input: SavedSetting<InvoiceDefaults>, intent: string, signal: AbortSignal) {
    const captured = structuredClone(input); const values = validateInvoiceDefaults(captured.values); await wait(scope, signal, true); const key = `${scope.workspaceId}:${scope.actorId}:defaults:${intent}`; const replay = intents.get(key); if (replay) return structuredClone(replay) as SavedSetting<InvoiceDefaults>;
    const current = data(scope.workspaceId).defaults; if (captured.id !== current.id || captured.workspaceId !== scope.workspaceId || captured.revision !== current.revision) throw new Error("Invoice defaults changed. Close and reopen before saving.");
    failWrite(); const saved = { ...current, revision: current.revision + 1, values }; data(scope.workspaceId).defaults = saved; intents.set(key, saved); publish(); return structuredClone(saved);
  }
  // 기능 : 표시 설정만 저장하고 문서 원시 금액·입금·기본값은 변경하지 않는다.
  async function savePresentation(scope: PreviewScope, input: SavedSetting<InvoicePresentation>, intent: string, signal: AbortSignal) {
    const captured = structuredClone(input); const values = validateInvoicePresentation(captured.values); await wait(scope, signal, true); const key = `${scope.workspaceId}:${scope.actorId}:presentation:${intent}`; const replay = intents.get(key); if (replay) return structuredClone(replay) as SavedSetting<InvoicePresentation>;
    const current = data(scope.workspaceId).presentation; if (captured.id !== current.id || captured.workspaceId !== scope.workspaceId || captured.revision !== current.revision) throw new Error("Invoice settings changed. Close and reopen before saving.");
    failWrite(); const saved = { ...current, revision: current.revision + 1, values }; data(scope.workspaceId).presentation = saved; intents.set(key, saved); publish(); return structuredClone(saved);
  }
  // 기능 : G57의 새 문서가 소비할 기본값을 독립 snapshot으로 읽되 문서는 생성하지 않는다.
  function documentDefaults(scope: PreviewScope) { assertScope(scope); const source = data(scope.workspaceId).defaults; const value = source.values; return { sourceId: source.id, sourceRevision: source.revision, workspaceId: source.workspaceId, lateFee: value.lateFee === "" ? null : Number(value.lateFee), taxRate: value.taxRate === "" ? null : Number(value.taxRate), dueDays: value.dueDays === "" ? 30 : Number(value.dueDays), clientPaysFees: value.clientPaysFees, taxId: value.taxId, note: value.note }; }
  // 기능 : 생성 선택지를 기존 고객·프로젝트 원본에서 읽고 뒤늦은 범위 변경을 거부한다.
  async function choices(scope: PreviewScope, signal: AbortSignal) {
    await wait(scope, signal); const expected = generation;
    const [clientData, projectData] = await Promise.all([clients.read(scope, signal), projects.read(scope, signal)]);
    signal.throwIfAborted(); assertScope(scope); if (expected !== generation) throw new DOMException("Invoice choices changed", "AbortError");
    return { clients: clientData, projects: projectData };
  }
  // 기능 : 주입 시계 날짜와 현재 저장 기본값으로 아직 저장하지 않은 생성 초안을 만든다.
  function initialDraft(scope: PreviewScope): InvoiceCreateDraft {
    const defaults = documentDefaults(scope); const issued = new Date(now()).toISOString().slice(0, 10);
    return { kind: "single", clientId: `${scope.workspaceId}:client-sample`, projectId: "", interval: "2", unit: "weeks", end: "manual", until: "", issued, due: invoiceDue(issued, defaults.dueDays) };
  }
  // 기능 : 첫 제출 입력·기본값을 고정해 실패 재시도와 중복 호출에도 한 문서만 생성한다.
  async function create(scope: PreviewScope, input: InvoiceCreateDraft, intent: string, signal: AbortSignal) {
    assertScope(scope, true); const key = `${scope.workspaceId}:${scope.actorId}:${intent}`;
    invoiceRecurrence(input);
    let attempt = creations.get(key);
    if (!attempt) { attempt = { input: { ...input }, defaults: documentDefaults(scope) }; creations.set(key, attempt); }
    const captured = attempt; const selected = await choices(scope, signal); await wait(scope, signal, true);
    if (captured.id) return copyInvoice(data(scope.workspaceId).documents.find(row => row.id === captured.id)!);
    const draft = captured.input; const client = selected.clients.clients.find(row => row.id === draft.clientId);
    const project = projects.current(scope, draft.projectId);
    if (!client || client.workspaceId !== scope.workspaceId || !project || project.clientId !== client.id) throw new Error("Choose a project belonging to the selected client in this workspace.");
    const contact = selected.clients.contacts.find(row => row.id === client.defaultContactId);
    const repeat = invoiceRecurrence(draft); failWrite(); const id = `${scope.workspaceId}:invoice-created-${++sequence}`;
    const company = options.company?.company(scope.workspaceId);
    const row: InvoiceDocument = { id, workspaceId: scope.workspaceId, clientId: client.id, projectId: project.id, clientName: client.displayName, projectName: project.name, number: String(1003 + sequence), issued: draft.issued, due: draft.due, currency: "USD", totalMinor: 0, paidMinor: 0, recurring: !!repeat, revision: 0, status: "Drafted", deliveries: [], receipts: [], kind: draft.kind, repeat, defaults: { ...captured.defaults }, note: captured.defaults.note, taxId: captured.defaults.taxId, createdAt: now(), senderName: runtime.getSnapshot().session!.name, senderEmail: options.auth?.getAccount(scope.actorId)?.email ?? "", senderAddress: company?.address ? [...Object.values(company.address).filter(Boolean), company.country].join("\n") : "", companyName: options.company?.company(scope.workspaceId)?.name ?? "", recipientName: contact?.name ?? client.displayName, recipientEmail: contact?.email ?? "", branding: options.company?.snapshotDocumentBranding(scope) ?? null, content: { items: [], tax: String(captured.defaults.taxRate ?? 0), discount: "0", header: null, logo: null, hideLogo: false, attachments: [] } };
    data(scope.workspaceId).documents.push(row); captured.id = id; publish(); return copyInvoice(row);
  }
  // 기능 : 명시적 저장으로 날짜·항목·파일·문서 세율을 원자 반영하고 서비스·기본값·입금을 보존한다.
  async function updateDocument(scope: PreviewScope, id: string, revision: number, input: InvoiceDetails, intent: string, signal: AbortSignal) {
    const patch = validateInvoiceDetails({ ...input, content: input.content ? copyContent(input.content) : undefined }); await wait(scope, signal, true);
    const key = `${scope.workspaceId}:${scope.actorId}:${id}:${intent}`; const replay = edits.get(key); if (replay) return copyInvoice(replay);
    const row = data(scope.workspaceId).documents.find(item => item.id === id); if (!row) throw new Error("Invoice unavailable.");
    if (row.status !== "Drafted" || row.paidMinor > 0) throw new Error("Only unpaid drafts can be edited. Disable auto-sending before editing a scheduled invoice.");
    if (row.revision !== revision) throw new Error("Invoice changed. Cancel and reopen the editor.");
    if (row.repeat?.until && row.repeat.until < patch.issued) throw new Error("Repeat until must be on or after the issue date.");
    const content = validateInvoiceContent(patch.content ?? row.content, row.id, scope.workspaceId);
    time.validateSnapshots(content, row); failWrite(); Object.assign(row, patch, { content, totalMinor: invoiceTotals(content).total }); row.revision++; edits.set(key, copyInvoice(row)); publish(); return copyInvoice(row);
  }
  // 기능 : 서비스 조회는 원본 공개 어댑터를 통해 범위·실패·취소를 검증한다.
  async function services(scope: PreviewScope, signal: AbortSignal) { await wait(scope, signal); const expected = generation; const result = await options.services?.read(scope, signal); signal.throwIfAborted(); assertScope(scope); if (expected !== generation) throw new DOMException("Scope changed", "AbortError"); return result?.services ?? []; }
  // 기능 : 선택 시점 서비스 값을 문서 항목에 복사하고 원본 가격과 독립시킨다.
  function copyService(scope: PreviewScope, documentId: string, itemId: string, serviceId: string) {
    assertScope(scope, true); if (!data(scope.workspaceId).documents.some(row => row.id === documentId) || !itemId.startsWith(`${documentId}:item:`)) throw new Error("Invoice unavailable.");
    const service = options.services?.current(scope, serviceId); if (!service || service.workspaceId !== scope.workspaceId || service.currency !== "USD") throw new Error("Choose an available USD service from this workspace.");
    return { id: itemId, name: service.name, description: service.description, quantity: "1", price: (service.priceMinor / 100).toFixed(2), unit: service.unit, service: { id: service.id, revision: service.revision, workspaceId: service.workspaceId, currency: service.currency } };
  }
  // 기능 : 장애 시나리오는 설정값을 보존하며 이전 요청과 성공 안내를 무효화한다.
  function setScenario(scenario: Scenario) { generation++; failed = false; state = { ...state, contextRevision: generation, scenario }; publish(); }
  // 기능 : 서로 다른 수록 목록은 명시적 비교 표본으로만 전환한다.
  function setSample(sample: InvoiceState["sample"]) { generation++; state = { ...state, contextRevision: generation, sample }; publish(); }
  // 기능 : 일반 문맥 이동은 메모리를 보존하고 Reset에서만 초기화한다.
  function onScope() { const next = runtime.getSnapshot(); generation++; failed = false; if (next.resetGeneration !== previous.resetGeneration) { workspaces.clear(); intents.clear(); creations.clear(); edits.clear(); time.reset(); delivery.reset(); receipt.reset(); sequence = 0; } previous = next; state = { ...state, contextRevision: generation, scenario: "normal", sample: "initial" }; publish(); }
  // 기능 : 앱 공급자 수명에 문맥 구독을 연결한다.
  function connect() { previous = runtime.getSnapshot(); return runtime.subscribe(onScope); }
  // 기능 : 안정된 구독 snapshot을 반환한다.
  function getSnapshot() { return state; }
  // 기능 : 구독 등록과 해제를 제공한다.
  function subscribe(listener: () => void) { listeners.add(listener); return function unsubscribe() { listeners.delete(listener); }; }
  return { recordPayment: receipt.recordPayment, now, deliver: delivery.deliver, cancelSchedule: delivery.cancelSchedule, timeOptions: time.timeOptions, prepareTime: time.prepareTime, connect, getSnapshot, subscribe, setScenario, setSample, read, saveDefaults, savePresentation, documentDefaults, choices, services, copyService, initialDraft, create, updateDocument };
}
