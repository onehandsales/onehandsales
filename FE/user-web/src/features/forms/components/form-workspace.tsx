import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import type { Scenario } from "@/features/preview";
import { useForms } from "../hooks/use-forms";
import { FormEditor } from "./form-editor";
import { FormTemplateBrowser } from "./form-template-browser";
import { FormResponses } from "./form-responses";
import { useFormMutation } from "../hooks/use-form-mutation";

// 기능 : 폼 생성 진입·저장 ID 재조회·문맥별 상태를 내부 업무 라우트와 연결한다.
export function FormWorkspace() {
  const query = useForms(); const { formId } = useParams(); const [params] = useSearchParams(); const location = useLocation(); const navigate = useNavigate();
  const row = query.data?.forms.find(value => value.id === formId);
  const sampleMutation = useFormMutation();
  // 기능 : 폼 전용 query 변경에서도 기존 외부 query·hash·state를 보존한다.
  function update(values: Record<string, string | null>) { const next = new URLSearchParams(params); Object.entries(values).forEach(([key, value]) => { if (value) next.set(key, value); else next.delete(key); }); void navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { state: location.state }); }
  // 기능 : 목록 진입 링크는 폼 전용 조회 조건을 정리하고 외부 문맥을 보존한다.
  function entrySearch(responses = false) { const next = new URLSearchParams(params); ["formView", "responseSearch", "responseOrder", "responseId", "responseAction"].forEach(key => next.delete(key)); if (responses) next.set("formView", "responses"); return next.toString(); }
  // 기능 : 생성 대화상자를 닫으며 생성 전 탐색 상태만 제거한다.
  function closeCreate() { update({ create: null, template: null, templateTab: null, templateSearch: null, templateType: null, templateIndustry: null, templatePage: null }); }
  return <section className="forms-workspace">
    {query.state.scenario === "denied" ? <p role="alert">Forms are unavailable in this access scenario.</p> : query.isPending ? <p role="status">Loading forms…</p> : query.isError ? <div role="alert">{query.error.message}<button onClick={() => void query.refetch()}>Retry loading forms</button></div> : formId ? row ? params.has("formView") && params.get("formView") !== "responses" ? <p role="alert">Invalid form view.<button onClick={() => update({ formView: null })}>Reset form view</button></p> : params.get("formView") === "responses" ? <FormResponses key={`${row.id}:${query.scope.revision}:${query.state.scenario}`} scope={query.scope} editable={query.editable} form={row} responses={query.data?.responses.filter(value => value.formId === row.id) ?? []} /> : <FormEditor key={`${row.id}:${query.scope.revision}:${query.state.scenario}:${location.key}`} row={row} scope={query.scope} editable={query.editable} /> : query.isFetching ? <p role="status">Loading form…</p> : <div role="alert">Form unavailable. <Link to={{ pathname: "/app/forms", search: location.search, hash: location.hash }} state={location.state}>Return to forms</Link></div> : <>
      <header className="forms-heading"><h1>Forms</h1><button className="form-primary" disabled={!query.editable} onClick={() => update({ create: "form" })}>New Form</button></header>
      <div className="forms-list" role="table" aria-label="Forms"><div className="forms-list-columns" role="row"><span role="columnheader">Title</span><span role="columnheader"># Responses</span><span role="columnheader"># Questions</span><span role="columnheader">Created</span></div>{query.data?.forms.length ? query.data.forms.map(form => <article key={form.id} data-form-id={form.id} role="row"><span role="cell"><Link to={{ pathname: `/app/forms/${encodeURIComponent(form.id)}`, search: entrySearch(), hash: location.hash }} state={location.state}>{form.content.title}</Link></span><span role="cell"><Link className="form-response-count" to={{ pathname: `/app/forms/${encodeURIComponent(form.id)}`, search: entrySearch(true), hash: location.hash }} state={location.state}>{query.data.responses.filter(value => value.formId === form.id).length} Response</Link></span><span role="cell">{form.content.questions.filter(question => !["content", "download"].includes(question.type)).length} Questions</span><time role="cell" dateTime={new Date(form.createdAt).toISOString()}>{new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "Asia/Seoul" }).format(form.createdAt)}</time></article>) : <p>No forms yet.</p>}</div>
      {params.has("create") && !["form", "template"].includes(params.get("create")!) && <div role="alert">Invalid form creation view.<button onClick={closeCreate}>Reset form view</button></div>}
      {["form", "template"].includes(params.get("create") ?? "") && query.data && <FormTemplateBrowser key={query.state.scenario} templates={query.data.templates} scope={query.scope} editable={query.editable} onClose={closeCreate} />}
    </>}
    <details className="form-tools"><summary>Form preview controls</summary><label>Form scenario<select aria-label="Form scenario" value={query.state.scenario} onChange={event => query.store.setScenario(event.target.value as Scenario)}>{["normal", "slow", "read-error", "write-error", "empty", "denied"].map(value => <option key={value}>{value}</option>)}</select></label><button type="button" disabled={!query.editable || sampleMutation.pending} onClick={() => void sampleMutation.run(signal => query.store.loadSamples(query.scope, signal))}>Load recorded 0 / 2 response samples</button>{sampleMutation.error && <p role="alert">{sampleMutation.error}</p>}<p>Local memory only. Refresh and new tabs start a new sample. Recorded samples use independent form IDs; they do not represent new submissions. Previewing a template never publishes or submits a form.</p></details>
  </section>;
}
