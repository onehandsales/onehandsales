import { useEffect, useRef, useState } from "react";
import type { PreviewScope } from "@/features/preview";
import { useFormStore } from "../data/form-context";
import type { WorkspaceForm } from "../model/form-types";
import { useFormMutation } from "./use-form-mutation";
import { useFormComposition } from "./use-form-composition";
type Target={revision:number;settingsRevision:number;intent:string;saved?:WorkspaceForm};
// 기능 : 게시 확인의 대상·첫 의도·확정 결과와 복귀 초점을 독립적으로 소유한다.
export function useFormPublication(form:WorkspaceForm,scope:PreviewScope,canPublish:()=>boolean,canRead:()=>boolean){
  const {store}=useFormStore();const mutation=useFormMutation();const [target,setTarget]=useState<Target|null>(null);const active=useRef<Target|null>(null);const [error,setError]=useState("");const [lookup,setLookup]=useState(false);const trigger=useRef<HTMLButtonElement>(null);const status=useRef<HTMLDivElement>(null);const focus=useRef<{owner:Element|null;to:"trigger"|"status"}|null>(null);
  const composition=useFormComposition(mutation.entry.key,mutation.isCurrent);
  // 기능 : 이전 확인·닫기·Retry는 현재 열림과 같은 대상일 때만 허용한다.
  function current(){return mutation.isCurrent() && !!target && active.current===target;}
  // 기능 : 닫기나 완료 시 소유 초점만 현재 조회의 진입점으로 돌린다.
  function requestFocus(to:"trigger"|"status"){const owner=document.activeElement;if(owner===document.body||owner?.closest(".form-publish-dialog"))focus.current={owner,to};}
  // 기능 : 게시 조회가 준비될 때까지 복귀 초점을 기다리고 외부 이동은 보존한다.
  useEffect(function restoreFocus(){const value=focus.current;if(!value||!mutation.isCurrent()||mutation.pending)return;const node=value.to==="trigger"?trigger.current:status.current;if(!node||node.matches(":disabled")||(value.to==="trigger"&&!canRead()))return;focus.current=null;if(document.activeElement===value.owner||document.activeElement===document.body)node.focus();});
  // 기능 : 편집기 해제는 확인 대상과 예약 초점만 폐기한다.
  useEffect(function dispose(){return function cleanup(){active.current=null;focus.current=null;};},[]);
  // 기능 : 새 확인은 저장된 두 revision을 고정하며 렌더 전 중복 열기를 차단한다.
  function open(){if(!mutation.isCurrent()||active.current||mutation.isBusy()||!canPublish()||composition.blocked())return;mutation.cancel();const next={revision:form.revision,settingsRevision:form.settingsRevision,intent:crypto.randomUUID()};active.current=next;setTarget(next);setError("");setLookup(false);}
  // 기능 : 취소는 현재 요청만 중단하고 확정된 게시본은 보존한다.
  function close(){if(!current())return;requestFocus("trigger");mutation.cancel();active.current=null;setTarget(null);setError("");setLookup(false);composition.clear();}
  // 기능 : 이미 게시된 결과는 동일 ID의 게시 버전 조회로만 복구한다.
  function verify(){if(!current()||!target?.saved?.published)return;try{const saved=store.current(scope,form.id);if(!saved?.published||saved.published.version<target.saved.published.version)throw new Error("Published form lookup unavailable.");close();}catch(reason){setLookup(true);setError(`Form is published. ${reason instanceof Error?reason.message:"Retry the published form lookup."}`);requestFocus("status");}}
  // 기능 : 첫 확인의 저장 구성만 게시하고 후속 조회 실패가 재게시를 만들지 않게 한다.
  async function confirm(){if(!current()||!target||target.saved||mutation.isBusy()||!canPublish()||composition.blocked())return;const result=await mutation.run(signal=>store.publishForm(scope,form.id,target.revision,target.settingsRevision,target.intent,signal));if(!current())return;if(result){target.saved=result;verify();}else requestFocus("status");}
  return {target,open,close,confirm,verify,lookup,error:error||mutation.error,pending:mutation.pending,trigger,status,composition,isCurrent:mutation.isCurrent};
}
