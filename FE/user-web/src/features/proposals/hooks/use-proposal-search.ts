import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useProposalComposition } from "./use-proposal-composition";
import type { useProposals } from "./use-proposals";

// 기능 : 검색의 연속 입력·조합을 URL 적용과 분리하고 이전 방문의 예약을 폐기한다.
export function useProposalSearch(value:string,query:ReturnType<typeof useProposals>,apply:(value:string)=>void){
 const [draft,setDraft]=useState(value);const latest=useRef(value);const ticket=useRef(0);const composition=useProposalComposition(query.entry.key,query.entry.isCurrent);
 // 기능 : 같은 처리 구간의 마지막 검색만 현재 방문에 반영한다.
 function schedule(){const id=++ticket.current;queueMicrotask(function commit(){if(id===ticket.current&&query.entry.isCurrent()&&!composition.blocked()&&latest.current!==value)apply(latest.current);});}
 // 기능 : 렌더 전 연속 검색을 보존한다.
 function change(next:string){if(!query.entry.isCurrent())return;latest.current=next;setDraft(next);if(!composition.blocked())schedule();}
 // 기능 : 조합 확정 후 검색을 예약한다.
 function end(){composition.end();schedule();}
 // 기능 : 초점 이탈 시 미완료 조합과 최신 검색을 정리한다.
 function blur(){if(!query.entry.isCurrent())return;composition.clear();schedule();}
 // 기능 : 조합 확정 키를 검색 외 제어로 전달하지 않는다.
 function keyDown(event:KeyboardEvent){if(event.keyCode===229)composition.confirm();if(event.key==='Enter'&&(event.nativeEvent.isComposing||composition.blocked()))event.preventDefault();}
 // 기능 : 종료된 방문의 예약 검색을 무효화한다.
 function invalidate(){ticket.current++;}
 useEffect(function reset(){ticket.current++;latest.current=value;setDraft(value);return invalidate;},[value,query.entry.key]);
 return {draft,change,start:composition.start,end,blur,keyDown};
}
