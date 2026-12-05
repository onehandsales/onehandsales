import { invitationAccess, PreviewError } from "@/features/preview";
import type { PreviewRuntime, PreviewScope, Scenario } from "@/features/preview";
import type { ClientStore } from "@/features/clients";
import type { ProjectStore } from "@/features/projects";
import type { AuthStore } from "@/features/mock-auth";
import type { CompanyStore } from "@/features/company-setup";
import { abortableDelay } from "@/lib/abortable-delay";
import type { Contract, ContractBasics, ContractPaymentDraft, ContractState, ContractStore, ContractTemplate, ContractTourState } from "../model/contract-types";

import { contractBasicsIssue, copyContractBasics } from "../model/contract-basics";
import { contractBody, copyContract, validateContractPayment } from "../model/contract-payment";

// 기능 : 계약 작성 선택지는 기존 원본에서 읽고 계약 생성 전 다른 도메인에 쓰지 않는다.
export function createContractStore(runtime: PreviewRuntime, clients: ClientStore, projects: ProjectStore, company: CompanyStore, auth: AuthStore, now: () => number = Date.now): ContractStore {
  const listeners = new Set<() => void>(); const workspaces = new Map<string, Contract[]>(); const submissions = new Map<string, string>(); const tours = new Map<string, ContractTourState>(); let sequence = 0; let previous = runtime.getSnapshot();
  // 기능 : 계약 원본은 작업공간별로 분리하고 소개 표본을 실제 계약으로 생성하지 않는다.
  function rows(id: string) { let value=workspaces.get(id); if(!value){value=[];workspaces.set(id,value);} return value; }
  let state: ContractState = { version: 0, contextRevision: 0, scenario: "normal" }; let generation = 0; let failed = false;
  // 기능 : 원본에서 확인한 선택지와 실제 지원 가능한 Design 내용을 구분한다.
  function templates(): ContractTemplate[] { return [{ id: "contract-template:general", name: "General", available: false }, { id: "contract-template:design", name: "Design", available: true }, { id: "contract-template:blank", name: "Blank Contract", available: false }]; }
  // 기능 : 계정·workspace·초대 범위 밖 계약 조회를 차단한다.
  function assertScope(scope: PreviewScope, writing = false) {
    const current = runtime.getSnapshot();
    if (current.revision !== scope.revision || current.session?.id !== scope.actorId || current.workspaceId !== scope.workspaceId) throw new DOMException("Contract scope changed", "AbortError");
    if (state.scenario === "denied" || invitationAccess(current)) throw new PreviewError("denied", "Contracts are unavailable in this access scenario.");
    if(writing && (current.session.role !== "owner" || state.scenario === "empty")) throw new Error("Only the workspace owner can change contracts outside the empty preview.");
  }
  // 기능 : 조회 상태와 연결 원본의 변경 버전을 구독자에게 알린다.
  function publish() { state = { ...state, version: state.version + 1 }; listeners.forEach(listener => listener()); }
  // 기능 : 취소·범위·시나리오를 오류 소비 전에 확인하고 같은 계약 관계를 조회한다.
  async function read(scope: PreviewScope, signal: AbortSignal) {
    assertScope(scope); const expected = generation;
    await abortableDelay(state.scenario === "slow" ? 1500 : 150, signal);
    signal.throwIfAborted(); assertScope(scope);
    if (expected !== generation) throw new DOMException("Contract request replaced", "AbortError");
    if (state.scenario === "read-error" && !failed) { failed = true; throw new PreviewError("read", "Unable to load contracts. Please try again."); }
    const [clientData, projectData] = await Promise.all([clients.read(scope, signal), projects.read(scope, signal)]);
    signal.throwIfAborted(); assertScope(scope);
    if (expected !== generation) throw new DOMException("Contract request replaced", "AbortError");
    return { contracts: state.scenario === "empty" ? [] : rows(scope.workspaceId).map(copyContract), clients: clientData, projects: projectData, templates: templates(), companyName: company.company(scope.workspaceId)?.name ?? "", authorName: runtime.getSnapshot().session!.name };
  }
  // 기능 : 같은 계약 ID의 조회는 저장된 snapshot 복사로 일관되게 제공한다.
  function current(scope: PreviewScope, id: string) { assertScope(scope); const row=rows(scope.workspaceId).find(value=>value.id===id); return row && state.scenario!=="empty" ? copyContract(row) : null; }
  // 기능 : 최종 확인만 검증된 전체 입력을 원자 생성하고 재시도 의도에 같은 ID를 반환한다.
  async function create(scope: PreviewScope, basics: ContractBasics, input: ContractPaymentDraft, intent: string, signal: AbortSignal) {
    assertScope(scope,true); const expected=generation; const b=copyContractBasics(basics); const payment=validateContractPayment({...input});
    const data=await read(scope,signal); signal.throwIfAborted(); assertScope(scope,true); if(expected!==generation)throw new DOMException("Contract request replaced","AbortError");
    const issue=contractBasicsIssue(b,data,2); if(issue)throw new Error(issue);
    const key=`${scope.workspaceId}:${scope.actorId}:create:${intent}`; const replay=submissions.get(key); if(replay)return current(scope,replay)!;
    if(state.scenario==="write-error"&&!failed){failed=true;throw new Error("Unable to save the contract. Your inputs are preserved. Please try again.");}
    for(const key of ["companyName","representative","title","clientName","scopeText"] as const)b[key]=b[key].trim();
    if(!b.throughCompany){b.companyName="";b.businessType="";b.title="";}else if(b.businessType==="sole proprietorship")b.title="";
    const id=`${scope.workspaceId}:contract-${++sequence}`;const row:Contract={id,workspaceId:scope.workspaceId,revision:0,title:"Design Contract",basics:b,payment,branding:company.snapshotDocumentBranding(scope),authorId:scope.actorId,authorName:runtime.getSnapshot().session!.name,authorEmail:auth.getAccount(scope.actorId)?.email??"",signature:null,createdAt:now(),status:"Drafted",type:"Standardized",sentAt:null,customerSignature:null,body:contractBody(b,payment)};
    rows(scope.workspaceId).push(row);submissions.set(key,id);publish();return copyContract(row);
  }
  // 기능 : 전환 지연 중 이탈·권한 변경을 확인하고 동일 ID의 유형만 한 번 바꾼다.
  async function convert(scope: PreviewScope,id:string,revision:number,intent:string,signal:AbortSignal) {
    assertScope(scope,true);const expected=generation;await abortableDelay(state.scenario==="slow"?1500:150,signal);signal.throwIfAborted();assertScope(scope,true);if(expected!==generation)throw new DOMException("Contract request replaced","AbortError");
    const row=rows(scope.workspaceId).find(value=>value.id===id);if(!row)throw new Error("Contract unavailable.");const key=`${scope.workspaceId}:${scope.actorId}:convert:${id}:${intent}`;
    if(submissions.has(key))return copyContract(row);if(row.status!=="Drafted")throw new Error("Finalized contracts are read-only in this preview.");if(row.type==="Fully Editable")return copyContract(row);if(row.revision!==revision)throw new Error("Contract changed. Close this dialog and try again.");
    if(state.scenario==="write-error"&&!failed){failed=true;throw new Error("Unable to convert. Your contract is unchanged. Please try again.");}
    row.type="Fully Editable";row.revision++;submissions.set(key,id);publish();return copyContract(row);
  }
  // 기능 : 투어는 문서 snapshot과 별개로 사용자·작업공간·계약마다 기억한다.
  function tour(scope:PreviewScope,id:string):ContractTourState { if(!current(scope,id))throw new Error("Contract unavailable.");return {...(tours.get(`${scope.workspaceId}:${scope.actorId}:${id}`)??{step:0,closed:false,finished:false})}; }
  // 기능 : 투어 이동·닫기·완료는 계약 저장·발송·서명 상태를 변경하지 않는다.
  function moveTour(scope:PreviewScope,id:string,action:"next"|"back"|"close"|"finish") { const value=tour(scope,id);if(value.closed)return;if(action==="next")value.step=Math.min(2,value.step+1) as 0|1|2;else if(action==="back")value.step=Math.max(0,value.step-1) as 0|1|2;else if(action==="finish"){if(value.step!==2)return;value.closed=true;value.finished=true;}else value.closed=true;tours.set(`${scope.workspaceId}:${scope.actorId}:${id}`,value);publish(); }
  // 기능 : 현재 작성자의 로컬 서명만 원자 확정하고 고객·발송·청구 상태를 유지한다.
  async function sign(scope:PreviewScope,id:string,revision:number,input:string,intent:string,signal:AbortSignal) {
    const name=input.trim();if(!name||name.length>200)throw new Error("Enter a signature name of 1–200 characters.");
    assertScope(scope,true);const expected=generation;await abortableDelay(state.scenario==="slow"?1500:150,signal);signal.throwIfAborted();assertScope(scope,true);if(expected!==generation)throw new DOMException("Contract request replaced","AbortError");
    const row=rows(scope.workspaceId).find(value=>value.id===id);if(!row)throw new Error("Contract unavailable.");if(row.authorId!==scope.actorId)throw new Error("Only this contract's author can sign in this preview.");
    const key=`${scope.workspaceId}:${scope.actorId}:sign:${id}:${intent}`;if(submissions.has(key))return copyContract(row);
    if(row.signature){if(row.signature.name===name)return copyContract(row);throw new Error("This contract is already finalized.");}
    if(row.status!=="Drafted"||row.revision!==revision)throw new Error("Contract changed. Close this dialog and try again.");
    if(state.scenario==="write-error"&&!failed){failed=true;throw new Error("Unable to save the signature. Your name is preserved. Please try again.");}
    row.signature={id:`${id}:author-signature`,contractId:id,actorId:scope.actorId,name,signedAt:now(),mode:"local-mock"};row.status="Finalized";row.revision++;submissions.set(key,id);publish();return copyContract(row);
  }
  // 기능 : 장애 설정 변경은 기존 업무 데이터를 수정하지 않고 진행 조회만 무효화한다.
  function setScenario(scenario: Scenario) { generation++; failed = false; state = { ...state, scenario, contextRevision: state.contextRevision + 1 }; publish(); }
  // 기능 : 계정과 작업공간 전환을 새 계약 조회 문맥으로 처리한다.
  function onScope() { const next=runtime.getSnapshot(); if(next.resetGeneration!==previous.resetGeneration){workspaces.clear();submissions.clear();tours.clear();sequence=0;} previous=next; setScenario("normal"); }
  // 기능 : 계약 선택지 공급자를 앱과 기존 도메인 구독 수명에 연결한다.
  function connect() { const stops = [runtime.subscribe(onScope), clients.subscribe(publish), projects.subscribe(publish), company.subscribe(publish)]; return function cleanup() { stops.forEach(stop => stop()); }; }
  // 기능 : 안정된 상태 객체를 외부 구독에 제공한다.
  function getSnapshot() { return state; }
  // 기능 : 변경 알림 구독을 등록하고 해제한다.
  function subscribe(listener: () => void) { listeners.add(listener); return function cleanup() { listeners.delete(listener); }; }
  return { connect, subscribe, getSnapshot, setScenario, read, current, create, convert, tour, moveTour, sign, now };
}
