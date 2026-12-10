import { Link } from "react-router-dom";
import { Dialog } from "@/components/ui/dialog";
import { useClientFormSharing } from "../hooks/use-client-form-sharing";
import { publicFormPath } from "../model/form-sharing";
import { FormShareDialog } from "./form-share";

// 기능 : 고객에 명시적으로 연결된 응답만 표시하고 발행 폼을 같은 고객에게 공유한다.
export function ClientForms({ clientId }: { clientId: string }) {
  const flow = useClientFormSharing(); const { query, forms, form, opening, sent } = flow;
  const responses = query.data?.responses.filter(response => response.clientId === clientId) ?? [];
  return <section className="client-forms"><div className="client-panel-title"><h2>Forms</h2><button ref={flow.trigger} className="client-pill" disabled={!query.editable || !query.isCurrent() || query.isFetching} onClick={flow.open}>Send Form</button></div>
    {query.isPending ? <p role="status">Loading forms…</p> : query.isError ? <p role="alert">{query.error.message}<button onClick={() => void query.retry()}>Retry forms</button></p> : responses.length ? <ul className="client-related-list">{responses.map(response => <li key={response.id}><Link onClick={event => { if (!query.isCurrent()) event.preventDefault(); }} to={`/app/forms/${encodeURIComponent(response.formId)}?formView=responses&responseId=${encodeURIComponent(response.id)}`}>{response.snapshot.content.title}</Link><span>{response.displayName}</span></li>)}</ul> : <div className="client-empty client-empty-forms">No forms have been completed yet.</div>}
    {sent && <p role="status">Form sent to {sent.email}. <Link to={`${publicFormPath(sent.workspaceId, sent.formId)}?share=${encodeURIComponent(sent.id)}`} onClick={event => { if (!query.isCurrent()) event.preventDefault(); }}>Open form</Link></p>}
    {opening && !opening.sharing && <Dialog title="Send Form" canRestoreFocus={() => false} onClose={() => flow.close()}><label>Form<select aria-label="Select form to send" value={opening.selected} onChange={event => flow.select(event.target.value)}><option value="">Select a form</option>{forms.map(row => <option key={row.id} value={row.id}>{row.content.title}</option>)}</select></label>{!forms.length && <p>Publish a form before sending it to this client. <Link to="/app/forms">Go to Forms</Link></p>}<button type="button" onClick={() => flow.close()}>Cancel</button><button type="button" disabled={!form || !query.isCurrent()} onClick={flow.share}>Continue</button></Dialog>}
    {opening?.sharing && form && <FormShareDialog key={opening.id} form={form} scope={query.scope} clientId={clientId} canRead={() => query.isCurrent() && !query.isFetching} isOpen={flow.current} onClose={() => flow.close()} onSent={flow.close} />}
  </section>;
}
