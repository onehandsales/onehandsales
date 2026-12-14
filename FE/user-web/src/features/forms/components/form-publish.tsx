import { useLocale } from "@/lib/i18n/use-locale";
import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview";
import { useFormPublication } from "../hooks/use-form-publication";
import type { WorkspaceForm } from "../model/form-types";
// 기능 : 게시 확인·진행·실패·확정 조회를 표시하고 실제 게시 의도는 전용 훅에 전달한다.
export function FormPublish({form,scope,disabled,canPublish,canRead}:{form:WorkspaceForm;scope:PreviewScope;disabled:boolean;canPublish:()=>boolean;canRead:()=>boolean}){
  const { t, locale } = useLocale();
  const flow=useFormPublication(form,scope,canPublish,canRead);
  return <><button ref={flow.trigger} type="button" className="form-primary" disabled={disabled||flow.pending} onClick={flow.open}>{form.published?t({ key: "formEditor.publishChanges" }):t({ key: "formEditor.publish" })}</button>{flow.target&&<Dialog title={t({ key: "formEditor.publishQuestion" })} onClose={flow.close} canRestoreFocus={()=>false} className="form-publish-dialog"><div onCompositionStart={flow.composition.start} onCompositionEnd={flow.composition.end} onKeyDownCapture={event=>{if(event.key==="Enter"&&(event.nativeEvent.isComposing||event.nativeEvent.keyCode===229||flow.composition.blocked())){flow.composition.confirm();event.preventDefault();}}}><p>{t({ key: "formEditor.publishHelp" })}</p><div ref={flow.status} tabIndex={-1} role={flow.error?"alert":"status"} className={flow.error?"form-error":undefined}>{(flow.error && (locale === "en" ? flow.error : t({ key: "formEditor.publishFailed" }))) || (flow.pending?"Publishing…":"")}</div><div className="form-dialog-actions"><button type="button" onClick={flow.close}>{t({ key: "formEditor.cancelPublication" })}</button>{flow.lookup?<button type="button" onClick={flow.verify}>{t({ key: "formEditor.publishRetry" })}</button>:<button type="button" className="form-primary" disabled={flow.pending||disabled} onClick={()=>void flow.confirm()}>{flow.pending?t({ key: "formEditor.publishing" }):t({ key: "formEditor.publishConfirm" })}</button>}</div></div></Dialog>}</>;
}
