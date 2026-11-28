import { invitationAccess, PreviewError } from "@/features/preview";
import type { PreviewRuntime, PreviewScope, Scenario } from "@/features/preview";
import type { ClientStore } from "@/features/clients";
import type { ProjectStore } from "@/features/projects";
import type { CompanyStore } from "@/features/company-setup";
import { abortableDelay } from "@/lib/abortable-delay";
import type { Contract, ContractBasics, ContractPaymentDraft, ContractState, ContractStore, ContractTemplate } from "../model/contract-types";

import { contractBasicsIssue, copyContractBasics } from "../model/contract-basics";
import { contractBody, copyContract, validateContractPayment } from "../model/contract-payment";

// 기능 : 계약 작성 선택지는 기존 원본에서 읽고 계약 생성 전 다른 도메인에 쓰지 않는다.
export function createContractStore(runtime: PreviewRuntime, clients: ClientStore, projects: ProjectStore, company: CompanyStore, now: () => number = Date.now): ContractStore {
  const listeners = new Set<() => void>(); const workspaces = new Map<string, Contract[]>(); const submissions = new Map<string, string>(); let sequence = 0; let previous = runtime.getSnapshot();
  // 기능 : 계약 원본은 작업공간별로 분리하고 소개 표본을 실제 계약으로 생성하지 않는다.
  function rows(id: string) { let value=workspaces.get(id); if(!value){value=[];workspaces.set(id,value);} return value; }
  let state: ContractState = { version: 0, scenario: "normal" }; let generation = 0; let failed = false;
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
  // 기능 : 취소 가능한 선택지 조회에 현재 고객·프로젝트·회사 값을 같은 ID로 제공한다.
  async function read(scope: PreviewScope, signal: AbortSignal) {
    assertScope(scope); const expected = generation;
    await abortableDelay(state.scenario === "slow" ? 1500 : 150, signal);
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
    const id=`${scope.workspaceId}:contract-${++sequence}`;const row:Contract={id,workspaceId:scope.workspaceId,revision:0,title:"Design Contract",basics:b,payment,branding:company.snapshotDocumentBranding(scope),authorId:scope.actorId,authorName:runtime.getSnapshot().session!.name,createdAt:now(),status:"Drafted",type:"Standardized",sentAt:null,customerSignature:null,body:contractBody(b,payment)};
    rows(scope.workspaceId).push(row);submissions.set(key,id);publish();return copyContract(row);
  }
  // 기능 : 장애 설정 변경은 기존 업무 데이터를 수정하지 않고 진행 조회만 무효화한다.
  function setScenario(scenario: Scenario) { generation++; failed = false; state = { ...state, scenario }; publish(); }
  // 기능 : 계정과 작업공간 전환을 새 계약 조회 문맥으로 처리한다.
  function onScope() { const next=runtime.getSnapshot(); if(next.resetGeneration!==previous.resetGeneration){workspaces.clear();submissions.clear();sequence=0;} previous=next; setScenario("normal"); }
  // 기능 : 계약 선택지 공급자를 앱과 기존 도메인 구독 수명에 연결한다.
  function connect() { const stops = [runtime.subscribe(onScope), clients.subscribe(publish), projects.subscribe(publish), company.subscribe(publish)]; return function cleanup() { stops.forEach(stop => stop()); }; }
  // 기능 : 안정된 상태 객체를 외부 구독에 제공한다.
  function getSnapshot() { return state; }
  // 기능 : 변경 알림 구독을 등록하고 해제한다.
  function subscribe(listener: () => void) { listeners.add(listener); return function cleanup() { listeners.delete(listener); }; }
  return { connect, subscribe, getSnapshot, setScenario, read, current, create, now };
}
