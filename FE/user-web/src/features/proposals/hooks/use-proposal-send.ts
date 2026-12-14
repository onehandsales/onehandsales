import { useLocale } from "@/lib/i18n/use-locale";
import { useEffect, useId, useRef, useState } from "react";
import type { Proposal } from "../model/proposal-types";
import { proposalEmailDraft, validateProposalEmail, type ProposalEmailDraft } from "../model/proposal-delivery";
import { useProposals } from "./use-proposals";
import { useProposalMutation } from "./use-proposal-mutation";
import { useProposalComposition } from "./use-proposal-composition";

// 기능 : 발송 초안·첫 제출·확정 delivery·후속 조회를 분리하고 같은 목 발송을 중복 생성하지 않는다.
export function useProposalSend(proposal:Proposal,onSaved:(row:Proposal)=>void,onClose:()=>void) {
  const { t } = useLocale();
  const query=useProposals();const mutation=useProposalMutation();const [original]=useState(proposal);
  const [draft,setDraft]=useState(() => {
    const draft = proposalEmailDraft(original);
    if (original.deliveries.length) return draft;
    const values = { sender: original.sender.name, title: original.title, email: original.sender.email };
    return { ...draft, subject: t({ key: "proposalDelivery.defaultSubject", values }), body: t({ key: "proposalDelivery.defaultBody", values }) };
  });const latest=useRef(draft);const intent=useRef<{id:string;draft:ProposalEmailDraft}|null>(null);
  const committed=useRef<Proposal|null>(null);const [saved,setSaved]=useState<Proposal|null>(null);const [sent,setSent]=useState(false);const completed=useRef(false);
  const [invalid,setInvalid]=useState("");const [field,setField]=useState<"recipient" | "subject" | "body" | "expiry" | "">("");const errorId=useId();const root=useRef<HTMLDivElement>(null);const owner=useRef<Element|null>(null);const attempt=useRef(0);const renderedAttempt=attempt.current;
  // 기능 : 저장 전에는 현재 문서 권한·revision을 검사하고 확정 후에는 조회만 허용한다.
  function current(write=true){if(!mutation.current()||mutation.locked())return false;if(!write)return true;if(committed.current||completed.current||!query.editable||!query.isCurrent()||query.isError)return false;const row=query.store.current(query.scope,original.id);return !!row&&row.revision===original.revision&&row.archivedAt===null&&row.status!=="Accepted";}
  const composition=useProposalComposition(mutation.entry.key,()=>current(false));
  // 기능 : 최신 입력에 변경을 합치고 수정 전 발송 의도와 오류를 정리한다.
  function change(patch: Partial<ProposalEmailDraft>) {
    if (!current()) return;
    if (mutation.error) mutation.cancel();
    latest.current = { ...latest.current, ...patch };
    intent.current = null;
    setDraft(latest.current);
    setInvalid("");
    setField("");
  }
  // 기능 : 현재 입력을 검증하고 표시 언어와 독립적으로 오류 필드 소유 초점을 찾는다.
  function validate() {
    try {
      validateProposalEmail(original, latest.current, query.store.now());
      return true;
    } catch (reason) {
      const input = latest.current;
      const message = (reason as Error).message;
      const target = message.includes("recipient") ? "recipient" : !input.subject.trim() || input.subject.length > 300 ? "subject" :
        !input.body.trim() || input.body.length > 10000 ? "body" : "expiry";
      setInvalid(message);
      setField(target);
      const active = document.activeElement;
      queueMicrotask(function focusInvalid() {
        if (mutation.current() && (document.activeElement === active || document.activeElement === document.body)) {
          (root.current?.querySelector<HTMLElement>(`[data-send-field="${target}"]`) ?? root.current?.querySelector<HTMLElement>('[role="alert"]'))?.focus();
        }
      });
      return false;
    }
  }
  // 기능 : 미리보기 확인은 검증된 초안만 표시하며 발송 의도를 소비하지 않는다.
  function review() { return current() && !composition.blocked() && validate(); }
  // 기능 : 확정 전 최신 유효 입력을 고정하며 저장 이후의 실패는 같은 ID 조회로만 복구한다.
  async function submit(){
    if(!current(false)||completed.current||composition.blocked()||renderedAttempt!==attempt.current||committed.current!==saved)return;
    if(!committed.current){
      if(!current()||!validate())return;
      intent.current??={id:crypto.randomUUID(),draft:{...latest.current,expiration:{...latest.current.expiration}}};
    }
    attempt.current++;owner.current=root.current?.contains(document.activeElement)?document.activeElement:null;
    const result=await mutation.run(async signal=>{if(!committed.current){const request=intent.current!;const row=await query.store.send(query.scope,original.id,original.revision,request.draft,request.id,signal);if(signal.aborted||!mutation.current())throw new DOMException("Aborted","AbortError");committed.current=row;setSaved(row);onSaved(row);}const row=query.store.current(query.scope,committed.current.id);if(!row)throw new Error("The proposal was sent, but its delivery status could not be loaded. Please try again.");return row;});if(result){completed.current=true;setSent(true);}
  }
  // 기능 : 닫기는 확정 발송을 유지하고 현재 열기의 미완료 요청과 이전 제어만 폐기한다.
  function close(){if(mutation.close())onClose();}
  useEffect(function focusResult(){if(mutation.pending||!owner.current||(!mutation.error&&!sent))return;const active=document.activeElement;if(mutation.current()&&(active===owner.current||active===document.body))root.current?.querySelector<HTMLElement>(sent?'[data-send-result]':'[role="alert"]')?.focus();owner.current=null;},[mutation,sent]);
  return {query,mutation,original,draft,change,review,submit,close,current,composition,root,errorId,invalid,field,saved,sent};
}
