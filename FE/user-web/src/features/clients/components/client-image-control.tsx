import { Button } from "@/components/ui/button";
import { Toast } from "@/components/ui/toast";
import { useLocale } from "@/lib/i18n/use-locale";
import { Dialog } from "@/components/ui/dialog";
import { useObjectUrl } from "@/lib/use-object-url";
import { X } from "lucide-react";
import { useRef,useState } from "react";
import { useClientAction } from "../hooks/use-client-action";
import { useClientImageDraft } from "../hooks/use-client-image-draft";
import { useClients } from "../hooks/use-clients";
import type { ClientCompany } from "../model/client-types";
import { ClientAvatar } from "./client-avatar";
// 기능 : 현재 고객 이미지와 새 파일 미리보기를 분리하고 Save 성공에만 저장 원본을 교체한다.
function ClientImageEditor({ client, onClose, onSaved }: { client: ClientCompany; onClose: () => void; onSaved: () => void }) {
  const { t } = useLocale();
  const { store, scope } = useClients(); const action = useClientAction(); const draft = useClientImageDraft(client.image);
  const input = useRef<HTMLInputElement>(null); const [revision] = useState(client.imageRevision); const url = useObjectUrl(draft.image?.file ?? null);
  // 기능 : 편집 시작 버전의 이미지 속성만 저장해 다른 필드 변경을 덮지 않는다.
  function save() { if (!action.isCurrent() || !draft.changed || draft.reading || draft.error) return; void action.run(signal => store.edit(scope, { kind: "image", clientId: client.id, revision, image: draft.image }, signal), () => { action.cancel(); onSaved(); }); }
  // 기능 : 모달을 닫는 순간 저장·읽기를 취소한 뒤 현재 호출자에게 복귀한다.
  function close() { if (!action.isCurrent()) return; action.cancel(); draft.cancel(); onClose(); }
  return <Dialog title={t({ key: "clientImage.title" })} onClose={close}><p>{t({ key: "clientImage.help" })}</p><div className="client-image-preview">{url ? <img src={url} alt={t({ key: "clientImage.preview" })} /> : <span>{t({ key: "clientImage.empty" })}</span>}</div><input ref={input} type="file" aria-label={t({ key: "clientImage.chooseLabel" })} accept="image/png,image/jpeg,image/webp" hidden disabled={action.pending} onChange={event => { if (!action.isCurrent()) return; const file = event.target.files?.[0]; event.target.value = ""; if (file) void draft.select(file); }} /><Button variant="secondary" className="client-pill" disabled={action.pending} onClick={() => { if (action.isCurrent()) input.current?.click(); }}>{t({ key: "clientImage.choose" })}</Button>{draft.image && <p className="client-image-filename">{draft.image.name}</p>}{draft.reading && <p role="status">{t({ key: "clientImage.reading" })}</p>}{draft.error && <div role="alert" className="client-error"><p>{t(draft.error)}</p><Button variant="secondary" onClick={() => { if (action.isCurrent()) void draft.retry(); }}>{t({ key: "clientImage.retry" })}</Button></div>}{action.error && <p role="alert" className="client-error">{t(action.error)}</p>}<div className="client-edit-actions"><Button variant="secondary" onClick={close}>{t({ key: "common.cancel" })}</Button><Button className="client-primary" pending={action.pending} pendingLabel={{ key: "common.saving" }} onClick={save} disabled={!draft.changed || draft.reading || !!draft.error || action.pending}>{t({ key: "clientImage.save" })}</Button></div></Dialog>;
}
// 기능 : 고객 이미지 편집을 열고 실제 이미지가 있을 때만 제거 진입을 제공한다.
export function ClientImageControl({ client, onUpdated }: { client: ClientCompany; onUpdated: () => void }) {
  const { t } = useLocale();
  const { store, scope } = useClients(); const action = useClientAction(); const [editing, setEditing] = useState(false); const [removing, setRemoving] = useState<number | null>(null); const [notice, setNotice] = useState(false);
  // 기능 : 현재 선택 이미지 버전만 제거하고 이니셜로 복귀한다.
  function remove() { if (!action.isCurrent() || removing === null) return; void action.run(signal => store.edit(scope, { kind: "image", clientId: client.id, revision: removing, image: null }, signal), () => { action.cancel(); setRemoving(null); setNotice(true); onUpdated(); }); }
  // 기능 : 현재 방문에서만 이미지 편집 표시를 변경한다.
  function edit(value: boolean) { if (!action.isCurrent()) return; action.cancel(); setNotice(false); setEditing(value); }
  // 기능 : 현재 이미지 제거 요청만 취소하고 이전 모달의 닫기는 무시한다.
  function closeRemove() { if (!action.isCurrent()) return; action.cancel(); setRemoving(null); }
  return <><div className="client-image-control"><button className="client-avatar client-large-avatar" aria-label={t({ key: "clientImage.update" })} onClick={() => edit(true)}><ClientAvatar client={client} /><span className="client-image-overlay">{t({ key: "clientImage.overlay" })}</span></button>{client.image && <button className="client-image-remove" aria-label={t({ key: "clientImage.removeLabel" })} onClick={() => { if (!action.isCurrent()) return; action.cancel(); setNotice(false); setRemoving(client.imageRevision); }}><X size={16} aria-hidden="true" /></button>}</div>
    {editing && <ClientImageEditor client={client} onClose={() => edit(false)} onSaved={() => { if (!action.isCurrent()) return; action.cancel(); setEditing(false); setNotice(true); onUpdated(); }} />}
    {removing !== null && <Dialog title={t({ key: client.image ? "clientImage.removeTitle" : "clientImage.nothingTitle" })} onClose={closeRemove}><p>{t({ key: client.image ? "clientImage.removeHelp" : "clientImage.nothingHelp" })}</p>{action.error && <p role="alert" className="client-error">{t(action.error)}</p>}<div className="client-edit-actions"><Button variant="secondary" onClick={closeRemove}>{t({ key: client.image ? "common.cancel" : "common.confirm" })}</Button>{client.image && <Button variant="danger" className="client-primary" pending={action.pending} pendingLabel={{ key: "common.saving" }} onClick={remove}>{t({ key: "clientImage.remove" })}</Button>}</div></Dialog>}
    {notice && <Toast className="client-notice" message={{ key: "clientImage.saved" }} onDismiss={() => { if (action.isCurrent()) setNotice(false); }} />}
  </>;
}
