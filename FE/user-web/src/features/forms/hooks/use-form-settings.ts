import { useCallback, useEffect, useRef, useState } from "react";
import type { PreviewScope } from "@/features/preview";
import { useFormStore } from "../data/form-context";
import { formColorFields, settingsIssue, validFormColor } from "../model/form-settings";
import type { FormSettings, WorkspaceForm } from "../model/form-types";
import { copySettings } from "../model/form-values";
import { useFormMutation } from "./use-form-mutation";
import { useFormComposition } from "./use-form-composition";
// 기능 : 독립 설정 초안·첫 유효 저장·확정 결과 조회와 취소 수명을 소유한다.
export function useFormSettings(row: WorkspaceForm, scope: PreviewScope, canWrite: () => boolean) {
  const {store}=useFormStore(); const mutation=useFormMutation(); const [draft,setDraft]=useState(()=>copySettings(row.settings)); const latest=useRef(draft); const revision=useRef(row.settingsRevision); const changed=useRef(false);
  const [dirty,setDirty]=useState(false); const [validation,setValidation]=useState(""); const [message,setMessage]=useState(""); const [resetKey,setResetKey]=useState(0); const epoch=useRef(0);
  const attempt=useRef<{settings:FormSettings;revision:number;intent:string;saved?:WorkspaceForm}|null>(null); const [lookup,setLookup]=useState(false);
  const focus=useRef<{id:string;owner:Element|null}|null>(null); const temporary=useRef(new Map<string,string>());
  const composition=useFormComposition(mutation.entry.key,mutation.isCurrent);
  // 기능 : 실제 방문과 취소 세대가 일치하는 설정 제어만 허용한다.
  function isCurrent() { return mutation.isCurrent() && epoch.current===resetKey; }
  // 기능 : 현재 조회·권한·동기 잠금과 확정 결과 복구 상태를 확인한다.
  function canChange() { return isCurrent() && canWrite() && !mutation.isBusy() && !attempt.current?.saved; }
  // 기능 : 색 임시 오류는 설정 원본과 분리하며 독립 이미지 선택을 막지 않는다.
  const colorIssue=useCallback(function colorIssue(key:string, issue:string) { if(issue) temporary.current.set(key,issue); else temporary.current.delete(key); },[]);
  // 기능 : 외부 초점을 보존하면서 현재 편집기의 오류·완료 대상만 예약한다.
  function focusField(id:string) { const owner=document.activeElement; if(owner===document.body || owner?.closest("[data-form-editor]")) focus.current={id,owner}; }
  // 기능 : 현재 저장 종료 뒤 활성 초점 소유자가 유지된 경우에만 오류·완료 대상으로 이동한다.
  useEffect(function restoreFocus() { const value=focus.current; if(!value || mutation.pending || !mutation.isCurrent()) return; const node=document.getElementById(value.id); if(!node || node.matches(":disabled")) return; focus.current=null; if(document.activeElement===value.owner || document.activeElement===document.body) node.focus(); });
  // 기능 : 설정 편집기 해제 시 남은 초점 예약과 색 오류 참조를 비운다.
  useEffect(function dispose() { const issues=temporary.current; return function cleanup(){focus.current=null; issues.clear();}; },[]);
  // 기능 : 연속 변경을 최신 설정에 합치고 수정은 새로운 저장 의도로 처리한다.
  function change(patch:Partial<FormSettings>|((value:FormSettings)=>FormSettings)) { if(!canChange()) return; const next=typeof patch==="function"?patch(latest.current):{...latest.current,...patch}; if(next===latest.current)return; mutation.cancel(); attempt.current=null; latest.current=next; changed.current=true; setDraft(next); setDirty(true); setMessage("");setValidation(""); }
  // 기능 : 설정 취소는 내용 초안과 게시본을 유지하고 색·파일 임시 상태만 폐기한다.
  function cancel() { if(!isCurrent())return; mutation.cancel(); try{const saved=store.current(scope,row.id);if(!saved)throw new Error("Saved settings unavailable.");latest.current=copySettings(saved.settings);revision.current=saved.settingsRevision;setDraft(latest.current);changed.current=false;setDirty(false);attempt.current=null;setLookup(false);setValidation("");setMessage("");temporary.current.clear();epoch.current++;setResetKey(epoch.current);composition.clear();focusField("form-content-status");}catch(reason){setValidation(reason instanceof Error?reason.message:"Unable to load settings.");} }
  // 기능 : 저장 후 확인 오류는 같은 ID 조회만 복구하며 설정 저장을 반복하지 않는다.
  function verifySaved() {const target=attempt.current;if(!isCurrent()||!target?.saved)return;try{const saved=store.current(scope,row.id);if(!saved||saved.settingsRevision<target.saved.settingsRevision)throw new Error("Saved settings lookup unavailable.");latest.current=copySettings(saved.settings);revision.current=saved.settingsRevision;setDraft(latest.current);changed.current=false;setDirty(false);setLookup(false);setValidation("");setMessage("Settings saved");attempt.current=null;epoch.current++;setResetKey(epoch.current);}catch(reason){setLookup(true);setValidation(`Settings are saved. ${reason instanceof Error?reason.message:"Retry the saved settings lookup."}`);}focusField("form-content-status");}
  // 기능 : 최초 유효 설정·revision·의도를 고정하고 조합 종료 직후 제출을 차단한다.
  async function save(){if(!canChange()||composition.blocked()||!changed.current)return;const issue=temporary.current.values().next().value||settingsIssue(latest.current);setValidation(issue);if(issue){const field=formColorFields.find(value=>!validFormColor(latest.current[value.key]));focusField(temporary.current.keys().next().value ?? (field?`form-color-${field.key}`:"form-content-status"));return;}const target=attempt.current??{settings:copySettings(latest.current),revision:revision.current,intent:crypto.randomUUID()};attempt.current=target;const saved=await mutation.run(signal=>store.saveSettings(scope,row.id,target.settings,target.revision,target.intent,signal));if(!isCurrent()||attempt.current!==target)return;if(saved){target.saved=saved;changed.current=false;setDirty(false);verifySaved();}else focusField("form-content-status");}
  // 기능 : 렌더 전 변경도 게시 확인 경계에 즉시 알린다.
  function isDirty() { return changed.current; }
  return {isDirty,draft,dirty,change,cancel,save,composition,pending:mutation.pending,error:validation||mutation.error,message,resetKey,lookup,verifySaved,canChange,isCurrent,colorIssue};
}
