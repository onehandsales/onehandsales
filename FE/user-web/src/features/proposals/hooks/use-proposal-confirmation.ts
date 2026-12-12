import type { ProposalNotice } from "../model/proposal-delivery-copy";
import { useEffect, useId, useRef, useState } from "react";
import type { Proposal } from "../model/proposal-types";
import { useProposals } from "./use-proposals";
import { useProposalMutation } from "./use-proposal-mutation";
import { useProposalComposition } from "./use-proposal-composition";

// 기능 : 수락·보관의 대상과 첫 유효 패키지 의도를 고정하고 저장 이후에는 조회만 재시도한다.
export function useProposalConfirmation(proposal:Proposal,accepting:boolean,onSaved:(row:Proposal,message:ProposalNotice)=>void,onClose:()=>void) {
 const query=useProposals();const mutation=useProposalMutation();const [original]=useState(proposal);const [selected,setSelected]=useState(original.packages.length===1?[original.packages[0]!.id]:[]);const latest=useRef(selected);const intent=useRef<{id:string;selected:string[]}|null>(null);const committed=useRef<Proposal|null>(null);const [saved,setSaved]=useState<Proposal|null>(null);const attempt=useRef(0);const renderedAttempt=attempt.current;const [invalid,setInvalid]=useState("");const errorId=useId();const form=useRef<HTMLFormElement>(null);const owner=useRef<Element|null>(null);
 // 기능 : 현재 방문·조회·권한·문서 상태만 변경하고 확정 후에는 저장 명령을 재호출하지 않는다.
 function current(write=true){if(!mutation.current()||mutation.locked())return false;if(!write)return true;if(committed.current||!query.editable||query.isError||!query.isCurrent())return false;const row=query.store.current(query.scope,original.id);return !!row&&row.revision===original.revision&&row.archivedAt===null&&(!accepting||row.status==="Sent");}
 const composition=useProposalComposition(mutation.entry.key,()=>current(false));
 // 기능 : 렌더 전 패키지 선택은 최신 값으로 보관하고 입력 변경만 새 의도를 만든다.
 function change(value:string[]){if(!current())return;latest.current=[...value];intent.current=null;setSelected(latest.current);setInvalid("");}
 // 기능 : 저장 성공을 즉시 반영하며 이후 동일 ID 조회 실패는 별도 복구한다.
 async function submit(){if(!current(false)||composition.blocked()||renderedAttempt!==attempt.current||saved!==committed.current)return;if(!committed.current){if(!current())return;if(accepting&&(!latest.current.length||latest.current.some(id=>!original.packages.some(row=>row.id===id)))){setInvalid("Select at least one package belonging to this proposal.");form.current?.querySelector<HTMLElement>('select')?.focus();return;}intent.current??={id:crypto.randomUUID(),selected:[...latest.current]};}attempt.current++;owner.current=form.current?.contains(document.activeElement)?document.activeElement:null;
  const result=await mutation.run(async signal=>{if(!committed.current){const request=intent.current!;const row=accepting?await query.store.accept(query.scope,original.id,original.revision,request.selected,request.id,signal):await query.store.archive(query.scope,original.id,original.revision,request.id,signal);if(signal.aborted||!mutation.current())throw new DOMException("Aborted","AbortError");committed.current=row;setSaved(row);onSaved(row,accepting?"proposalDelivery.acceptedSaved":"proposalDelivery.archivedSaved");}const actual=query.store.current(query.scope,committed.current.id);if(!actual)throw new Error("The change was saved, but the proposal could not be read. Retry the lookup.");return actual;});if(result)close();
 }
 // 기능 : 취소는 현재 열기만 닫고 이미 저장된 수락·보관 기록은 유지한다.
 function close(){if(mutation.close())onClose();}
 useEffect(function focusFailure(){if(mutation.pending||!mutation.error||!owner.current)return;const active=document.activeElement;if(mutation.current()&&(active===owner.current||active===document.body))form.current?.querySelector<HTMLElement>('[role="alert"]')?.focus();owner.current=null;},[mutation]);
 return {query,mutation,original,selected,change,submit,close,composition,saved,invalid,errorId,form};
}
