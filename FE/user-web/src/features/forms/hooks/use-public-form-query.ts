import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useFormStore } from "../data/form-context";
import { useFormEntry } from "./use-form-entry";
import type { PublicForm } from "../model/form-types";

// 기능 : 공개 게시 조회와 답변 방문을 분리하고 정상 publish 중 초안을 유지한다.
export function usePublicFormQuery(workspaceId: string, formId: string) {
  const { store, state } = useFormStore(); const entry = useFormEntry(); const client = useQueryClient();
  const status = useRef<HTMLDivElement>(null); const retained = useRef<{key:string;data:PublicForm}|null>(null);
  const [reload,setReload] = useState(0); const epoch=useRef(0); const panel=reload;
  const key=["public-form",workspaceId,formId,state.contextRevision,state.version,entry.key];
  const query=useQuery({queryKey:key,queryFn:({signal})=>store.readPublic(workspaceId,formId,AbortSignal.any([signal,entry.lifetime.controller.signal])),retry:false,gcTime:0});
  useEffect(function retain(){if(query.isSuccess&&entry.isCurrent())retained.current={key:entry.key,data:query.data};},[query.isSuccess,query.data,entry]);
  // 기능 : 이전 방문·게시 조회의 제어를 현재 결과로 사용하지 않는다.
  function current(){const value=client.getQueryState(key);return entry.isCurrent()&&store.getSnapshot()===state&&value?.fetchStatus==="idle"&&value.data===query.data&&value.error===query.error&&value.dataUpdatedAt===query.dataUpdatedAt&&value.errorUpdatedAt===query.errorUpdatedAt;}
  // 기능 : 명시적 새 게시본 열기 직후 이전 답변 제어도 즉시 차단한다.
  function canUse(){return entry.isCurrent()&&epoch.current===panel;}
  // 기능 : 현재 실패 조회만 재시도하며 상태 영역이 소유한 초점을 유지한다.
  function retry(){if(!query.isError||!current())return;if(status.current?.contains(document.activeElement))status.current.focus();return query.refetch();}
  // 기능 : 조회된 최신 게시본만 새 답변 초안으로 열고 같은 제출 의도는 보존한다.
  function reloadPublished(){if(!canUse()||!query.isSuccess||!current())return;epoch.current++;setReload(epoch.current);}
  return {...query,entry,status,retry,canUse,ready:()=>query.isSuccess&&current(),reloadPublished,panelKey:`${entry.key}:${reload}`,form:query.data??(retained.current?.key===entry.key?retained.current.data:undefined)};
}
