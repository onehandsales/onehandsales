import { useEffect, useId, useRef, useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { useContracts } from "../hooks/use-contracts";
import { useContractComposition } from "../hooks/use-contract-composition";
import { useContractMutation } from "../hooks/use-contract-mutation";
import type { Contract } from "../model/contract-types";
// 기능 : 전환 snapshot과 확정 결과를 조회에서 분리하고 현재 모달의 요청만 반영한다.
export function ContractConversion({row,onClose,onDone}:{row:Contract;onClose():void;onDone():void}) {
  const descriptionId=useId();const query=useContracts();const mutation=useContractMutation();const [snapshot]=useState(()=>({id:row.id,revision:row.revision,intent:crypto.randomUUID()}));const committed=useRef(false);const owner=useRef<Element|null>(null);const error=useRef<HTMLParagraphElement>(null);
  const composition=useContractComposition(query.entry.key,mutation.current);
  const ready=query.isCurrent()&&!query.isError&&!query.isFetching&&query.editable&&row.status==="Drafted"&&row.type==="Standardized";
  // 기능 : 요청 오류는 외부 초점을 보존하고 현재 모달이 소유한 경우만 알린다.
  useEffect(function focusFailure(){if(mutation.error&&mutation.current()&&(document.activeElement===owner.current||document.activeElement===document.body))error.current?.focus();},[mutation]);
  // 기능 : 이전 닫기는 새 모달이나 새 요청에 적용하지 않는다.
  function close(){if(mutation.close())onClose();}
  // 기능 : 첫 유효 전환만 실행하고 확정 이후에는 재조회 실패와 별개로 완료한다.
  async function confirm(){if(!ready||!query.isCurrent()||!mutation.current()||mutation.locked()||committed.current||composition.blocked())return;owner.current=document.activeElement;const result=await mutation.run(async signal=>{const saved=await query.store.convert(query.scope,snapshot.id,snapshot.revision,snapshot.intent,signal);committed.current=true;return saved;});if(result)onDone();}
  return <Dialog title="Convert Contract Type" className="contract-conversion" onClose={close}><form aria-describedby={descriptionId} onCompositionStart={composition.start} onCompositionEnd={composition.end} onKeyDown={event=>{if(event.key==="Enter"&&(composition.blocked()||event.nativeEvent.isComposing||event.keyCode===229)){composition.confirm();event.preventDefault();}}} onSubmit={event=>{event.preventDefault();void confirm();}}><div id={descriptionId} className="contract-conversion-warning"><p>By converting this contract, you will be able to edit the entire contract. However, structured editing will be unavailable.</p><p>This action cannot be undone.</p></div><small>Type conversion is supported here. The unrecorded text editing tools are unavailable in this preview.</small>{mutation.error&&<p ref={error} role="alert" tabIndex={-1}>{mutation.error}</p>}<button type="submit" className="contract-primary" disabled={mutation.pending||!ready}>{mutation.pending?"Converting…":"Confirm Change"}</button></form></Dialog>;
}
