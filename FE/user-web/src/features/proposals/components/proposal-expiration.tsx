import { useEffect, useId, useRef, useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import type { Proposal } from "../model/proposal-types";
import { proposalDate, proposalDateLabel } from "../model/proposal-delivery";
import { useProposals } from "../hooks/use-proposals";
import { useProposalMutation } from "../hooks/use-proposal-mutation";
import { useProposalComposition } from "../hooks/use-proposal-composition";
import { ProposalExpiryCalendar } from "./proposal-expiry-calendar";
// 기능 : 저장 검증과 같은 날짜 규칙을 표시에도 적용해 잘못된 날짜 이월을 막는다.
function validExpirationInput(value:string){try{return proposalDate(value);}catch{return "";}}
// 기능 : 열기별 최신 만료 초안과 제출 snapshot을 분리하고 이전 제어·조회 중 쓰기를 차단한다.
export function ProposalExpiration({proposal,onClose,onSaved}:{proposal:Proposal;onClose():void;onSaved(row:Proposal):void}) {
  const query=useProposals();const mutation=useProposalMutation();const [original]=useState(proposal);const [date,setDate]=useState(original.expirationDate??"");const latest=useRef(date);const [calendar,setCalendar]=useState<number|null>(null);const calendarRef=useRef<number|null>(null);const epoch=useRef(0);const intent=useRef<{id:string;date:string|null}|null>(null);const form=useRef<HTMLFormElement>(null);const input=useRef<HTMLInputElement>(null);const owner=useRef<Element|null>(null);const errorId=useId();const [invalid,setInvalid]=useState("");
  // 기능 : 현재 문서가 편집 가능한 조회 결과일 때만 입력과 저장을 허용한다.
  function current(){if(!mutation.current()||mutation.locked()||!query.editable||!query.isCurrent()||query.isError)return false;const row=query.store.current(query.scope,original.id);return !!row&&row.revision===original.revision&&!row.archivedAt&&row.status!=="Accepted";}
  const composition=useProposalComposition(mutation.entry.key,current);const validDate=validExpirationInput(date);
  // 기능 : 렌더 전 연속 입력을 보존하고 다른 날짜는 새로운 제출 의도로 처리한다.
  function change(value:string){if(!current())return;latest.current=value;intent.current=null;setDate(value);setInvalid("");}
  // 기능 : 달력 열기 번호로 이전 Toggle·선택과 새 달력 수명을 분리한다.
  function toggle(){if(!current()||calendarRef.current!==calendar)return;calendarRef.current=calendar===null?++epoch.current:null;setCalendar(calendarRef.current);}
  // 기능 : 첫 유효 날짜를 고정해 재시도하고 저장 성공 시에만 부모를 갱신한다.
  async function save(){if(!current()||composition.blocked())return;try{if(latest.current)proposalDate(latest.current);}catch(reason){setInvalid((reason as Error).message);input.current?.focus();return;}intent.current??={id:crypto.randomUUID(),date:latest.current||null};const request=intent.current;owner.current=form.current?.contains(document.activeElement)?document.activeElement:null;const row=await mutation.run(signal=>query.store.setExpiration(query.scope,original.id,original.revision,request.date,request.id,signal));if(row){onSaved(row);close();}}
  // 기능 : 닫기는 열기 의도를 소비하고 진행 중 요청과 이전 달력 제어를 폐기한다.
  function close(){if(!mutation.close())return;calendarRef.current=null;onClose();}
  useEffect(function focusFailure(){if(mutation.pending||!mutation.error||!owner.current)return;const active=document.activeElement;if(mutation.current()&&(active===owner.current||active===document.body))form.current?.querySelector<HTMLElement>('[role="alert"]')?.focus();owner.current=null;},[mutation]);
  return <Dialog title="Proposal Expiration Date" description="Set an expiration for your proposal." className="proposal-expiration" onClose={close}><p className="proposal-reminder-note">Bonsai will automatically send your client a reminder email the day before it expires, as well as notify you after expiration.</p><p className="proposal-local-note">Local preview: no reminder emails or notifications are sent.</p><form ref={form} onSubmit={event=>{event.preventDefault();void save();}} onCompositionStart={composition.start} onCompositionEnd={composition.end} onKeyDown={event=>{if(event.key==="Enter"&&(composition.blocked()||event.nativeEvent.isComposing||event.keyCode===229)){composition.confirm();event.preventDefault();}}}><fieldset disabled={mutation.pending||!query.isCurrent()||query.isError}><div className="proposal-date-input"><input ref={input} aria-label="Proposal expiration date" aria-invalid={!!invalid} aria-describedby={errorId} placeholder="No Expiration Date" value={date} onChange={event=>change(event.target.value)}/><button type="button" aria-label="Clear expiration date" onClick={()=>change("")}>×</button><button type="button" aria-label="Open expiration calendar" aria-expanded={calendar!==null} onClick={toggle}>▦</button></div>{calendar!==null&&<ProposalExpiryCalendar key={calendar} value={validDate} now={query.store.now()} isCurrent={()=>current()&&calendarRef.current===calendar} onChange={value=>{if(calendarRef.current!==calendar||!current())return;const owned=form.current?.contains(document.activeElement);change(value);calendarRef.current=null;setCalendar(null);if(owned)input.current?.focus();}}/>}<p>{validDate?proposalDateLabel(validDate):date?"Invalid date · use YYYY-MM-DD":"No Expiration Date"}</p><button className="proposal-primary" type="submit">{mutation.pending?"Saving…":"Confirm Expiration Date"}</button></fieldset><p id={errorId} role={invalid||mutation.error?"alert":undefined} tabIndex={-1}>{invalid||mutation.error}</p><button type="button" className="proposal-link" onClick={close}>Cancel Expiration</button></form></Dialog>;
}
