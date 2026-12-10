import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview";
import { useFormPublication } from "../hooks/use-form-publication";
import type { WorkspaceForm } from "../model/form-types";
// 기능 : 게시 확인·진행·실패·확정 조회를 표시하고 실제 게시 의도는 전용 훅에 전달한다.
export function FormPublish({form,scope,disabled,canPublish,canRead}:{form:WorkspaceForm;scope:PreviewScope;disabled:boolean;canPublish:()=>boolean;canRead:()=>boolean}){
  const flow=useFormPublication(form,scope,canPublish,canRead);
  return <><button ref={flow.trigger} type="button" className="form-primary" disabled={disabled||flow.pending} onClick={flow.open}>{form.published?"Publish changes":"Publish form"}</button>{flow.target&&<Dialog title="Publish form?" onClose={flow.close} canRestoreFocus={()=>false} className="form-publish-dialog"><div onCompositionStart={flow.composition.start} onCompositionEnd={flow.composition.end} onKeyDownCapture={event=>{if(event.key==="Enter"&&(event.nativeEvent.isComposing||event.nativeEvent.keyCode===229||flow.composition.blocked())){flow.composition.confirm();event.preventDefault();}}}><p>Publish the saved form and settings. Unsaved changes are not included.</p><div ref={flow.status} tabIndex={-1} role={flow.error?"alert":"status"} className={flow.error?"form-error":undefined}>{flow.error || (flow.pending?"Publishing…":"")}</div><div className="form-dialog-actions"><button type="button" onClick={flow.close}>Cancel publication</button>{flow.lookup?<button type="button" onClick={flow.verify}>Retry published form lookup</button>:<button type="button" className="form-primary" disabled={flow.pending||disabled} onClick={()=>void flow.confirm()}>{flow.pending?"Publishing…":"Confirm publication"}</button>}</div></div></Dialog>}</>;
}
