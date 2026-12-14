import { useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useFormStore } from "../data/form-context";
import { copyPublished } from "../model/form-values";
import { copySubmission, emptyFormSubmission, submissionIssues } from "../model/form-response";
import type { FormAnswer, FormReceipt, FormSubmission, PublicForm } from "../model/form-types";
import { useFormMutation } from "./use-form-mutation";
import { useFormComposition } from "./use-form-composition";
// 기능 : 답변 의도·현재 입력·확정 영수증을 분리하여 늦은 완료와 중복 제출을 막는다.
export function useFormResponse(form:PublicForm,shareId:string|null,canUse:()=>boolean,ready:()=>boolean){
 const {store}=useFormStore();const location=useLocation();const navigate=useNavigate();const mutation=useFormMutation();const [snapshot]=useState(()=>copyPublished(form.published));
 const intent=useRef(typeof location.state?.formSubmissionIntent==="string"?location.state.formSubmissionIntent:`visit-${location.key}`);
 const [draft,setDraft]=useState<FormSubmission>(()=>({...emptyFormSubmission(),shareId}));const latest=useRef(draft);const [errors,setErrors]=useState<Record<string,string>>({});const [generation,setGeneration]=useState(0);const epoch=useRef(0);const token=generation;
 const [initial]=useState(()=>{try{return {saved:store.receipt(form.workspaceId,form.id,intent.current),checked:true};}catch{return {saved:null,checked:false};}});
 const needsLookup=useRef(!initial.checked);const [saved,setSaved]=useState(initial.saved);const result=useRef<FormReceipt|null>(initial.saved);const [checked,setChecked]=useState(initial.checked);const [committed,setCommitted]=useState(!!initial.saved);const [lookupError,setLookupError]=useState(initial.checked?"":"Unable to check this visit's receipt. Retry receipt lookup.");
 const fileErrors=useRef<Record<string,string>>({});const status=useRef<HTMLDivElement>(null);const focusOwner=useRef<Element|null>(null);const composition=useFormComposition(mutation.entry.key, current);
 // 기능 : 초안 지우기와 새 게시본 이후 이전 입력 콜백을 즉시 폐기한다.
 function current(){return mutation.isCurrent()&&canUse()&&epoch.current===token;}
 // 기능 : 연속 필드 입력은 렌더 전 최신 전체 초안에 적용한다.
 function change(values:Partial<FormSubmission>){if(!current()||mutation.isBusy()||result.current||!checked)return;latest.current={...latest.current,...values};setDraft(latest.current);}
 // 기능 : 같은 질문의 연속 선택도 최신 답변에서 계산한다.
 function answer(id:string,value:FormAnswer|((previous:FormAnswer|undefined)=>FormAnswer)){if(!current()||mutation.isBusy()||result.current||!checked)return;const previous=latest.current.answers[id];change({answers:{...latest.current.answers,[id]:typeof value==="function"?value(previous):value}});}
 // 기능 : 잘못된 파일 교체 오류를 기존 첨부와 분리하여 다음 제출에도 검사한다.
 function fileIssue(id:string,error:string){if(!current()||mutation.isBusy()||result.current)return;if(error)fileErrors.current[id]=error;else delete fileErrors.current[id];}
 // 기능 : 자신이 소유한 입력 초점만 완료 또는 실패 상태로 이동한다.
 function focusStatus(){if(current()&&(document.activeElement===focusOwner.current||document.activeElement===document.body))status.current?.focus();}
 // 기능 : 확정 후 오류는 제출 없이 동일 의도의 영수증만 다시 확인한다.
 async function lookup(){if(!current()||mutation.isBusy()||!needsLookup.current)return;if(status.current?.contains(document.activeElement))focusOwner.current=document.activeElement;setLookupError("");const verified=await mutation.run(async()=>{const value=store.receipt(form.workspaceId,form.id,intent.current);if(result.current&&value?.id!==result.current.id)throw new Error("Receipt not available yet.");return {value};});if(!current())return;if(verified){needsLookup.current=false;setChecked(true);setSaved(verified.value);if(verified.value){result.current=verified.value;setCommitted(true);}}else setLookupError(result.current?"Response is saved. Retry receipt lookup without submitting again.":"Unable to check this visit's receipt. Retry receipt lookup.");focusStatus();}
 // 기능 : 각 유효 제출의 불변 입력을 저장하고 확정 이후에는 조회만 허용한다.
 async function submit(){if(!current()||!ready()||composition.blocked()||mutation.isBusy()||result.current||!checked)return;const input=copySubmission(latest.current);const issues={...submissionIssues(snapshot,input),...fileErrors.current};setErrors(issues);const first=Object.keys(issues)[0];if(first){(document.getElementById(`answer-${first}`) ?? status.current)?.focus();return;}focusOwner.current=document.activeElement;const value=await mutation.run(signal=>store.submitResponse(form.workspaceId,form.id,snapshot.version,input,intent.current,signal));if(!value||!current())return;result.current=value;needsLookup.current=true;setCommitted(true);await lookup();}
 // 기능 : 명시적인 추가 응답만 새 의도로 같은 공개 문맥을 연다.
 function startAnother(){if(!current()||!saved||mutation.isBusy())return;epoch.current++;void navigate({pathname:location.pathname,search:location.search,hash:location.hash},{replace:true,state:{...location.state,formSubmissionIntent:crypto.randomUUID()}});}
 // 기능 : 지우기는 현재 진행 요청·입력·파일 오류만 폐기하고 방문 제출 식별자는 보존한다.
 function cancel(){if(!current()||result.current||!checked)return;mutation.cancel();composition.clear();epoch.current++;setGeneration(epoch.current);latest.current={...emptyFormSubmission(),shareId};setDraft(latest.current);fileErrors.current={};setErrors({});}
 return {...mutation,submissionIntent:intent.current,snapshot,draft,change,answer,fileIssue,errors,saved,submit,startAnother,cancel,composition,current,generation,committed,checked,lookup,lookupError,status,blocked:mutation.pending||committed||!checked||!ready()};
}
