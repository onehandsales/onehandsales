import { useEffect, useRef, useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { useContracts } from "../hooks/use-contracts";
import { useContractMutation } from "../hooks/use-contract-mutation";
import type { Contract } from "../model/contract-types";
// 기능 : 이름 입력 미리보기와 작성자 목 서명 확정을 분리하고 이탈·IME·중복을 차단한다.
export function ContractSignatureDialog({row,onClose,onDone}:{row:Contract;onClose():void;onDone():void}) {
  const [name,setName]=useState("");const [intent]=useState(()=>crypto.randomUUID());const query=useContracts();const mutation=useContractMutation();const composing=useRef(false);const error=useRef<HTMLParagraphElement>(null);
  // 기능 : 저장 실패 시 보존된 이름을 고칠 수 있도록 오류에 초점을 준다.
  useEffect(function focusFailure(){if(mutation.error)error.current?.focus();},[mutation.error]);
  // 기능 : 조합이 끝난 명시적 Confirm에서만 현재 계약·작성자 ID로 저장한다.
  async function confirm(){if(composing.current||!query.isCurrent()||query.isError||query.isFetching)return;const result=await mutation.run(signal=>query.store.sign(query.scope,row.id,row.revision,name,intent,signal));if(result)onDone();}
  return <Dialog title="Sign Contract" className="contract-sign-dialog" onClose={()=>{mutation.cancel();onClose();}}><form onCompositionStart={()=>{composing.current=true;}} onCompositionEnd={()=>{composing.current=false;}} onKeyDown={event=>{if(event.key==="Enter"&&(composing.current||event.nativeEvent.isComposing||event.keyCode===229))event.preventDefault();}} onSubmit={event=>{event.preventDefault();void confirm();}}><fieldset disabled={mutation.pending||query.isError||query.isFetching}><div className="contract-sign-columns"><div><label>Type your legal name to complete signature:<input aria-label="Contract signature name" autoComplete="off" placeholder={row.authorName} value={name} maxLength={200} onChange={event=>setName(event.target.value)}/></label><p>I, <strong>{row.authorName}</strong> ({row.authorEmail}), confirm this local preview signature. Confirm Signature saves a mock record only; it does not create an electronic signature or legal evidence.</p>{mutation.error&&<p ref={error} tabIndex={-1} role="alert">{mutation.error}</p>}</div><div className="contract-sign-preview"><header>SIGNATURE PREVIEW</header><div><span className="contract-sign-script" data-signature-preview>{name.trim()}</span><span>{row.basics.throughCompany?row.basics.companyName:row.basics.representative}</span><span>{row.authorName}</span><span>{row.authorEmail}</span></div></div></div><footer><button className="contract-primary" type="submit" disabled={!name.trim()||!query.editable||row.authorId!==query.scope.actorId}>{mutation.pending?"Confirming…":"Confirm Signature"}</button></footer></fieldset></form></Dialog>;
}
