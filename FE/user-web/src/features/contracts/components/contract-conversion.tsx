import { useEffect, useRef, useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { useContracts } from "../hooks/use-contracts";
import { useContractMutation } from "../hooks/use-contract-mutation";
import type { Contract } from "../model/contract-types";
// 기능 : 비가역 전환 경고·확정·취소를 실제 유형 저장과 연결한다.
export function ContractConversion({row,onClose,onDone}:{row:Contract;onClose():void;onDone():void}) {const query=useContracts();const mutation=useContractMutation();const [intent]=useState(()=>crypto.randomUUID());const error=useRef<HTMLParagraphElement>(null);
  // 기능 : 실패 안내에 초점을 두고 같은 전환 의도로 재시도하게 한다.
  useEffect(function focusFailure(){if(mutation.error)error.current?.focus();},[mutation.error]);
  // 기능 : 전환 완료를 확인한 경우만 모달을 닫고 성공 표시를 노출한다.
  async function confirm(){const result=await mutation.run(signal=>query.store.convert(query.scope,row.id,row.revision,intent,signal));if(result)onDone();}
  return <Dialog title="Convert Contract Type" className="contract-conversion" onClose={()=>{mutation.cancel();onClose();}}><div className="contract-conversion-warning"><p>By converting this contract, you will be able to edit the entire contract. However, structured editing will be unavailable.</p><p>This action cannot be undone.</p></div><small>Type conversion is supported here. The unrecorded text editing tools are unavailable in this preview.</small>{mutation.error&&<p ref={error} role="alert" tabIndex={-1}>{mutation.error}</p>}<button className="contract-primary" disabled={mutation.pending||!query.editable} onClick={()=>void confirm()}>{mutation.pending?"Converting…":"Confirm Change"}</button></Dialog>;}
