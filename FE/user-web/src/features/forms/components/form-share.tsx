import { useLocale } from "@/lib/i18n/use-locale";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview";
import { Code,Link as LinkIcon,Mail } from "lucide-react";
import { useEffect,useRef,useState,type KeyboardEvent,type MouseEvent } from "react";
import { Link } from "react-router-dom";
import { useFormEntry } from "../hooks/use-form-entry";
import { useFormShare } from "../hooks/use-form-share";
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
  // 기능 : 확정된 현재 발송에서만 수신자 전용 공개 링크를 연다.
  function openSent(event: MouseEvent<HTMLAnchorElement>) { if (!entry.isCurrent() || !canRead() || notice.current !== sent) event.preventDefault(); }
  return <><button ref={trigger} type="button" className="form-primary" disabled={disabled || !form.published || !canRead()} onClick={show}>{t({ key: "formEditor.shareForm" })}</button>{sent&&<p role="status" data-share-id={sent.id}>{t({ key: "formDelivery.sent", values: { email: sent.email } })} <Link onClick={openSent} to={`${publicFormPath(form.workspaceId,form.id)}?share=${encodeURIComponent(sent.id)}`}>{t({ key: "formDelivery.openForm" })}</Link></p>}{open&&<FormShareDialog form={form} scope={scope} canRead={canRead} isOpen={()=>entry.isCurrent()&&active.current===open} onClose={()=>close()} onSent={close}/>}</>;
}
const shareTabs = [
  { id: "link", label: "formDelivery.shareLink", icon: LinkIcon },
  { id: "embed", label: "formDelivery.shareEmbed", icon: Code },
  { id: "email", label: "formDelivery.shareEmail", icon: Mail },
] as const;

// 기능 : 게시 폼의 공유 방법과 복사·미리보기·발송 동작을 조합한다.
export function FormShareDialog({ form, scope, canRead, isOpen, onClose, onSent, clientId }: { form: WorkspaceForm; scope: PreviewScope; canRead:()=>boolean; isOpen:()=>boolean; onClose:()=>void; onSent:(record:FormShare)=>void; clientId?: string }) {
  const { t } = useLocale();
  const share = useFormShare(form, scope, canRead, isOpen, onSent, clientId);
  const embedded = share.tab === "embed";
  const path = publicFormPath(form.workspaceId, form.id);
  // 기능 : 키보드로 현재 공유 방법을 전환하고 해당 탭에 초점을 유지한다.
  function moveTab(event: KeyboardEvent<HTMLDivElement>) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const index = shareTabs.findIndex(value => value.id === share.tab);
    const next = shareTabs[event.key === "Home" ? 0 : event.key === "End" ? 2 : (index + (event.key === "ArrowRight" ? 1 : 2)) % 3]!.id;
    if (share.changeTab(next)) document.getElementById(`form-share-tab-${next}`)?.focus();
  }
  // 기능 : 닫히거나 이전 조회 결과인 링크가 다른 공개 화면으로 이동하지 않게 한다.
  function openPreview(event: MouseEvent<HTMLAnchorElement>) { if (!share.current() || !canRead()) event.preventDefault(); }
  return <Dialog className="form-share-dialog" title={t({ key: "formDelivery.shareTitle" })}
    description={t({ key: "formDelivery.shareDescription" })} canRestoreFocus={() => false} onClose={onClose}>
    <div role="tablist" aria-label={t({ key: "formDelivery.shareTabs" })} className="form-share-tabs" onKeyDown={moveTab}>
      {shareTabs.map(tab => <button key={tab.id} id={`form-share-tab-${tab.id}`} type="button" role="tab"
        aria-selected={share.tab === tab.id} aria-controls={`form-share-panel-${tab.id}`}
        tabIndex={share.tab === tab.id ? 0 : -1} disabled={share.pending || !!share.saved} onClick={() => share.changeTab(tab.id)}>
        <tab.icon size={18} aria-hidden="true" />{t({ key: tab.label })}
      </button>)}
    </div>
    <div role="tabpanel" id={`form-share-panel-${share.tab}`} aria-labelledby={`form-share-tab-${share.tab}`} className="form-share-panel">
      {share.tab === "email" ? <FormShareEmail share={share} /> : <>
        {embedded && <label className="form-share-hide">
          <input type="checkbox" checked={share.hideHeader} disabled={!canRead()} onChange={event => share.changeHeader(event.target.checked)} />
          {t({ key: "formDelivery.shareHide" })}
        </label>}
        <p>{t({ key: embedded ? "formDelivery.shareEmbedHelp" : "formDelivery.shareLinkHelp" })}</p>
        <div className={`form-share-copy${embedded ? " form-share-copy--embed" : ""}`}>
          {embedded
            ? <textarea aria-label={t({ key: "formDelivery.shareEmbedInput" })} readOnly value={share.embed} onFocus={event => event.currentTarget.select()} />
            : <input aria-label={t({ key: "formDelivery.shareLinkInput" })} readOnly value={share.url} onFocus={event => event.currentTarget.select()} />}
          <Button variant="primary" pending={share.copying} pendingLabel={{ key: "formDelivery.shareCopying" }} disabled={!canRead()} onClick={() => void share.copyValue()}>
            {t({ key: embedded ? "formDelivery.shareCopyEmbed" : "formDelivery.shareCopyLink" })}
          </Button>
        </div>
        {share.copy && <p role="status">{t({ key: embedded ? "formDelivery.shareCodeCopied" : "formDelivery.shareLinkCopied" })}</p>}
        {share.copyError && <p role="alert">{t({ key: "formDelivery.shareCopyError" })}</p>}
        <Link onClick={openPreview} aria-disabled={!canRead()} to={embedded ? `${path}?embed=true&hideHeader=${share.hideHeader}` : path}>
          {t({ key: embedded ? "formDelivery.openEmbed" : "formDelivery.openForm" })}
        </Link>
      </>}
    </div>
  </Dialog>;
}

