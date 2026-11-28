import { useRef, useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview";
import { useFormStore } from "../data/form-context";
import { useFormMutation } from "../hooks/use-form-mutation";
import type { WorkspaceForm } from "../model/form-types";
// 기능 : 게시 확인과 취소를 저장·응답 생성에서 분리하고 확인 당시 저장 버전을 고정한다.
export function FormPublish({ form, scope, disabled }: { form: WorkspaceForm; scope: PreviewScope; disabled: boolean }) {
  const { store } = useFormStore(); const mutation = useFormMutation(); const [target, setTarget] = useState<{ revision: number; settingsRevision: number } | null>(null); const intent = useRef(crypto.randomUUID());
  // 기능 : 닫기는 진행 중 게시를 취소하며 저장 내용과 기존 게시본을 유지한다.
  function close() { mutation.cancel(); setTarget(null); }
  // 기능 : 같은 의도의 재시도만 허용하고 게시 ID·버전 재조회 후 확인창을 닫는다.
  async function confirm() { if (!target || disabled) return; const result = await mutation.run(signal => store.publishForm(scope, form.id, target.revision, target.settingsRevision, intent.current, signal)); if (result?.published && store.current(scope, form.id)?.published?.version === result.published.version) setTarget(null); }
  return <><button type="button" className="form-primary" disabled={disabled || mutation.pending} onClick={() => { intent.current = crypto.randomUUID(); setTarget({ revision: form.revision, settingsRevision: form.settingsRevision }); }}>{form.published ? "Publish changes" : "Publish form"}</button>{target && <Dialog title="Publish form?" onClose={close} className="form-publish-dialog"><p>Publish the saved form and settings. Unsaved changes are not included.</p><p>This updates the local public form. No email or response is created.</p>{mutation.error && <p role="alert" className="form-error">{mutation.error}</p>}<div className="form-dialog-actions"><button type="button" onClick={close}>Cancel publication</button><button type="button" className="form-primary" disabled={mutation.pending || disabled} onClick={() => void confirm()}>{mutation.pending ? "Publishing…" : "Confirm publication"}</button></div></Dialog>}</>;
}
