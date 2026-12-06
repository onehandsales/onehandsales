import type { ClientStore } from "@/features/clients";
import type { ProjectStore } from "@/features/projects";
import { invitationAccess, PreviewError } from "@/features/preview";
import type { PreviewRuntime, PreviewScope, Scenario } from "@/features/preview";
import { abortableDelay } from "@/lib/abortable-delay";
import type { FormReceipt, FormSubmission, FormShare, FormShareDraft, FormContent, FormResponse, FormSettings, FormStore, FormsState, WorkspaceForm } from "../model/form-types";
import { copySubmission, submissionIssues } from "../model/form-response";
import { contentIssue } from "../model/form-editing";
import { defaultFormSettings, settingsIssue } from "../model/form-settings";
import { copyContent, copyPublished, copyForm, copyResponse, copySettings } from "../model/form-values";
import { formTemplates } from "./form-templates";
import { recordedFormSample } from "./form-samples";

// 기능 : 폼·설정·게시본·응답을 작업공간별 메모리에 소유하고 접근 권한과 변경 재시도를 통제한다.
export function createFormStore(runtime: PreviewRuntime, clients: ClientStore, projects: ProjectStore, now: () => number = Date.now): FormStore {
  const listeners = new Set<() => void>(); const workspaces = new Map<string, WorkspaceForm[]>();
  const receipts = new Map<string, FormReceipt>();
  const shares = new Map<string, FormShare[]>(); const shareDrafts = new Map<string, FormShareDraft>(); const sentIntents = new Map<string, FormShare>();
  const responses = new Map<string, FormResponse[]>();
  const selections = new Map<string, string | null>();
  const intents = new Map<string, { templateId: string | null; id: string }>();
  const settingsInputs = new Map<string, {settings: FormSettings; revision: number}>();
  const publicationInputs = new Map<string, {revision: number; settingsRevision: number}>();
  const contentInputs = new Map<string, {content: FormContent; revision: number}>();
  const saveTargets = new Map<string, string>(); const savedIntents = new Set<string>();
  let previous = runtime.getSnapshot(); let generation = 0; let sequence = 0; let failed = false;
  let state: FormsState = { contextRevision: 0, version: 0, scenario: "normal" };
  // 기능 : 작업공간마다 서로 다른 폼 원본 컬렉션을 사용한다.
  function rows(workspaceId: string) { let value = workspaces.get(workspaceId); if (!value) { value = []; workspaces.set(workspaceId, value); } return value; }
  // 기능 : 계정·작업공간·초대 범위와 변경 권한을 저장 직전에도 검증한다.
  function assertScope(scope: PreviewScope, writing = false) {
    const current = runtime.getSnapshot();
    if (current.revision !== scope.revision || current.session?.id !== scope.actorId || current.workspaceId !== scope.workspaceId) throw new DOMException("Form scope changed", "AbortError");
    if (invitationAccess(current) || state.scenario === "denied") throw new PreviewError("denied", "Forms are unavailable in this access scenario.");
    if (writing && current.session.role !== "owner") throw new Error("Only the workspace owner can change forms in this preview.");
  }
  // 기능 : 지연 중 취소·접근 범위·시나리오 변경을 확인해 오래된 실행을 폐기한다.
  async function wait(scope: PreviewScope, signal: AbortSignal, writing = false) {
    assertScope(scope, writing); const expected = generation;
    await abortableDelay(state.scenario === "slow" ? 1500 : 120, signal);
    signal.throwIfAborted(); assertScope(scope, writing);
    if (expected !== generation) throw new DOMException("Form request replaced", "AbortError");
  }
  // 기능 : 저장 버전 변경을 앱 구독자에게 알린다.
  function publish() { state = { ...state, version: state.version + 1 }; listeners.forEach(listener => listener()); }
  // 기능 : 로딩·권한·장애·전체 빈 상태를 구분한 폼과 카탈로그 복사본을 반환한다.
  async function read(scope: PreviewScope, signal: AbortSignal) {
    await wait(scope, signal);
    if (state.scenario === "read-error" && !failed) { failed = true; throw new PreviewError("read", "Unable to load forms. Please try again."); }
    return { shares: state.scenario === "empty" ? [] : (shares.get(scope.workspaceId) ?? []).map(value => ({ ...value })), forms: state.scenario === "empty" ? [] : rows(scope.workspaceId).map(copyForm), templates: state.scenario === "empty" ? [] : formTemplates(), responses: state.scenario === "empty" ? [] : (responses.get(scope.workspaceId) ?? []).map(copyResponse) };
  }
  // 기능 : 생성 확인은 성공 문구가 아닌 같은 폼 ID의 원본 조회로 수행한다.
  function current(scope: PreviewScope, id: string) { assertScope(scope); const row = rows(scope.workspaceId).find(value => value.id === id); return row ? copyForm(row) : null; }
  // 기능 : 확정한 템플릿을 새 폼·질문·선택지 ID로 한 번만 복사한다.
  async function create(scope: PreviewScope, templateId: string | null, intent: string, signal: AbortSignal) {
    assertScope(scope, true);
    if (!intent.trim()) throw new Error("A creation intent is required.");
    const key = `${scope.workspaceId}:${scope.actorId}:create:${intent}`;
    if (selections.has(key) && selections.get(key) !== templateId) throw new Error("Retry the original template selection.");
    selections.set(key, templateId);
    await wait(scope, signal, true);
    if (state.scenario === "empty") throw new Error("Creation is unavailable in the empty preview.");
    const replay = intents.get(key);
    if (replay) { if (replay.templateId !== templateId) throw new Error("Retry the original template selection."); return current(scope, replay.id)!; }
    const template = templateId ? formTemplates().find(value => value.id === templateId) : null;
    if (templateId && !template?.content) throw new Error("The full content of this template is not available in the recorded sample.");
    if (state.scenario === "write-error" && !failed) { failed = true; throw new Error("Unable to create form. Your selection is preserved. Please try again."); }
    const id = `${scope.workspaceId}:form-${++sequence}`;
    const content = template?.content ? copyContent(template.content) : { title: "Untitled Form", description: "", questions: [] };
    content.questions = content.questions.map((question, index) => ({ ...question, id: `${id}:question-${index + 1}`, options: question.options.map((option, optionIndex) => ({ ...option, id: `${id}:question-${index + 1}:option-${optionIndex + 1}` })) }));
    const row: WorkspaceForm = { id, workspaceId: scope.workspaceId, templateId, revision: 0, settingsRevision: 0, createdAt: now(), content, settings: defaultFormSettings(!!templateId), published: null };
    rows(scope.workspaceId).push(row); intents.set(key, { templateId, id }); publish(); return copyForm(row);
  }
  // 기능 : 전체 편집 초안을 원자적으로 저장하며 재시도·동시 수정·원본 복사 경계를 보존한다.
  async function saveContent(scope: PreviewScope, id: string, content: FormContent, revision: number, intent: string, signal: AbortSignal) {
    assertScope(scope, true); const key = `${scope.workspaceId}:${scope.actorId}:save:${intent}`;
    if (!intent.trim() || (saveTargets.has(key) && saveTargets.get(key) !== id)) throw new Error("Retry the original form.");
    const inputIssue = contentIssue(id, content); if (inputIssue) throw new Error(inputIssue);
    const input = contentInputs.get(key) ?? {content:copyContent(content), revision}; contentInputs.set(key,input); const snapshot = copyContent(input.content);
    saveTargets.set(key, id); await wait(scope, signal, true);
    if (state.scenario === "empty") throw new Error("Editing is unavailable in the empty preview.");
    const row = rows(scope.workspaceId).find(value => value.id === id); if (!row) throw new Error("Form unavailable.");
    if (savedIntents.has(key)) return copyForm(row);
    if (row.revision !== input.revision) throw new Error("This form changed. Cancel your edits and reopen the saved version.");
    const issue = contentIssue(id, snapshot); if (issue) throw new Error(issue);
    if (state.scenario === "write-error" && !failed) { failed = true; throw new Error("Unable to save form. Your draft is preserved. Please try again."); }
    row.content = snapshot; row.revision++; savedIntents.add(key); publish(); return copyForm(row);
  }
  // 기능 : 설정과 게시 명령도 최초 대상 ID를 유지하며 다른 명령의 재시도 키를 공유하지 않는다.
  function bindCommand(scope: PreviewScope, id: string, command: string, intent: string) {
    assertScope(scope, true); const key = `${scope.workspaceId}:${scope.actorId}:${command}:${intent}`;
    if (!intent.trim() || (saveTargets.has(key) && saveTargets.get(key) !== id)) throw new Error("Retry the original form.");
    saveTargets.set(key, id); return key;
  }
  // 기능 : 쓰기 장애와 빈 시나리오를 실제 저장 직전에 구분한다.
  function checkWrite() { if (state.scenario === "empty") throw new Error("Changes are unavailable in the empty preview."); if (state.scenario === "write-error" && !failed) { failed = true; throw new Error("Unable to save form. Your draft is preserved. Please try again."); } }
  // 기능 : 설정만 별도 버전으로 저장하고 편집 내용·게시 snapshot·응답을 보존한다.
  async function saveSettings(scope: PreviewScope, id: string, settings: FormSettings, revision: number, intent: string, signal: AbortSignal) {
    const key = bindCommand(scope, id, "settings", intent); const inputIssue = settingsIssue(settings); if(inputIssue) throw new Error(inputIssue);
    const input = settingsInputs.get(key) ?? {settings:copySettings(settings),revision}; settingsInputs.set(key,input); const snapshot = copySettings(input.settings); await wait(scope, signal, true);
    const row = rows(scope.workspaceId).find(value => value.id === id); if (!row) throw new Error("Form unavailable.");
    if (savedIntents.has(key)) return copyForm(row);
    if (row.settingsRevision !== input.revision) throw new Error("Settings changed. Cancel edits and reopen the saved settings.");
    const issue = settingsIssue(snapshot); if (issue) throw new Error(issue); checkWrite(); row.settings = snapshot; row.settingsRevision++; savedIntents.add(key); publish(); return copyForm(row);
  }
  // 기능 : 확인된 저장 버전만 게시하며 같은 구성의 중복 게시로 버전이나 응답을 늘리지 않는다.
  async function publishForm(scope: PreviewScope, id: string, revision: number, settingsRevision: number, intent: string, signal: AbortSignal) {
    const key = bindCommand(scope, id, "publish", intent); const input = publicationInputs.get(key) ?? {revision,settingsRevision}; publicationInputs.set(key,input); await wait(scope, signal, true);
    const row = rows(scope.workspaceId).find(value => value.id === id); if (!row) throw new Error("Form unavailable.");
    if (savedIntents.has(key)) return copyForm(row);
    if (row.revision !== input.revision || row.settingsRevision !== input.settingsRevision) throw new Error("The saved form changed. Review it before publishing.");
    const issue = contentIssue(id, row.content) || settingsIssue(row.settings); if (issue) throw new Error(issue); checkWrite();
    if (!row.published || row.published.sourceRevision !== input.revision || row.published.sourceSettingsRevision !== input.settingsRevision) row.published = { version: (row.published?.version ?? 0) + 1, sourceRevision: input.revision, sourceSettingsRevision: input.settingsRevision, publishedAt: now(), content: copyContent(row.content), settings: copySettings(row.settings) };
    savedIntents.add(key); publish(); return copyForm(row);
  }
  // 기능 : 명시적 목 표본 불러오기만 0건·2건 폼을 추가하며 이미 사용한 표본을 덮어쓰지 않는다.
  async function loadSamples(scope: PreviewScope, signal: AbortSignal) {
    await wait(scope, signal, true); checkWrite(); const target = rows(scope.workspaceId); const entries = responses.get(scope.workspaceId) ?? [];
    for (const count of [0, 2] as const) { const sample = recordedFormSample(scope.workspaceId, count); if (!target.some(value => value.id === sample.form.id)) { target.push(sample.form); entries.push(...sample.responses); } }
    responses.set(scope.workspaceId, entries); publish();
  }
  // 기능 : 선택지는 기존 고객·연락처·프로젝트 원본에서 읽고 지연 중 문맥 변경을 다시 검사한다.
  async function shareChoices(scope: PreviewScope, signal: AbortSignal) {
    await wait(scope, signal); const expected = generation;
    const [data, projectRows] = await Promise.all([clients.read(scope, signal), projects.read(scope, signal)]);
    signal.throwIfAborted(); assertScope(scope); if (expected !== generation) throw new DOMException("Choices changed", "AbortError");
    return { clients: data, projects: projectRows };
  }
  // 기능 : 최초 확정한 수신 대상과 메시지를 재시도에 고정하고 목 발송 이력만 원자 저장한다.
  async function sendForm(scope: PreviewScope, id: string, draft: FormShareDraft, intent: string, signal: AbortSignal) {
    const key = bindCommand(scope, id, "send", intent); const prior = shareDrafts.get(key);
    if (prior && JSON.stringify(prior) !== JSON.stringify(draft)) throw new Error("Retry the original recipient and message, or cancel and start again.");
    const snapshot = { ...draft }; shareDrafts.set(key, snapshot); await wait(scope, signal, true);
    const replay = sentIntents.get(key); if (replay) return { ...replay };
    const choices = await shareChoices(scope, signal); assertScope(scope, true);
    const form = rows(scope.workspaceId).find(value => value.id === id); if (!form?.published) throw new Error("Publish this form before sharing it.");
    const client = choices.clients.clients.find(value => value.id === snapshot.clientId);
    const contact = choices.clients.contacts.find(value => value.id === snapshot.contactId && value.workspaceId === scope.workspaceId);
    if (!client || !contact || !client.contactIds.includes(contact.id) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email)) throw new Error("Select an existing client and a valid recipient contact.");
    if (snapshot.projectId && !choices.projects.some(value => value.id === snapshot.projectId && value.clientId === client.id)) throw new Error("Select a project belonging to this client.");
    if (snapshot.message.length > 4000) throw new Error("Use a message of at most 4,000 characters.");
    // 이유 : 선택지 조회 중 같은 의도가 완료될 수 있으므로 원자 저장 직전에도 중복을 재검사한다.
    const completed = sentIntents.get(key); if (completed) return { ...completed }; checkWrite();
    const record: FormShare = { ...snapshot, id: `${scope.workspaceId}:form-share-${++sequence}`, formId: id, workspaceId: scope.workspaceId, publishedVersion: form.published.version, email: contact.email, createdAt: now(), status: "mock-sent" };
    shares.set(scope.workspaceId, [...(shares.get(scope.workspaceId) ?? []), record]); sentIntents.set(key, record); publish(); return { ...record };
  }
  // 기능 : 공개 경로는 게시 snapshot만 제공하며 내부 응답·수신 연락처·편집 초안을 노출하지 않는다.
  async function readPublic(workspaceId: string, id: string, signal: AbortSignal) {
    const expected = generation; await abortableDelay(state.scenario === "slow" ? 1500 : 120, signal); signal.throwIfAborted();
    if (expected !== generation) throw new DOMException("Public form changed", "AbortError");
    if (state.scenario === "read-error" && !failed) { failed = true; throw new Error("Unable to load this public form. Please retry."); }
    const form = rows(workspaceId).find(value => value.id === id);
    if (!form?.published || ["empty", "denied"].includes(state.scenario)) throw new Error("This published form is unavailable in the local preview.");
    return { id: form.id, workspaceId, published: copyPublished(form.published) };
  }
  // 기능 : 공개 성공 화면은 자기 제출 의도의 영수증만 조회하며 응답 본문이나 고객을 반환하지 않는다.
  function receipt(workspaceId: string, id: string, intent: string) { const value = receipts.get(`${workspaceId}:${id}:${intent}`); return value ? { ...value } : null; }
  // 기능 : 현재 게시본으로 재검증한 응답을 원자 저장하고 완료 영수증으로만 같은 의도를 중복 제거한다.
  async function submitResponse(workspaceId: string, id: string, version: number, draft: FormSubmission, intent: string, signal: AbortSignal) {
    if (!intent.trim()) throw new Error("A submission intent is required.");
    const key = `${workspaceId}:${id}:${intent}`; const input = copySubmission(draft); const expected = generation;
    const published = await readPublic(workspaceId, id, signal); signal.throwIfAborted();
    if (expected !== generation) throw new DOMException("Submission context changed", "AbortError");
    const replay = receipt(workspaceId, id, intent); if (replay) return replay;
    // 이유 : 저장되지 않은 실패 시도의 버전은 고정하지 않는다. 새 게시본을 읽은 재시도는 다시 검증하고 오래된 초안은 거부한다.
    if (published.published.version !== version) throw new Error("This form has a newer published version. Reload the form before submitting.");
    const errors = submissionIssues(published.published, input); const first = Object.values(errors)[0]; if (first) throw new Error(first);
    const shared = input.shareId ? (shares.get(workspaceId) ?? []).find(value => value.id === input.shareId && value.formId === id) : null;
    if (input.shareId && (!shared || !clients.client(workspaceId, shared.clientId))) throw new Error("This mock recipient link is unavailable. Use the public link or request a new shared link.");
    checkWrite();
    const responseId = `${workspaceId}:form-response-${++sequence}`; const createdAt = now();
    const response: FormResponse = { id: responseId, formId: id, workspaceId, createdAt, displayName: `${input.firstName.trim()} ${input.lastName.trim()}`, firstName: input.firstName.trim(), lastName: input.lastName.trim(), email: input.email.trim(), clientId: shared?.clientId ?? null, projectId: shared?.projectId || null, shareId: shared?.id ?? null, source: "submitted", snapshot: copyPublished(published.published), answers: input.answers };
    responses.set(workspaceId, [...(responses.get(workspaceId) ?? []), response]);
    const saved: FormReceipt = { id: response.id, formId: id, publishedVersion: version, createdAt }; receipts.set(key, saved); publish(); return { ...saved };
  }
  // 기능 : 삭제는 선택 폼의 응답 한 건만 제거하고 고객·다른 응답·제출 중복 방지 영수증은 보존한다.
  async function deleteResponse(scope: PreviewScope, formId: string, responseId: string, intent: string, signal: AbortSignal) {
    const key = bindCommand(scope, `${formId}:${responseId}`, "delete-response", intent); await wait(scope, signal, true);
    if (savedIntents.has(key)) return; const entries = responses.get(scope.workspaceId) ?? [];
    if (!entries.some(value => value.id === responseId && value.formId === formId)) throw new Error("Response unavailable in this form.");
    checkWrite(); responses.set(scope.workspaceId, entries.filter(value => value.id !== responseId)); savedIntents.add(key); publish();
  }
  // 기능 : 내부 응답 재조회도 폼·작업공간·접근 범위를 검증하고 독립 복사본을 반환한다.
  function response(scope: PreviewScope, formId: string, responseId: string) { assertScope(scope); const value = (responses.get(scope.workspaceId) ?? []).find(entry => entry.id === responseId && entry.formId === formId); return value ? copyResponse(value) : null; }
  // 기능 : 고객 이동은 명시적으로 연결된 같은 작업공간 ID만 허용하고 이름·이메일 자동 매칭을 하지 않는다.
  function responseClient(scope: PreviewScope, formId: string, responseId: string) { assertScope(scope); const response = (responses.get(scope.workspaceId) ?? []).find(value => value.id === responseId && value.formId === formId); return response?.clientId && clients.client(scope.workspaceId, response.clientId) ? response.clientId : null; }
  // 기능 : 장애 시나리오 변경은 데이터 수정 없이 진행 요청을 무효화한다.
  function setScenario(scenario: Scenario) { generation++; failed = false; state = { ...state, contextRevision: state.contextRevision + 1, scenario }; publish(); }
  // 기능 : 계정·작업공간 변경에서는 저장 데이터를 유지하고 명시적 Reset만 초기화한다.
  function onScope() { const next = runtime.getSnapshot(); if (next.resetGeneration !== previous.resetGeneration) { workspaces.clear(); responses.clear(); receipts.clear(); shares.clear(); shareDrafts.clear(); sentIntents.clear(); intents.clear(); selections.clear(); saveTargets.clear(); contentInputs.clear(); settingsInputs.clear(); publicationInputs.clear(); savedIntents.clear(); sequence = 0; } previous = next; setScenario("normal"); }
  // 기능 : 앱 수명에 실행 문맥 구독을 연결한다.
  function connect() { const stops = [runtime.subscribe(onScope), clients.subscribe(publish), projects.subscribe(publish)]; return function cleanup() { stops.forEach(stop => stop()); }; }
  // 기능 : 안정된 상태 참조를 외부 구독에 제공한다.
  function getSnapshot() { return state; }
  // 기능 : 원본 변경 구독을 등록하고 해제한다.
  function subscribe(listener: () => void) { listeners.add(listener); return function cleanup() { listeners.delete(listener); }; }
  return { connect, getSnapshot, subscribe, setScenario, read, current, create, saveContent, saveSettings, publishForm, loadSamples, shareChoices, sendForm, readPublic, submitResponse, receipt, deleteResponse, response, responseClient, now };
}
