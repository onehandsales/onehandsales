import { useRef, useState } from "react";
import type { PreviewScope } from "@/features/preview";
import type { FormResponse } from "../model/form-types";
import { useFormStore } from "../data/form-context";
import { useFormMutation } from "./use-form-mutation";
// 기능 : 응답 삭제 확정과 후속 조회를 분리하여 재시도가 다른 쓰기를 만들지 않게 한다.
export function useResponseDeletion(response:FormResponse,scope:PreviewScope,canWrite:()=>boolean,onDeleted:()=>void){
 const {store}=useFormStore();const mutation=useFormMutation();const intent=useRef(crypto.randomUUID());const committed=useRef(false);const [saved,setSaved]=useState(false);const status=useRef<HTMLDivElement>(null);
 // 기능 : 현재 확정 삭제의 같은 ID 조회만 재실행한다.
 async function lookup(){if(!mutation.isCurrent()||!committed.current||mutation.isBusy())return;const owner=document.activeElement;if(status.current?.contains(owner))status.current.focus();const result=await mutation.run(async()=>{if(store.response(scope,response.formId,response.id))throw new Error("The response is still present. Retry deletion lookup.");return true;});if(result&&mutation.isCurrent())onDeleted();}
 // 기능 : 현재 권한·조회로 첫 삭제만 실행하고 확정 뒤에는 조회로 복구한다.
 async function remove(){if(!mutation.isCurrent()||!canWrite()||committed.current||mutation.isBusy())return;const owner=document.activeElement;const owned=owner===document.body||!!status.current?.parentElement?.contains(owner);const result=await mutation.run(async signal=>{await store.deleteResponse(scope,response.formId,response.id,intent.current,signal);return true;});if(!result||!mutation.isCurrent())return;committed.current=true;setSaved(true);if(owned&&(document.activeElement===owner||document.activeElement===document.body))status.current?.focus();await lookup();}
 return {...mutation,remove,lookup,saved,status};
}
