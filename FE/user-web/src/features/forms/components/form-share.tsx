import { useLocale } from "@/lib/i18n/use-locale";
import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview";
import { Code,Link as LinkIcon,Mail } from "lucide-react";
import { useEffect,useRef,useState } from "react";
import { Link } from "react-router-dom";
import { useFormEntry } from "../hooks/use-form-entry";
import { useFormShare,type ShareTab } from "../hooks/use-form-share";
import { publicFormPath } from "../model/form-sharing";
import type { FormShare,WorkspaceForm } from "../model/form-types";
// 기능 : 공유 열림·성공 안내·진입점 초점을 현재 방문과 실제 열림에 연결한다.
export function FormShareButton({ form, scope, canRead, disabled = false }: { form: WorkspaceForm; scope: PreviewScope; canRead: () => boolean; disabled?: boolean }) {
  const { t } = useLocale();
  const entry=useFormEntry(); const [open,setOpen]=useState<object|null>(null); const active=useRef<object|null>(null); const [sent,setSent]=useState<FormShare|null>(null);const notice=useRef<FormShare|null>(null);const trigger=useRef<HTMLButtonElement>(null);const focus=useRef<Element|null|undefined>(undefined);
  // 기능 : 현재 조회가 끝난 진입점으로 소유 초점만 복귀한다.
  useEffect(function restore(){if(focus.current===undefined||!entry.isCurrent()||!canRead()||trigger.current?.matches(":disabled"))return;const owner=focus.current;focus.current=undefined;if(document.activeElement===owner||document.activeElement===document.body)trigger.current?.focus();});
  // 기능 : 이탈한 모달의 완료와 예약 초점을 폐기한다.
  useEffect(function dispose(){return function cleanup(){active.current=null;focus.current=undefined;};},[entry.key]);
  // 기능 : 렌더 전 중복 열기와 조회 전 진입을 차단한다.
  function show(){if(!entry.isCurrent()||disabled||!canRead()||!form.published||active.current)return;const token={};active.current=token;setOpen(token);notice.current=null;setSent(null);}
  // 기능 : 닫기와 완료는 해당 열림만 정리하고 외부로 옮긴 초점은 유지한다.
  function close(record?:FormShare){if(!entry.isCurrent()||!open||active.current!==open)return;const owner=document.activeElement;if(owner===document.body||owner?.closest(".form-share-dialog"))focus.current=owner;active.current=null;setOpen(null);if(record){notice.current=record;setSent(record);}}
  return <><button ref={trigger} type="button" className="form-primary" disabled={disabled || !form.published || !canRead()} onClick={show}>{t({ key: "formEditor.shareForm" })}</button>{sent&&<p role="status" data-share-id={sent.id}>Form sent to {sent.email}. <Link onClick={event=>{if(!entry.isCurrent()||!canRead()||notice.current!==sent)event.preventDefault();}} to={`${publicFormPath(form.workspaceId,form.id)}?share=${encodeURIComponent(sent.id)}`}>Open form</Link></p>}{open&&<FormShareDialog form={form} scope={scope} canRead={canRead} isOpen={()=>entry.isCurrent()&&active.current===open} onClose={()=>close()} onSent={close}/>}</>;
}
// 기능 : 원본 공유 탭·링크·코드와 별도 목 이메일 단계를 표시한다.
export function FormShareDialog({ form, scope, canRead, isOpen, onClose, onSent, clientId }: { form: WorkspaceForm; scope: PreviewScope; canRead:()=>boolean; isOpen:()=>boolean; onClose:()=>void; onSent:(record:FormShare)=>void; clientId?: string }) {
  const share=useFormShare(form,scope,canRead,isOpen,onSent,clientId);
  const tabs:{id:ShareTab;label:string;icon:typeof Code}[]=[{id:"link",label:"Public Link",icon:LinkIcon},{id:"embed",label:"Embed Code",icon:Code},{id:"email",label:"Send Email",icon:Mail}];
  return <Dialog className="form-share-dialog" title="Share Your Form" description="Share your published form." canRestoreFocus={()=>false} onClose={onClose}>
    <div role="tablist" aria-label="Sharing options" className="form-share-tabs" onKeyDown={event=>{if(!["ArrowLeft","ArrowRight","Home","End"].includes(event.key))return;event.preventDefault();const index=tabs.findIndex(value=>value.id===share.tab);const next=tabs[event.key==="Home"?0:event.key==="End"?2:(index+(event.key==="ArrowRight"?1:2))%3]!.id;if(share.changeTab(next))document.getElementById(`form-share-tab-${next}`)?.focus();}}>{tabs.map(tab=><button key={tab.id} id={`form-share-tab-${tab.id}`} type="button" role="tab" aria-selected={share.tab===tab.id} aria-controls={`form-share-panel-${tab.id}`} tabIndex={share.tab===tab.id?0:-1} disabled={share.pending||!!share.saved} onClick={()=>share.changeTab(tab.id)}><tab.icon size={22} aria-hidden="true"/>{tab.label}</button>)}</div>
    <div role="tabpanel" id={`form-share-panel-${share.tab}`} aria-labelledby={`form-share-tab-${share.tab}`}>
      {share.tab!=="email"?<>{share.tab==="embed"&&<label className="form-share-hide">Customize <span><input type="checkbox" checked={share.hideHeader} disabled={!canRead()} onChange={event=>share.changeHeader(event.target.checked)}/> Hide header</span></label>}<p>{share.tab==="link"?"Share this public link for your form to receive responses:":"Add this into your website HTML where you want your form to appear:"}</p><div className={`form-share-copy${share.tab==="embed"?" form-share-copy--embed":""}`}><button type="button" disabled={share.copying||!canRead()} onClick={()=>void share.copyValue()}>{share.copying?"Copying…":share.tab==="link"?"COPY THIS LINK":"Copy to clipboard"}</button>{share.tab==="link"?<input aria-label="Public form link" readOnly value={share.url}/>:<textarea aria-label="Form embed code" readOnly value={share.embed}/>}</div><Link onClick={event=>{if(!share.current()||!canRead())event.preventDefault();}} to={share.tab==="link"?publicFormPath(form.workspaceId,form.id):`${publicFormPath(form.workspaceId,form.id)}?embed=true&hideHeader=${share.hideHeader}`}>Open {share.tab==="link"?"form":"embed preview"}</Link>{share.copy&&<p role="status">{share.copy}</p>}{share.copyError&&<p role="alert">{share.copyError}</p>}</>:<FormShareEmail share={share}/>}
    </div>
  </Dialog>;
}
// 기능 : 수신 선택지·입력·확인·확정 조회 오류를 분리하고 동일 폼 ID의 저장만 요청한다.
function FormShareEmail({share}:{share:ReturnType<typeof useFormShare>}) {
  const client=share.choices.data?.clients.clients.find(value=>value.id===share.draft.clientId);const contacts=share.choices.data?.clients.contacts.filter(value=>client?.contactIds.includes(value.id))??[];const recipient=contacts.find(value=>value.id===share.draft.contactId);
  return <><div ref={share.choices.status} tabIndex={-1} role={share.choices.isError?"alert":"status"}>{share.choices.isFetching?"Loading recipients…":share.choices.isError?<>{share.choices.error.message}<button type="button" onClick={()=>void share.choices.retry()}>Retry recipients</button></>:null}</div><form onSubmit={event=>{event.preventDefault();void share.submit();}} onCompositionStart={share.composition.start} onCompositionEnd={share.composition.end} onKeyDown={share.keyDown} aria-describedby="form-share-status">
    <fieldset disabled={share.confirm||share.pending||!share.writable()}><label>Client<select value={share.draft.clientId} onChange={event=>share.change("clientId",event.target.value)}><option value="">Select…</option>{share.choices.data?.clients.clients.map(value=><option key={value.id} value={value.id}>{value.displayName}</option>)}</select></label><label>Project (Optional)<select value={share.draft.projectId} onChange={event=>share.change("projectId",event.target.value)} disabled={!client}><option value="">Select…</option>{share.choices.data?.projects.filter(value=>value.clientId===client?.id).map(value=><option key={value.id} value={value.id}>{value.name}</option>)}</select></label><label>Recipient contact<select id="form-share-contact" aria-describedby="form-share-status" value={share.draft.contactId} onChange={event=>share.change("contactId",event.target.value)} disabled={!client}><option value="">Select…</option>{contacts.map(value=><option key={value.id} value={value.id}>{value.name} — {value.email}</option>)}</select></label><label>Email Message (Optional)<textarea id="form-share-message" aria-describedby="form-share-status" placeholder="Hey! We're excited to collaborate together. Please complete this form so we can get started. All the best, Joe Doe" value={share.draft.message} onChange={event=>share.change("message",event.target.value)}/></label></fieldset>
    {share.confirm&&!share.saved&&<div className="form-share-confirm"><p>Send form to {recipient?.email}?</p><button type="button" onClick={share.cancelConfirm}>Cancel</button></div>}
    <div id="form-share-status" ref={share.status} tabIndex={-1} role={share.error?"alert":"status"}>{share.error||(share.pending?share.saved?"Checking saved share…":"Sending…":"")}</div>
    {share.saved?<button type="button" disabled={share.pending||!share.lookupError} onClick={share.retryLookup}>Retry saved share lookup</button>:<button type="submit" className="form-primary" disabled={share.pending||!share.writable()}>{share.pending?"Sending…":share.confirm?"Send form":"Send form"}</button>}
  </form></>;
}
