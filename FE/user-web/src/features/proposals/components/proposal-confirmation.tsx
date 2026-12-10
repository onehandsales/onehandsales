import { Dialog } from "@/components/ui/dialog";
import type { Proposal } from "../model/proposal-types";
import { useProposalConfirmation } from "../hooks/use-proposal-confirmation";

// 기능 : 내부 수락·보관 확인을 같은 대상 snapshot과 조회 복구·오류 설명에 연결한다.
export function ProposalConfirmation({proposal,action,onClose,onSaved}:{proposal:Proposal;action:"accept"|"archive";onClose():void;onSaved(row:Proposal,message:string):void}) {
 const accepting=action==="accept";const state=useProposalConfirmation(proposal,accepting,onSaved,onClose);const {mutation,composition,original,selected}=state;
 return <Dialog className={`proposal-confirmation ${accepting?"proposal-accept":"proposal-archive"}`} title={accepting?"Mark Proposal Accepted":"Archive Proposal"} onClose={state.close}>
  <form ref={state.form} onSubmit={event=>{event.preventDefault();void state.submit();}} onCompositionStart={composition.start} onCompositionEnd={composition.end} onKeyDown={event=>{if(event.key==="Enter"&&(composition.blocked()||event.nativeEvent.isComposing||event.keyCode===229)){composition.confirm();event.preventDefault();}}}>
   {state.saved?<><p role="status">The change was saved. Only the proposal lookup needs to be retried.</p><button type="submit" disabled={mutation.pending}>Retry proposal lookup</button></>:<fieldset disabled={mutation.pending||!state.query.isCurrent()||state.query.isError}>
    {accepting?<><div className="proposal-confirm-warning"><h3>Confirm Change</h3><p>This proposal will appear accepted in your account and cannot be edited further.</p></div><label>Select one or more packages:<select aria-label="Accepted proposal packages" aria-invalid={!!state.invalid} aria-describedby={state.errorId} multiple={original.packages.length>1} value={original.packages.length>1?selected:selected[0]??""} onChange={event=>state.change(Array.from(event.target.selectedOptions).map(option=>option.value).filter(Boolean))}><option value="">Select a package</option>{original.packages.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}</select></label><p className="proposal-local-note">Marking this proposal as accepted does not add a client signature or collect payment.</p></>:<p className="proposal-archive-question">Are you sure you want to archive this proposal?</p>}
    <button type="submit" className={accepting?"proposal-primary":"proposal-danger"} disabled={!state.query.editable||(accepting&&!selected.length)}>{mutation.pending?"Saving…":accepting?"Mark Accepted":"Yes, I'm Sure"}</button>
   </fieldset>}
   <p id={state.errorId} role={state.invalid||mutation.error?"alert":undefined} tabIndex={-1}>{state.invalid||mutation.error}</p>
  </form>
 </Dialog>;
}
