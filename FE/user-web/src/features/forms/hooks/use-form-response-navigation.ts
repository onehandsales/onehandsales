import { useEffect, useRef, useState, type MouseEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useFormEntry } from "./use-form-entry";
import { useFormComposition } from "./use-form-composition";
// 기능 : 응답 목록 조건과 닫기 복귀를 실제 이력·조합·현재 조회 수명에 연결한다.
export function useFormResponseNavigation(canRead:()=>boolean){
  const location=useLocation();const navigate=useNavigate();const entry=useFormEntry();const query=new URLSearchParams(location.search).get("responseSearch")??"";
  const [search,setSearch]=useState<{key:string;value:string}|null>(null);const latest=useRef(query);const ticket=useRef(0);const queued=useRef<string|null>(null);const composition=useFormComposition(entry.key,entry.isCurrent);
  const returning=useRef<{key:string;id:string;owner:Element|null;owned:boolean}|null>(null);
  // 기능 : 응답 검색·정렬·대상만 갱신하고 외부 query/hash/state를 유지한다.
  function update(values:Record<string,string>,replace=false,closing=false){if(!entry.isCurrent()||(!closing&&!canRead()))return;ticket.current++;queued.current=null;const params=new URLSearchParams(location.search);Object.entries(values).forEach(([key,value])=>{if(value)params.set(key,value);else params.delete(key);});void navigate({pathname:location.pathname,search:params.toString(),hash:location.hash},{state:location.state,replace});}
  // 기능 : 현재 조회가 준비되면 같은 처리 구간의 마지막 검색만 URL에 확정한다.
  function schedule(){const token=++ticket.current;queueMicrotask(()=>queueMicrotask(()=>{if(token===ticket.current&&queued.current===entry.key&&entry.isCurrent()&&!composition.blocked()&&canRead()){queued.current=null;if(latest.current!==query)update({responseSearch:latest.current},true);}}));}
  // 기능 : 조합·재조회 중에도 현재 방문의 검색 입력을 유지하고 적용만 예약한다.
  function change(value:string){if(!entry.isCurrent())return;queued.current=entry.key;latest.current=value;setSearch({key:entry.key,value});if(!composition.blocked())schedule();}
  // 기능 : 조합 종료 직후 Enter 보호가 끝난 뒤 최종 검색어를 반영한다.
  function end(){composition.end();schedule();}
  // 기능 : 현재 상세만 닫으며 삭제의 정상 publish 중에도 확정 결과의 복귀를 허용한다.
  function close(){if(!entry.isCurrent())return;const owner=document.activeElement;const id=new URLSearchParams(location.search).get("responseId");const owned=owner===document.body||!!owner?.closest(".form-response-dialog,.form-delete-response");update({responseId:"",responseAction:""},false,true);if(id)returning.current={key:entry.source.getKey(),id,owner,owned};}
  // 기능 : 복귀 대상의 조회가 끝나면 소유 초점만 행으로 돌리고 외부 초점은 보존한다.
  useEffect(function restore(){const value=returning.current;if(!value)return;if(entry.source.getKey()!==value.key){returning.current=null;return;}if(!entry.isCurrent()||!canRead())return;const target=value.owned?(document.getElementById(`response-row-${value.id}`)??document.querySelector<HTMLElement>(".form-editor-toolbar a")):value.owner as HTMLElement|null;if(!target?.isConnected)return;returning.current=null;if(document.activeElement===value.owner||document.activeElement===document.body||document.activeElement?.id==="main-content")target.focus();});
  // 기능 : 이력·검색 조건 전환 시 이전 예약 입력을 무효화한다.
  useEffect(function clearQueue(){latest.current=query; queued.current=null; const queue=ticket; return function dispose(){queue.current++;};},[entry.key,query]);
  // 기능 : 재조회 완료는 그 방문에서 보관한 마지막 입력만 확정하며 초점을 이동하지 않는다.
  useEffect(function flushSearch(){if(queued.current===entry.key&&canRead())schedule();});
  // 기능 : 이전 방문이나 조회의 링크는 기본 라우터 이동도 차단한다.
  function guardLink(event:MouseEvent<HTMLAnchorElement>){if(!entry.isCurrent()||!canRead())event.preventDefault();}
  return {entry,composition,change,end,update,close,guardLink,search:search?.key===entry.key?search.value:query};
}