// 기능 : 유효한 수신자와 프로젝트를 선택하고 확인 후에만 발송을 요청한다.
function FormShareEmail({ share }: { share: ReturnType<typeof useFormShare> }) {
  const { t, locale } = useLocale();
  const confirmation = useRef<HTMLParagraphElement>(null);
  const client = share.choices.data?.clients.clients.find(value => value.id === share.draft.clientId);
  const contacts = share.choices.data?.clients.contacts.filter(value => client?.contactIds.includes(value.id)) ?? [];
  const recipient = contacts.find(value => value.id === share.draft.contactId);
  const errorKey = share.lookupError ? "formDelivery.sendLookup" :
    share.error === "Select a current recipient and use at most 4,000 message characters." ? "formDelivery.sendInvalid" : "formDelivery.sendFailed";
  // 기능 : 최초 확인 단계에 진입하면 수신자 확인 문구로 초점을 옮긴다.
  useEffect(function focusConfirmation() { if (share.confirm) confirmation.current?.focus(); }, [share.confirm]);
  // 기능 : 현재 확인 단계의 제출만 기존 발송 흐름으로 위임한다.
  function submit(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); void share.submit(); }
  return <>
    <div ref={share.choices.status} tabIndex={-1} role={share.choices.isError ? "alert" : "status"}>
      {share.choices.isFetching ? t({ key: "formDelivery.recipientsLoading" }) : share.choices.isError ? <>
        {locale === "en" ? share.choices.error.message : t({ key: "formDelivery.recipientsFailed" })}
        <Button variant="secondary" onClick={() => void share.choices.retry()}>{t({ key: "formDelivery.recipientsRetry" })}</Button>
      </> : null}
    </div>
    <form className="form-share-email" onSubmit={submit} onCompositionStart={share.composition.start} onCompositionEnd={share.composition.end}
      onKeyDown={share.keyDown} aria-describedby="form-share-status">
      <fieldset disabled={share.confirm || share.pending || !share.writable()}>
        <label>{t({ key: "formDelivery.client" })}<select value={share.draft.clientId} onChange={event => share.change("clientId", event.target.value)}>
          <option value="">{t({ key: "formEditor.select" })}</option>
          {share.choices.data?.clients.clients.map(value => <option key={value.id} value={value.id}>{value.displayName}</option>)}
        </select></label>
        <label>{t({ key: "formDelivery.project" })}<select value={share.draft.projectId} disabled={!client} onChange={event => share.change("projectId", event.target.value)}>
          <option value="">{t({ key: "formEditor.select" })}</option>
          {share.choices.data?.projects.filter(value => value.clientId === client?.id).map(value => <option key={value.id} value={value.id}>{value.name}</option>)}
        </select></label>
        <label>{t({ key: "formDelivery.recipient" })}<select id="form-share-contact" aria-describedby="form-share-status" value={share.draft.contactId} disabled={!client}
          onChange={event => share.change("contactId", event.target.value)}>
          <option value="">{t({ key: "formEditor.select" })}</option>
          {contacts.map(value => <option key={value.id} value={value.id}>{value.name} — {value.email}</option>)}
        </select></label>
        <label className="form-share-message">{t({ key: "formDelivery.emailMessage" })}
          <textarea id="form-share-message" aria-describedby="form-share-status" placeholder={t({ key: "formDelivery.messagePlaceholder" })}
            value={share.draft.message} onChange={event => share.change("message", event.target.value)} />
        </label>
      </fieldset>
      {share.confirm && !share.saved && <div className="form-share-confirm">
        <p ref={confirmation} tabIndex={-1}>{t({ key: "formDelivery.sendConfirm", values: { email: recipient?.email ?? "" } })}</p>
        <Button variant="secondary" onClick={share.cancelConfirm}>{t({ key: "common.cancel" })}</Button>
      </div>}
      <div id="form-share-status" ref={share.status} tabIndex={-1} role={share.error ? "alert" : "status"}>
        {share.error ? locale === "en" ? share.error : t({ key: errorKey }) : share.pending
          ? t({ key: share.saved ? "formDelivery.checkingDelivery" : "formDelivery.sending" }) : null}
      </div>
      <div className="form-share-actions">
        {share.saved ? <Button variant="secondary" disabled={share.pending || !share.lookupError} onClick={share.retryLookup}>
          {t({ key: "formDelivery.retryDelivery" })}
        </Button> : <Button type="submit" variant="primary" className="form-primary" disabled={!share.writable()} pending={share.pending}
          pendingLabel={{ key: "formDelivery.sending" }}>
          {t({ key: share.confirm ? "formDelivery.send" : "formDelivery.reviewSend" })}
        </Button>}
      </div>
    </form>
  </>;
}
