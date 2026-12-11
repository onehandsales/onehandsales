import { proposalDate, validateProposalEmail } from "../model/proposal-delivery";
import type { ProposalEmailDraft } from "../model/proposal-delivery";
import { initialProposalStyle, validateProposalStyle } from "../model/proposal-style";
import type { ProposalStyle } from "../model/proposal-style";
import { invitationAccess, PreviewError } from "@/features/preview";
import type { PreviewRuntime, PreviewScope, Scenario } from "@/features/preview";
import type { ClientStore } from "@/features/clients";
import type { ProjectStore } from "@/features/projects";
import type { CompanyStore } from "@/features/company-setup";
import type { ServiceStore } from "@/features/services";
import type { AuthStore } from "@/features/mock-auth";
import { abortableDelay } from "@/lib/abortable-delay";
import type { Proposal, ProposalDraft, ProposalItemDraft, ProposalState, ProposalStore } from "../model/proposal-types";
import { copyProposal, proposalDraftIssue, proposalItemIssue } from "../model/proposal-values";
import { proposalTemplates } from "./proposal-templates";

// 기능 : 구형 Proposal 초안을 기존 고객·프로젝트 원본과 독립된 값 복사로 연결한다.
export function createProposalStore(runtime: PreviewRuntime, clients: ClientStore, projects: ProjectStore, company: CompanyStore, auth: AuthStore, now: () => number = Date.now, services?: Pick<ServiceStore, "current">): ProposalStore {
  const workspaces=new Map<string,Proposal[]>(); const submissions=new Map<string,string>(); const listeners=new Set<()=>void>();
  let state:ProposalState={version:0,contextRevision:0,scenario:"normal"}; let previous=runtime.getSnapshot(); let generation=0; let sequence=0; let failed=false;
  // 기능 : 소개 그림을 실제 문서로 만들지 않고 빈 제안서 원본을 준비한다.
  function rows(id:string) { let result=workspaces.get(id); if(!result){result=[];workspaces.set(id,result);} return result; }
  // 기능 : 변경 버전을 알리되 다른 저장소 변경은 진행 요청을 무효화하지 않는다.
  function publish(){state={...state,version:state.version+1};listeners.forEach(listener=>listener());}
  // 기능 : 문서 읽기·변경의 계정·workspace·초대·owner 권한을 저장소에서도 확인한다.
  function assertScope(scope:PreviewScope,writing=false){const current=runtime.getSnapshot();if(current.revision!==scope.revision||current.session?.id!==scope.actorId||current.workspaceId!==scope.workspaceId)throw new DOMException("Proposal scope changed","AbortError");if(state.scenario==="denied"||invitationAccess(current))throw new PreviewError("denied","Proposals are unavailable for your account.");if(writing&&current.session.role!=="owner")throw new Error("Only the workspace owner can change proposals at this time.");if(writing&&state.scenario==="empty")throw new Error("Creation is currently unavailable.");}
  // 기능 : 지연 응답의 취소·시나리오·권한 문맥을 저장 직전까지 확인한다.
  async function wait(scope:PreviewScope,signal:AbortSignal,writing=false){assertScope(scope,writing);const expected=generation;await abortableDelay(state.scenario==="slow"?1500:150,signal);signal.throwIfAborted();assertScope(scope,writing);if(expected!==generation)throw new DOMException("Proposal request replaced","AbortError");}
  // 기능 : 저장 전 한 번 실패하여 실제 발송이나 부분 문서 생성 없이 재시도한다.
  function failWrite(){if(state.scenario==="write-error"&&!failed){failed=true;throw new Error("Unable to save the proposal. Your inputs are preserved. Please try again.");}}
  // 기능 : 같은 문서 ID를 현재 workspace에서 독립 복사로 조회한다.
  function current(scope:PreviewScope,id:string){assertScope(scope);const row=rows(scope.workspaceId).find(row=>row.id===id);return row&&state.scenario!=="empty"?copyProposal(row):null;}
  // 기능 : 목록과 생성 선택지에 기존 고객·프로젝트 ID를 그대로 제공한다.
  async function read(scope:PreviewScope,signal:AbortSignal){const expected=generation;await wait(scope,signal);if(state.scenario==="read-error"&&!failed){failed=true;throw new PreviewError("read","Unable to load proposals. Please try again.");}const [clientData,projectData]=await Promise.all([clients.read(scope,signal),projects.read(scope,signal)]);signal.throwIfAborted();assertScope(scope);if(expected!==generation)throw new DOMException("Proposal request replaced","AbortError");return {proposals:state.scenario==="empty"?[]:rows(scope.workspaceId).map(copyProposal),clients:clientData,projects:projectData};}
  // 기능 : 생성 확정만 중첩 객체를 저장하며 같은 의도·같은 입력의 재시도는 같은 ID를 쓴다.
  async function create(scope:PreviewScope,input:ProposalDraft,submission:string,signal:AbortSignal){
    const draft={...input};const issue=proposalDraftIssue(draft);if(issue)throw new Error(issue);const template=proposalTemplates().find(row=>row.id===draft.templateId&&row.available);if(!template)throw new Error("This template's full content is unavailable.");
    await wait(scope,signal,true);const expected=generation;const key=`${scope.workspaceId}:${scope.actorId}:${submission}:${JSON.stringify(draft)}`;const prior=submissions.get(key);if(prior)return current(scope,prior)!;
    const brand=company.snapshotDocumentBranding(scope);const sender={name:company.company(scope.workspaceId)?.name??runtime.getSnapshot().session!.name,email:auth.getAccount(scope.actorId)?.email??""};
    if(draft.clientId!=="new"&&!clients.client(scope.workspaceId,draft.clientId))throw new Error("Choose a client from this workspace.");
    if(draft.projectId!=="new"){const project=projects.current(scope,draft.projectId);if(!project||project.clientId!==draft.clientId)throw new Error("Choose a project belonging to the selected client.");}
    failWrite();let clientId=draft.clientId;let projectId=draft.projectId;let createdClient=false;let createdProject=false;
    // 기능 : 중첩 저장 사이에도 문맥 변경을 차단하고 이미 저장한 객체는 숨기지 않는다.
    function check(){signal.throwIfAborted();assertScope(scope,true);if(expected!==generation)throw new DOMException("Proposal request replaced","AbortError");}
    try {
      if(clientId==="new"){const childKey=`proposal:${submission}:client:${JSON.stringify([draft.clientName,draft.clientEmail])}`;const client=await clients.create(scope,{companyName:"",contactName:draft.clientName,email:draft.clientEmail,tagIds:[]},childKey,signal);clientId=client.id;createdClient=true;check();}
      if(projectId==="new"){const childKey=`proposal:${submission}:project:${JSON.stringify([clientId,draft.projectName])}`;const project=await projects.create(scope,{name:draft.projectName,clientId,origin:"global",stage:"New Lead"},childKey,signal);projectId=project.id;createdProject=true;check();}
      const clientData=await clients.read(scope,signal);check();const client=clientData.clients.find(row=>row.id===clientId);const project=projects.current(scope,projectId);const contact=clientData.contacts.find(row=>row.id===client?.defaultContactId);
      if(!client||!contact||!project||project.clientId!==clientId)throw new Error("The selected client, contact or project is unavailable.");
      const replay=submissions.get(key);if(replay)return current(scope,replay)!;
      const id=`${scope.workspaceId}:proposal-${++sequence}`;const row:Proposal={id,workspaceId:scope.workspaceId,templateId:template.id,clientId,projectId,revision:0,style:initialProposalStyle(),title:template.title,sections:template.sections.map(section=>({...section,id:`${id}:section:${section.id}`})),packages:template.packages.map((item,index)=>({...item,id:`${id}:package:${index+1}`})),currency:"USD",sender,recipient:{contactId:contact.id,name:client.displayName,email:contact.email},branding:brand,cover:template.cover,status:"Drafted",acceptance:null,archivedAt:null,expirationDate:null,deliveries:[],createdAt:now()};
      rows(scope.workspaceId).push(row);submissions.set(key,id);publish();return copyProposal(row);
    } catch(reason){if(reason instanceof DOMException&&reason.name==="AbortError")throw reason;const message=reason instanceof Error?reason.message:"Unable to create proposal.";throw new Error(message+(createdClient||createdProject?" Already saved clients and projects remain available; retrying the same inputs reuses them.":""));}
  }
  // 기능 : 스타일만 원자적으로 저장하고 중복 의도·오래된 revision을 구분한다.
  async function saveStyle(scope:PreviewScope,id:string,revision:number,input:ProposalStyle,submission:string,signal:AbortSignal){const style=validateProposalStyle(input);await wait(scope,signal,true);const row=rows(scope.workspaceId).find(row=>row.id===id);if(!row)throw new Error("Proposal unavailable.");const key=`${scope.workspaceId}:${scope.actorId}:style:${id}:${submission}`;if(submissions.has(key))return copyProposal(row);if(row.revision!==revision)throw new Error("Proposal changed. Close this editor and try again.");if(row.status!=="Drafted"||row.archivedAt!==null)throw new Error("Sent proposals are read-only at this time.");failWrite();row.style=style;row.revision++;submissions.set(key,id);publish();return copyProposal(row);}
  // 기능 : 저장 대상과 버전을 확인하고 재시도의 동일 결과를 구분한다.
  function mutationRow(scope:PreviewScope,id:string,revision:number,key:string){const row=rows(scope.workspaceId).find(row=>row.id===id);if(!row)throw new Error("Proposal unavailable.");if(submissions.has(key))return {row,replay:true};if(row.revision!==revision)throw new Error("Proposal changed. Close this dialog and try again.");return {row,replay:false};}
  // 기능 : 같은 작업공간과 통화의 서비스 값을 제안서 항목으로 한 번만 복사한다.
  async function addService(scope: PreviewScope, id: string, revision: number, serviceId: string, serviceRevision: number, submission: string, signal: AbortSignal) {
    await wait(scope, signal, true);
    const key = `${scope.workspaceId}:${scope.actorId}:add-service:${id}:${submission}`;
    const { row, replay } = mutationRow(scope, id, revision, key);
    if (replay) return copyProposal(row);
    if (row.status !== "Drafted" || row.archivedAt !== null) throw new Error("Only an editable draft can include a service.");
    const service = services?.current(scope, serviceId);
    if (!service || service.workspaceId !== scope.workspaceId || service.currency !== row.currency || service.revision !== serviceRevision) {
      throw new Error("Choose an available service in the proposal currency.");
    }
    failWrite();
    row.packages.push({
      id: `${id}:service:${submission}`, serviceId: service.id, title: service.name,
      description: service.description, amountMinor: service.priceMinor, unit: service.unit,
    });
    row.revision++;
    submissions.set(key, id);
    publish();
    return copyProposal(row);
  }
  // 기능 : 이미 복사된 문서의 항목만 수정하며 원본 서비스와 다른 문서의 가격은 유지한다.
  async function saveItem(scope: PreviewScope, id: string, revision: number, itemId: string, input: ProposalItemDraft, submission: string, signal: AbortSignal) {
    const draft = { ...input };
    if (proposalItemIssue(draft)) throw new Error("Check the proposal item fields.");
    await wait(scope, signal, true);
    const key = `${scope.workspaceId}:${scope.actorId}:edit-item:${id}:${submission}`;
    const { row, replay } = mutationRow(scope, id, revision, key);
    if (replay) return copyProposal(row);
    if (row.status !== "Drafted" || row.archivedAt !== null) throw new Error("Only an editable draft can change items.");
    const index = row.packages.findIndex(item => item.id === itemId);
    const item = row.packages[index];
    if (!item) throw new Error("Proposal item unavailable.");
    failWrite();
    row.packages[index] = { ...item, title: draft.title.trim(), description: draft.description, amountMinor: Math.round(Number(draft.price) * 100) };
    row.revision++;
    submissions.set(key, id);
    publish();
    return copyProposal(row);
  }
  // 기능 : 독립 만료 확정은 발송 상태와 메일 초안에 영향을 주지 않는다.
  async function setExpiration(scope:PreviewScope,id:string,revision:number,date:string|null,submission:string,signal:AbortSignal){if(date!==null)proposalDate(date);await wait(scope,signal,true);const key=`${scope.workspaceId}:${scope.actorId}:expiration:${id}:${submission}`;const {row,replay}=mutationRow(scope,id,revision,key);if(replay)return copyProposal(row);assertMutable(row);failWrite();row.expirationDate=date;row.revision++;submissions.set(key,id);publish();return copyProposal(row);}
  // 기능 : 이메일 호출 없이 목 발송 ID·입력·만료·Sent를 한 번에 저장한다.
  async function send(scope:PreviewScope,id:string,revision:number,input:ProposalEmailDraft,submission:string,signal:AbortSignal){const draft={...input,expiration:{...input.expiration}};await wait(scope,signal,true);const key=`${scope.workspaceId}:${scope.actorId}:send:${id}:${submission}`;const {row,replay}=mutationRow(scope,id,revision,key);if(replay)return copyProposal(row);assertMutable(row);const sentAt=now();const expirationDate=validateProposalEmail(row,draft,sentAt);failWrite();row.deliveries.push({id:`${id}:delivery-${row.deliveries.length+1}`,sentAt,mode:"mock-email",to:draft.to,subject:draft.subject,body:draft.body,expirationDate,brandColor:row.branding.defaults.color,brandName:"bonsai"});row.expirationDate=expirationDate;row.status="Sent";row.revision++;submissions.set(key,id);publish();return copyProposal(row);}
  // 기능 : 수락·보관 문서는 날짜와 재발송까지 읽기 전용으로 보호한다.
  function assertMutable(row:Proposal){if(row.status==="Accepted"||row.archivedAt!==null)throw new Error("Accepted or archived proposals are read-only.");}
  // 기능 : 기존 패키지 ID만 내부 수락에 기록하며 결제·서명·발송은 실행하지 않는다.
  async function accept(scope:PreviewScope,id:string,revision:number,packageIds:string[],submission:string,signal:AbortSignal){const selected=[...new Set(packageIds)];await wait(scope,signal,true);const key=`${scope.workspaceId}:${scope.actorId}:accept:${id}:${submission}`;const {row,replay}=mutationRow(scope,id,revision,key);if(replay)return copyProposal(row);assertMutable(row);if(row.status!=="Sent")throw new Error("Send this proposal before marking it accepted at this time.");if(!selected.length||selected.some(packageId=>!row.packages.some(item=>item.id===packageId)))throw new Error("Select at least one package belonging to this proposal.");failWrite();row.acceptance={mode:"internal",actorId:scope.actorId,packageIds:selected,acceptedAt:now()};row.status="Accepted";row.revision++;submissions.set(key,id);publish();return copyProposal(row);}
  // 기능 : 업무 상태·내용·금액을 유지하고 보관 여부만 별도로 한 번 기록한다.
  async function archive(scope:PreviewScope,id:string,revision:number,submission:string,signal:AbortSignal){await wait(scope,signal,true);const key=`${scope.workspaceId}:${scope.actorId}:archive:${id}:${submission}`;const {row,replay}=mutationRow(scope,id,revision,key);if(replay||row.archivedAt!==null)return copyProposal(row);failWrite();row.archivedAt=now();row.revision++;submissions.set(key,id);publish();return copyProposal(row);}
  // 기능 : 장애 전환은 저장값과 분리해 진행 요청만 교체한다.
  function setScenario(scenario:Scenario){generation++;failed=false;state={...state,contextRevision:generation,scenario};publish();}
  // 기능 : 같은 탭 로그아웃은 저장값을 보존하고 Reset만 문서 원본을 초기화한다.
  function onScope(){const next=runtime.getSnapshot();generation++;failed=false;state={...state,contextRevision:generation,scenario:"normal"};if(next.resetGeneration!==previous.resetGeneration){workspaces.clear();submissions.clear();sequence=0;}previous=next;publish();}
  // 기능 : 회사·고객·프로젝트 변경 조회를 연결하되 문서 snapshot을 소급 수정하지 않는다.
  function connect(){previous=runtime.getSnapshot();const disconnect=[runtime.subscribe(onScope),clients.subscribe(publish),projects.subscribe(publish),company.subscribe(publish)];return function cleanup(){disconnect.forEach(stop=>stop());};}
  // 기능 : 저장소 구독자를 앱 수명에 등록한다.
  function subscribe(listener:()=>void){listeners.add(listener);return function cleanup(){listeners.delete(listener);};}
  // 기능 : 외부 구독에 안정된 버전을 제공한다.
  function getSnapshot(){return state;}
  return {connect,subscribe,getSnapshot,setScenario,read,current,create,addService,saveItem,saveStyle,setExpiration,send,accept,archive,now};
}
