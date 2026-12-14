import { Button } from "@/components/ui/button";
import { SelectField } from "@/components/ui/select-field";
import { useLocale } from "@/lib/i18n/use-locale";
import { Link, useLocation } from "react-router-dom";
import { Dialog } from "@/components/ui/dialog";
import { useClientFormSharing } from "../hooks/use-client-form-sharing";
import { publicFormPath } from "../model/form-sharing";
import { FormShareDialog } from "./form-share";

// 기능 : 고객에 명시적으로 연결된 응답만 표시하고 발행 폼을 같은 고객에게 공유한다.
export function ClientForms({ clientId }: { clientId: string }) {
  const { t } = useLocale(); const location = useLocation();
  const flow = useClientFormSharing(); const { query, forms, form, opening, sent } = flow;
  const origin = { actorId: query.scope.actorId, workspaceId: query.scope.workspaceId, pathname: location.pathname, search: location.search, hash: location.hash, state: { ...location.state, createdClientId: undefined } };
  const responses = query.data?.responses.filter(response => response.clientId === clientId) ?? [];
  return <section className="client-forms"><div className="client-panel-title"><h2>{t({ key: "clientRelated.forms" })}</h2><Button variant="secondary" ref={flow.trigger} className="client-pill" disabled={!query.editable || !query.isCurrent() || query.isFetching} onClick={flow.open}>{t({ key: "clientRelated.sendForm" })}</Button></div>
    {query.isPending ? <p role="status">{t({ key: "clientRelated.formsLoading" })}</p> : query.isError ? <p role="alert">{t({ key: "clientRelated.formsError" })}<Button variant="secondary" pending={query.isFetching} onClick={() => void query.retry()}>{t({ key: "clientRelated.formsRetry" })}</Button></p> : responses.length ? <ul className="client-related-list">{responses.map(response => <li key={response.id}><Link state={{ ...location.state, clientWorkOrigin: origin }} onClick={event => { if (!query.isCurrent()) event.preventDefault(); }} to={`/app/forms/${encodeURIComponent(response.formId)}?formView=responses&responseId=${encodeURIComponent(response.id)}`}>{response.snapshot.content.title}</Link><span>{response.displayName}</span></li>)}</ul> : <div className="client-empty client-empty-forms">{t({ key: "clientRelated.noForms" })}</div>}
    {sent && <p role="status">{t({ key: "clientRelated.sent", values: { email: sent.email } })} <Link to={`${publicFormPath(sent.workspaceId, sent.formId)}?share=${encodeURIComponent(sent.id)}`} onClick={event => { if (!query.isCurrent()) event.preventDefault(); }}>{t({ key: "clientRelated.openForm" })}</Link></p>}
    {opening && !opening.sharing && <Dialog title={t({ key: "clientRelated.sendForm" })} canRestoreFocus={() => false} onClose={() => flow.close()}><SelectField label={{ key: "clientRelated.selectForm" }} aria-label={t({ key: "clientRelated.selectForm" })} value={opening.selected} onChange={event => flow.select(event.target.value)}><option value="">{t({ key: "clientRelated.selectPlaceholder" })}</option>{forms.map(row => <option key={row.id} value={row.id}>{row.content.title}</option>)}</SelectField>{!forms.length && <p>{t({ key: "clientRelated.publishFirst" })} <Link to="/app/forms" state={{ ...location.state, clientWorkOrigin: origin }}>{t({ key: "clientRelated.goForms" })}</Link></p>}<div className="client-edit-actions"><Button variant="secondary" onClick={() => flow.close()}>{t({ key: "common.cancel" })}</Button><Button disabled={!form || !query.isCurrent()} onClick={flow.share}>{t({ key: "clientRelated.continue" })}</Button></div></Dialog>}
    {opening?.sharing && form && <FormShareDialog key={opening.id} form={form} scope={query.scope} clientId={clientId} canRead={() => query.isCurrent() && !query.isFetching} isOpen={flow.current} onClose={() => flow.close()} onSent={flow.close} />}
  </section>;
}
