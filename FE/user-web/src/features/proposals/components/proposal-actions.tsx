import { useEffect, useId, useRef, useState } from "react";
import { MoreHorizontal } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { useProposals } from "../hooks/use-proposals";
import { useProposalMutation } from "../hooks/use-proposal-mutation";
import type { Proposal } from "../model/proposal-types";

// 기능 : 관찰된 상태별 작업 메뉴를 키보드·외부 클릭·초점 복귀와 연결한다.
export function ProposalActions({proposal,disabled,onSaved}:{proposal:Proposal;disabled:boolean;onSaved:(row:Proposal,message:string)=>void}){
  const [open,setOpen]=useState(false);const [action,setAction]=useState<"accept"|"archive"|null>(null);const ref=useRef<HTMLDivElement>(null);const trigger=useRef<HTMLButtonElement>(null);const menuId=useId();
  // 기능 : 보관 후 비활성 trigger 대신 문서 복귀 링크로 초점을 이동한다.
  useEffect(function archivedFocus(){if(proposal.archivedAt!==null)ref.current?.closest("header")?.querySelector<HTMLAnchorElement>("a")?.focus();},[proposal.archivedAt]);
  // 기능 : 메뉴가 닫히면 살아 있는 trigger로 초점을 복원한다.
  function close(){setOpen(false);trigger.current?.focus();}
  // 기능 : 외부 포인터와 Escape로 메뉴를 닫고 키보드 진입 시 첫 작업에 초점을 둔다.
  useEffect(function menuLifetime(){if(!open)return;ref.current?.querySelector<HTMLButtonElement>('[role="menuitem"]:enabled')?.focus();
    // 기능 : 메뉴 바깥 클릭은 선택 없이 닫는다.
    function outside(event:PointerEvent){if(!ref.current?.contains(event.target as Node))setOpen(false);}
    document.addEventListener("pointerdown",outside);return function cleanup(){document.removeEventListener("pointerdown",outside);};
  },[open]);
  return <div className="proposal-actions" ref={ref} onKeyDown={event=>{if(event.key==="Escape"){event.stopPropagation();close();}if(event.key==="ArrowDown"||event.key==="ArrowUp"){event.preventDefault();const items=Array.from(ref.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:enabled')??[]);const index=items.indexOf(document.activeElement as HTMLButtonElement);items[(index+(event.key==="ArrowDown"?1:items.length-1)+items.length)%items.length]?.focus();}}} onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget as Node|null))setOpen(false);}}>
    <button ref={trigger} disabled={disabled||proposal.archivedAt!==null} aria-label="Proposal actions" aria-expanded={open} aria-haspopup="menu" aria-controls={menuId} onClick={()=>setOpen(!open)}><MoreHorizontal size={22}/></button>
    {open&&<div id={menuId} className="proposal-action-menu" role="menu" aria-label="Proposal actions">
      {proposal.status!=="Accepted"&&<><button role="menuitem" disabled title="Editing a sent document needs additional source evidence.">Edit</button><button role="menuitem" disabled>Download PDF</button><button role="menuitem" disabled={proposal.status!=="Sent"} onClick={()=>{close();setAction("accept");}}>Mark Accepted</button></>}
      <button role="menuitem" disabled>Duplicate</button><button role="menuitem" disabled>Save As Template</button><button role="menuitem" onClick={()=>{close();setAction("archive");}}>Archive</button><button role="menuitem" disabled>Delete</button>
    </div>}
    {action&&<ProposalConfirmation proposal={proposal} action={action} onClose={()=>{setAction(null);trigger.current?.focus();}} onSaved={onSaved}/>}
  </div>;
}

// 기능 : 패키지 선택과 보관 초안은 확정 때만 저장하고 닫기·실패·중복을 분리한다.
function ProposalConfirmation({proposal,action,onClose,onSaved}:{proposal:Proposal;action:"accept"|"archive";onClose:()=>void;onSaved:(row:Proposal,message:string)=>void}){
  const query=useProposals();const mutation=useProposalMutation();const [intent]=useState(()=>crypto.randomUUID());const [selected,setSelected]=useState(proposal.packages.length===1?[proposal.packages[0]!.id]:[]);const accepting=action==="accept";
  // 기능 : 실제 저장된 ID 재조회 결과만 성공으로 표시한다.
  async function submit(){const result=await mutation.run(async signal=>{const saved=accepting?await query.store.accept(query.scope,proposal.id,proposal.revision,selected,intent,signal):await query.store.archive(query.scope,proposal.id,proposal.revision,intent,signal);const current=query.store.current(query.scope,saved.id);if(!current)throw new Error("Saved proposal could not be read. Please retry.");return current;});if(result){onSaved(result,accepting?"Your proposal was marked as accepted. Internal record only.":"Your proposal has been archived.");onClose();}}
  // 기능 : 처리 중에도 취소는 미완료 요청을 중단하고 초안을 폐기한다.
  function close(){mutation.cancel();onClose();}
  return <Dialog className={`proposal-confirmation ${accepting?"proposal-accept":"proposal-archive"}`} title={accepting?"Mark Proposal Accepted":"Archive Proposal"} onClose={close}>
    <form onSubmit={event=>{event.preventDefault();void submit();}} onKeyDown={event=>{if(event.key==="Enter"&&(event.nativeEvent.isComposing||event.keyCode===229))event.preventDefault();}}>
      <fieldset disabled={mutation.pending}>
        {accepting?<><div className="proposal-confirm-warning"><h3>Confirm Change</h3><p>This proposal will appear accepted in your account and cannot be edited further.</p></div><label>Select one or more packages:<select aria-label="Accepted proposal packages" multiple={proposal.packages.length>1} value={proposal.packages.length>1?selected:selected[0]??""} onChange={event=>setSelected(Array.from(event.target.selectedOptions).map(option=>option.value).filter(Boolean))}><option value="">Select a package</option>{proposal.packages.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}</select></label><p className="proposal-local-note">Internal record only. This does not record a client signature or collect payment.</p></>:<p className="proposal-archive-question">Are you sure you want to archive this proposal?</p>}
        {mutation.error&&<p role="alert">{mutation.error}</p>}<button type="submit" className={accepting?"proposal-primary":"proposal-danger"} disabled={!query.editable||(accepting&&!selected.length)}>{mutation.pending?"Saving…":accepting?"Mark Accepted":"Yes, I'm Sure"}</button>
      </fieldset>
    </form>
  </Dialog>;
}
