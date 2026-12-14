import type { ProposalNotice } from "../model/proposal-delivery-copy";
import { useLocale } from "@/lib/i18n/use-locale";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { MoreHorizontal } from "lucide-react";
import { useProposals } from "../hooks/use-proposals";
import type { Proposal } from "../model/proposal-types";
import { ProposalConfirmation } from "./proposal-confirmation";
type Action={kind:"accept"|"archive";proposal:Proposal;id:number};
// 기능 : 현재 조회의 메뉴와 열기별 확인 대상을 분리하고 소유한 초점만 복구한다.
export function ProposalActions({proposal,disabled,canAct,onSaved}:{proposal:Proposal;disabled:boolean;canAct():boolean;onSaved(row:Proposal,message:ProposalNotice):void}) {
 const { t } = useLocale();
 const query=useProposals();const [open,setOpen]=useState(false);const opened=useRef(false);const epoch=useRef(0);const rendered=epoch.current;const [action,setAction]=useState<Action|null>(null);const actionRef=useRef<Action|null>(null);const ref=useRef<HTMLDivElement>(null);const trigger=useRef<HTMLButtonElement>(null);const menuId=useId();const focused=useRef(-1);const restore=useRef<Element|null|undefined>(undefined);
 // 기능 : 메뉴 명령은 실제 현재 문서와 조회·권한이 모두 일치할 때만 허용한다.
 const current=useCallback(function current(){if(!query.entry.isCurrent()||!query.isCurrent()||query.isError||!query.editable||disabled||!canAct())return false;const row=query.store.current(query.scope,proposal.id);return !!row&&row.revision===proposal.revision&&row.archivedAt===null;},[query,proposal,disabled,canAct]);
 // 기능 : 메뉴를 닫으며 이전 메뉴 명령과 외부로 이동한 초점을 분리한다.
 const closeMenu=useCallback(function closeMenu(focus=false){if(!query.entry.isCurrent()||rendered!==epoch.current||!opened.current)return;opened.current=false;epoch.current++;setOpen(false);if(focus&&(ref.current?.contains(document.activeElement)||document.activeElement===document.body))trigger.current?.focus();},[query.entry,rendered]);
 // 기능 : 같은 렌더의 중복 Toggle을 차단하고 새 메뉴 열기에 번호를 부여한다.
 function toggle(){if(!current()||actionRef.current||rendered!==epoch.current)return;if(opened.current){closeMenu(true);return;}trigger.current?.focus();opened.current=true;epoch.current++;setOpen(true);}
 // 기능 : 선택 순간의 문서 ID·revision을 확인창에 고정하고 경쟁 메뉴 선택을 거부한다.
 function choose(kind:Action['kind']){if(!current()||!opened.current||rendered!==epoch.current||actionRef.current||(kind==='accept'&&proposal.status!=="Sent"))return;closeMenu(true);const next={kind,proposal,id:epoch.current};actionRef.current=next;setAction(next);}
 // 기능 : 확인창의 현재 닫기만 소비하며 보관 뒤에는 살아 있는 문서 복귀 링크를 사용한다.
 function closeAction(){if(!query.entry.isCurrent()||!action||actionRef.current!==action)return;const active=document.activeElement;if(active===document.body||ref.current?.contains(active))restore.current=active;actionRef.current=null;setAction(null);}
 // 기능 : 메뉴가 사라지는 보관 후에는 실제 복귀 링크에 소유 초점을 전달한다.
 useEffect(function restoreFocus() {
   if (restore.current === undefined) return;
   const active = document.activeElement;
   if (!query.entry.isCurrent() || (active !== restore.current && active !== document.body && active?.isConnected)) {
     restore.current = undefined;
     return;
   }
   const editor = ref.current?.closest<HTMLElement>(".proposal-editor-screen");
   if (!query.isCurrent() || query.isError) {
     editor?.focus();
     restore.current = editor;
     return;
   }
   restore.current = undefined;
   if (proposal.archivedAt !== null) editor?.querySelector<HTMLElement>("[data-proposal-return]")?.focus();
   else trigger.current?.focus();
 });
 useEffect(function menuLifetime(){if(!open)return;if(!current()){opened.current=false;epoch.current++;setOpen(false);return;}const menu=ref.current?.querySelector<HTMLElement>('[role="menu"]');const owner=document.activeElement;if(focused.current!==rendered){focused.current=rendered;if(owner===document.body||owner===trigger.current||menu?.contains(owner))menu?.querySelector<HTMLElement>('[role="menuitem"]:enabled')?.focus();}
  // 기능 : 바깥 포인터는 메뉴만 닫고 외부 초점을 유지한다.
  function outside(event:PointerEvent){if(!ref.current?.contains(event.target as Node))closeMenu();}
  document.addEventListener('pointerdown',outside);return function cleanup(){document.removeEventListener('pointerdown',outside);};
 },[open,current,rendered,closeMenu]);
 return <div className="proposal-actions" ref={ref} onKeyDown={event=>{if(!opened.current||rendered!==epoch.current||!current())return;if(event.key==="Escape"){event.stopPropagation();closeMenu(true);}if(event.key==="ArrowDown"||event.key==="ArrowUp"){event.preventDefault();const items=Array.from(ref.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:enabled')??[]);const index=items.indexOf(document.activeElement as HTMLButtonElement);items[(index+(event.key==="ArrowDown"?1:items.length-1)+items.length)%items.length]?.focus();}}} onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget as Node|null))closeMenu();}}>
  <button type="button" ref={trigger} disabled={disabled||!query.isCurrent()||query.isError||proposal.archivedAt!==null} aria-label={t({ key: "proposal.actionMenu" })} aria-expanded={open} aria-haspopup="menu" aria-controls={open ? menuId : undefined} onClick={toggle}><MoreHorizontal size={22} aria-hidden="true" /></button>
  {open&&<div id={menuId} className="proposal-action-menu" role="menu" aria-label={t({ key: "proposal.actionMenu" })}>{proposal.status!=="Accepted"&&<><button type="button" role="menuitem" disabled title={t({ key: "proposal.editSentUnavailable" })}>{t({ key: "service.rowEdit" })}</button><button type="button" role="menuitem" disabled>{t({ key: "proposal.pdf" })}</button><button type="button" role="menuitem" disabled={proposal.status!=="Sent"} onClick={()=>choose('accept')}>{t({ key: "proposal.markAccepted" })}</button></>}<button type="button" role="menuitem" disabled>{t({ key: "proposal.duplicate" })}</button><button type="button" role="menuitem" disabled>{t({ key: "proposal.saveTemplate" })}</button><button type="button" role="menuitem" onClick={()=>choose('archive')}>{t({ key: "proposal.archive" })}</button><button type="button" role="menuitem" disabled>{t({ key: "service.rowDelete" })}</button></div>}
  {action&&<ProposalConfirmation key={action.id} proposal={action.proposal} action={action.kind} onClose={closeAction} onSaved={onSaved}/>}
 </div>;
}
