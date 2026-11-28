import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { usePreviewEnvironment } from "@/features/preview";
import { useProposalStore } from "../data/proposal-context";
// 기능 : 제안서 목록과 연결 객체 선택지를 실행 문맥별로 조회한다.
export function useProposals(){const {state:preview}=usePreviewEnvironment();const {store,state}=useProposalStore();if(!preview.session||!preview.workspaceId)throw new Error("Proposal workspace required");const scope={actorId:preview.session.id,workspaceId:preview.workspaceId,revision:preview.revision};const query=useQuery({queryKey:["proposals",scope.actorId,scope.workspaceId,scope.revision,state.scenario,state.version],queryFn:({signal})=>store.read(scope,signal),placeholderData:keepPreviousData,gcTime:0,retry:false});return {...query,store,state,scope,editable:preview.session.role==="owner"&&state.scenario!=="denied"};}
