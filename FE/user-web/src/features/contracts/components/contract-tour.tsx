import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { useContracts } from "../hooks/use-contracts";
import type { Contract } from "../model/contract-types";
const messages = [<>This is your draft contract.<br/>It has been reviewed by top contract lawyers and thousands of contractors.</>,<>The terms you entered are highlighted below.<br/><br/>You can edit them by clicking the highlighted text.</>,<>E-sign your contract when ready.<br/><br/>Once finished, you can send it to be counter-signed online.</>];
// 기능 : 비모달 계약 투어의 이동과 사용자별 종료 상태를 문서 저장과 분리한다.
export function ContractTour({row,isActive}:{row:Contract;isActive():boolean}) {const query=useContracts();const state=query.store.tour(query.scope,row.id);const panel=useRef<HTMLDivElement>(null);
  const consumed=useRef<string|null>(null); const owner=useRef<Element|null>(null); const focused=useRef<string|null>(null); const token=`${query.state.version}:${state.step}:${state.closed}`;
  // 기능 : 비모달 안내는 처음의 유실 초점 또는 현재 조작에서 소유한 초점만 이동한다.
  useEffect(function focusStep(){if(state.closed||focused.current===token||!isActive()||!query.isCurrent()||query.isError||query.isFetching)return;focused.current=token;const active=document.activeElement;if(active===document.body||active===owner.current||active?.id==="main-content")panel.current?.focus();});
  // 기능 : 이전 투어 단계·조회·방문의 제어를 차단하고 종료와 계약 저장을 분리한다.
  function move(action:"next"|"back"|"close"|"finish"){
    if(!isActive()||!query.isCurrent()||query.isError||query.isFetching||state.closed||consumed.current===token)return;
    const latest=query.store.tour(query.scope,row.id);if(latest.step!==state.step||latest.closed)return;
    consumed.current=token;const active=document.activeElement;owner.current=panel.current?.contains(active)?active:null;
    query.store.moveTour(query.scope,row.id,action);
    if((action==="close"||action==="finish")&&(active===document.body||owner.current))document.querySelector<HTMLElement>('.contract-paper-area .contract-document h1')?.focus();
  }
  if(state.closed||row.type!=="Standardized")return null;
  return <div ref={panel} role="dialog" aria-label="Contract guide" tabIndex={-1} className={`contract-tour contract-tour-${state.step}`} onKeyDown={event=>{if(event.key==="Escape"){event.preventDefault();move("close");}}}><button className="contract-tour-close" disabled={query.isFetching||query.isError} aria-label="Close contract guide" onClick={()=>move("close")}><X size={20}/></button><p>{messages[state.step]}</p><small>{state.step===0?"Recorded product tour copy; this local mock has not received legal review.":state.step===1?"The recorded field editing controls are not available in this preview.":"This preview only supports a local author signature."}</small><footer>{state.step>0&&<button disabled={query.isFetching||query.isError} onClick={()=>move("back")}>Back</button>}<button disabled={query.isFetching||query.isError} className="contract-primary" onClick={()=>move(state.step===2?"finish":"next")}>{state.step===2?"Finish":"Next"}</button></footer></div>;}
