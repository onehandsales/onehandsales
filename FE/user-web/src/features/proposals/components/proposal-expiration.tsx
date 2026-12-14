import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n/use-locale";
import { Dialog } from "@/components/ui/dialog";
import { useEffect,useId,useRef,useState,type FormEvent,type KeyboardEvent } from "react";
import { useProposalComposition } from "../hooks/use-proposal-composition";
import { useProposalMutation } from "../hooks/use-proposal-mutation";
import { useProposals } from "../hooks/use-proposals";
import { proposalDate } from "../model/proposal-delivery";
import { proposalDisplayDate, proposalExpiryIssue } from "../model/proposal-delivery-copy";
import type { Proposal } from "../model/proposal-types";
import { ProposalExpiryCalendar } from "./proposal-expiry-calendar";
// 기능 : 저장 검증과 같은 날짜 규칙을 표시에도 적용해 잘못된 날짜 이월을 막는다.
function validExpirationInput(value:string){try{return proposalDate(value);}catch{return "";}}
// 기능 : 열기별 최신 만료 초안과 제출 snapshot을 분리하고 이전 제어·조회 중 쓰기를 차단한다.
export function ProposalExpiration({proposal,onClose,onSaved}:{proposal:Proposal;onClose():void;onSaved(row:Proposal):void}) {
  const { t, locale } = useLocale();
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
  // 기능 : 날짜 저장은 폼 제출만 받고 브라우저 기본 페이지 이동을 막는다.
  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); void save(); }

  // 기능 : IME 입력 확정 키가 날짜 저장을 함께 실행하지 않게 한다.
  function keyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key === "Enter" && (composition.blocked() || event.nativeEvent.isComposing || event.keyCode === 229)) {
      composition.confirm();
      event.preventDefault();
    }
  }

  // 기능 : 현재 달력의 선택만 저장 전 입력에 적용하고 날짜 입력으로 돌아간다.
  function selectDate(value: string) {
    if (calendarRef.current !== calendar || !current()) return;
    const ownsFocus = form.current?.contains(document.activeElement);
    change(value);
    calendarRef.current = null;
    setCalendar(null);
    if (ownsFocus) input.current?.focus();
  }

  return <Dialog title={t({ key: "proposalDelivery.expirationTitle" })} description={t({ key: "proposalDelivery.expirationIntro" })}
    className="proposal-expiration" onClose={close}>
    <form ref={form} onSubmit={submit} onCompositionStart={composition.start} onCompositionEnd={composition.end} onKeyDown={keyDown}>
      <fieldset disabled={mutation.pending || !query.isCurrent() || query.isError}>
        <label className="proposal-delivery-date-label" htmlFor={errorId + "-date"}>{t({ key: "proposalDelivery.expirationField" })}</label>
        <div className="proposal-date-input">
          <input ref={input} id={errorId + "-date"} aria-label={t({ key: "proposalDelivery.expirationField" })} aria-invalid={!!invalid} aria-describedby={invalid ? errorId : undefined}
            placeholder="YYYY-MM-DD" value={date} onChange={event => change(event.target.value)} />
          <button type="button" aria-label={t({ key: "proposalDelivery.clearDate" })} onClick={() => change("")}>×</button>
          <button type="button" aria-label={t({ key: "proposalDelivery.calendar" })} aria-expanded={calendar !== null} onClick={toggle}>▦</button>
        </div>
        {calendar !== null && <ProposalExpiryCalendar key={calendar} value={validDate} now={query.store.now()}
          isCurrent={() => current() && calendarRef.current === calendar} onChange={selectDate} />}
        <p>{validDate ? proposalDisplayDate(validDate, locale) : t({ key: date ? "proposalDelivery.dateHint" : "proposalDelivery.none" })}</p>
      </fieldset>
      <p id={errorId} role={invalid || mutation.error ? "alert" : undefined} tabIndex={-1}>
        {invalid ? t({ key: proposalExpiryIssue(invalid) }) : mutation.error ? locale === "en" ? mutation.error : t({ key: "proposalDelivery.writeError" }) : null}
      </p>
      <footer className="proposal-delivery-footer">
        <Button variant="quiet" onClick={close}>{t({ key: "proposalDelivery.cancelDate" })}</Button>
        <Button type="submit" disabled={!query.isCurrent() || query.isError} pending={mutation.pending}
          pendingLabel={{ key: "proposalDelivery.confirmBusy" }}>{t({ key: "proposalDelivery.saveDate" })}</Button>
      </footer>
    </form>
  </Dialog>;
}
