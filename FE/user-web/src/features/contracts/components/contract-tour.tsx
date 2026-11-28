import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { useContracts } from "../hooks/use-contracts";
import type { Contract } from "../model/contract-types";
const messages = [<>This is your draft contract.<br/>It has been reviewed by top contract lawyers and thousands of contractors.</>,<>The terms you entered are highlighted below.<br/><br/>You can edit them by clicking the highlighted text.</>,<>E-sign your contract when ready.<br/><br/>Once finished, you can send it to be counter-signed online.</>];
// 기능 : 비모달 계약 투어의 이동과 사용자별 종료 상태를 문서 저장과 분리한다.
export function ContractTour({row}:{row:Contract}) {const query=useContracts();const state=query.store.tour(query.scope,row.id);const panel=useRef<HTMLDivElement>(null);
  // 기능 : 투어 단계가 바뀌면 새 안내를 읽도록 초점을 두되 비모달 탐색을 유지한다.
  useEffect(function focusStep(){if(!state.closed)panel.current?.focus();},[state.step,state.closed]);
  // 기능 : 종료 뒤 문서 제목으로 초점을 복귀하고 계약 데이터는 유지한다.
  function move(action:"next"|"back"|"close"|"finish"){query.store.moveTour(query.scope,row.id,action);if(action==="close"||action==="finish")document.querySelector<HTMLElement>('.contract-document h1')?.focus();}
  if(state.closed||row.type!=="Standardized")return null;
  return <div ref={panel} role="dialog" aria-label="Contract guide" tabIndex={-1} className={`contract-tour contract-tour-${state.step}`} onKeyDown={event=>{if(event.key==="Escape"){event.preventDefault();move("close");}}}><button className="contract-tour-close" aria-label="Close contract guide" onClick={()=>move("close")}><X size={20}/></button><p>{messages[state.step]}</p><small>{state.step===0?"Recorded product tour copy; this local mock has not received legal review.":state.step===1?"The recorded field editing controls are not available in this preview.":"This preview only supports a local author signature."}</small><footer>{state.step>0&&<button onClick={()=>move("back")}>Back</button>}<button className="contract-primary" onClick={()=>move(state.step===2?"finish":"next")}>{state.step===2?"Finish":"Next"}</button></footer></div>;}
