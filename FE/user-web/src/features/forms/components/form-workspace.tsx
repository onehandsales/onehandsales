import { Button } from "@/components/ui/button";
import { formatInstant } from "@/lib/i18n/formatters";
import { Search } from "lucide-react";
import { useLocale } from "@/lib/i18n/use-locale";
import { useEffect, useRef, type ChangeEvent, type MouseEvent } from "react";
import { Link,useLocation,useNavigate,useParams,useSearchParams } from "react-router-dom";
import { readFormProjectOrigin } from "../model/form-project-origin";
import { useForms } from "../hooks/use-forms";
import { FormEditor } from "./form-editor";
import { FormResponses } from "./form-responses";
import { FormTemplateBrowser } from "./form-template-browser";

// 기능 : 폼 생성 진입·저장 ID 재조회·문맥별 상태를 내부 업무 라우트와 연결한다.
export function FormWorkspace() {
  const { t, locale } = useLocale();
  const query = useForms(); const { formId } = useParams(); const [params] = useSearchParams(); const location = useLocation(); const navigate = useNavigate();
  const search = params.get("formSearch") ?? "";
  const data = query.data ?? query.retained;
  const row = data?.forms.find(value => value.id === formId);
  const origin = formId ? readFormProjectOrigin(location.state, query.scope, formId, data) : null;
  const responses = data?.responses.filter(value => value.formId === formId && (!origin || value.projectId === origin.projectId)) ?? [];
  // 기능 : 재조회 중 목록 검색은 유지하되 상세·삭제는 현재 방문의 첫 조회를 기다린다.
  const responseList = params.get("formView") === "responses" && !params.has("responseId") && !params.has("responseAction");
  const returning = useRef<{key: string; selector: string | null; owner: Element | null} | null>(null);
  // 기능 : 명시적인 생성·닫기 목적지의 현재 조회 이후에만 소유 초점을 복구한다.
  useEffect(function restoreDestination() {
    const task = returning.current; if (!task) return;
    if (task.key !== query.entry.source.getKey()) { returning.current = null; return; }
    if (query.isFetching || !query.entry.isCurrent()) return;
    const target = !task.selector ? task.owner instanceof HTMLElement && task.owner.isConnected ? task.owner : null : query.isError ? query.status.current : document.querySelector<HTMLElement>(task.selector);
    if (!target || target.matches(":disabled")) return;
    returning.current = null;
    if (document.activeElement === task.owner || document.activeElement === document.body || document.activeElement?.id === "main-content") target.focus();
  }, [query]);
  // 기능 : 현재 폼 대화상자가 가진 초점만 새 목적지 조회까지 인계한다.
  function rememberDestination(selector: string, owner: Element | null, owned: boolean) { if (owner instanceof HTMLElement) returning.current = {key: query.entry.source.getKey(), selector: owned ? selector : null, owner}; }
  // 기능 : 확정 ID 상세로 이동하며 생성 전용 query만 제거한다.
  function created(id: string) {
    if (!query.entry.isCurrent()) return;
    const owner = document.activeElement, owned = !!owner?.closest(".form-template-dialog, .form-new-dialog");
    const next = new URLSearchParams(params); ["create", "template", "templateTab", "templateSearch", "templateType", "templateIndustry", "templatePage"].forEach(key => next.delete(key));
    void navigate({pathname: `/app/forms/${encodeURIComponent(id)}`, search: next.toString(), hash: location.hash}, {state:location.state});
    rememberDestination("#form-title", owner, owned);
  }
  // 기능 : 폼 전용 query 변경에서도 기존 외부 query·hash·state를 보존한다.
  function update(values: Record<string, string | null>, replace = false) { if (!query.entry.isCurrent()) return; const next = new URLSearchParams(params); Object.entries(values).forEach(([key, value]) => { if (value) next.set(key, value); else next.delete(key); }); void navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { state: location.state, replace }); }
  // 기능 : 목록 검색어를 현재 주소에 기록해 브라우저로 복귀할 때 같은 결과를 찾을 수 있게 한다.
  function changeSearch(event: ChangeEvent<HTMLInputElement>) { update({ formSearch: event.currentTarget.value }, true); }
  // 기능 : 목록 진입 링크는 폼 전용 조회 조건을 정리하고 외부 문맥을 보존한다.
  function entrySearch(responses = false) { const next = new URLSearchParams(params); ["formView", "responseSearch", "responseOrder", "responseId", "responseAction"].forEach(key => next.delete(key)); if (responses) next.set("formView", "responses"); return next.toString(); }
  // 기능 : 생성 대화상자를 닫으며 생성 전 탐색 상태만 제거한다.
  function closeCreate() { if (!query.entry.isCurrent()) return; const owner = document.activeElement, owned = !!owner?.closest(".form-template-dialog, .form-new-dialog"); update({ create: null, template: null, templateTab: null, templateSearch: null, templateType: null, templateIndustry: null, templatePage: null }); rememberDestination(".forms-heading button", owner, owned); }
  // 기능 : 조회 중이거나 이탈한 행의 기존 링크 이동을 차단한다.
  function guardLink(event: MouseEvent<HTMLAnchorElement>) { if (!query.isCurrent() || query.isPlaceholderData || query.isFetching) event.preventDefault(); }
  const forms = (data?.forms ?? []).filter(form => form.content.title.toLowerCase().includes(search.trim().toLowerCase()));
  const ready = !query.isFetching && !query.isPlaceholderData && query.isSuccess;
  return <section className="forms-workspace">
    <div ref={query.status} tabIndex={-1} aria-label={t({ key: "formEditor.queryStatus" })}>
    {query.isError && <div role="alert">{locale === "en" ? query.error.message : t({ key: "formEditor.readFailed" })}<button onClick={() => void query.retry()}>{t({ key: "formEditor.retryLoad" })}</button></div>}
    {query.state.scenario === "denied" ? <p role="alert">{t({ key: "formEditor.denied" })}</p> : query.isPending ? <p role="status">{t({ key: "formEditor.loading" })}</p> : query.isError && !data ? null : formId ? !query.prepared && !(row && responseList && query.responsePrepared) ? <p role="status">{t({ key: "formEditor.loadingForm" })}</p> : row ? params.has("formView") && params.get("formView") !== "responses" ? <p role="alert">{t({ key: "formEditor.invalid" })}<button onClick={() => update({ formView: null })}>{t({ key: "formEditor.reset" })}</button></p> : params.get("formView") === "responses" ? <FormResponses key={`${row.id}:${query.scope.revision}:${query.state.scenario}`} scope={query.scope} editable={query.editable} canRead={() => ready && query.isCurrent()} form={row} responses={responses} /> : <FormEditor key={`${row.id}:${query.scope.revision}:${query.state.scenario}:${location.key}`} row={row} scope={query.scope} editable={query.editable && ready} canWrite={() => query.editable && ready && query.isCurrent()} canRead={() => ready && query.isCurrent()} /> : query.isFetching ? <p role="status">{t({ key: "formEditor.loadingForm" })}</p> : <div role="alert">{t({ key: "formEditor.missing" })} <Link onClick={guardLink} to={{ pathname: "/app/forms", search: location.search, hash: location.hash }} state={location.state}>{t({ key: "formEditor.return" })}</Link></div> : <>
      <header className="forms-heading">
        <h1>{t({ key: "formEditor.forms" })}</h1>
        <Button className="form-primary" disabled={!query.editable || !ready}
          onClick={() => { if (query.isCurrent()) update({ create: "form" }); }}>{t({ key: "formEditor.new" })}</Button>
      </header>
      {!!data?.forms.length && <label className="forms-search">
        <Search size={18} aria-hidden="true" />
        <input type="search" aria-label={t({ key: "formEditor.searchList" })} placeholder={t({ key: "formEditor.searchListHint" })}
          value={search} onChange={changeSearch} />
      </label>}
      {forms.length ? <div className="forms-list-scroll" role="region" tabIndex={0} aria-label={t({ key: "formEditor.forms" })}>
        <div className="forms-list" role="table" aria-label={t({ key: "formEditor.forms" })}>
          <div className="forms-list-columns" role="row">
            <span role="columnheader">{t({ key: "formEditor.title" })}</span>
            <span role="columnheader">{t({ key: "formEditor.responsesHead" })}</span>
            <span role="columnheader">{t({ key: "formEditor.questionsHead" })}</span>
            <span role="columnheader">{t({ key: "formEditor.created" })}</span>
          </div>
          {forms.map(form => <article key={form.id} data-form-id={form.id} role="row">
            <span role="cell"><Link onClick={guardLink} aria-disabled={!ready}
              to={{ pathname: `/app/forms/${encodeURIComponent(form.id)}`, search: entrySearch(), hash: location.hash }} state={location.state}>
              {form.content.title}</Link></span>
            <span role="cell"><Link onClick={guardLink} aria-disabled={!ready} className="form-response-count"
              to={{ pathname: `/app/forms/${encodeURIComponent(form.id)}`, search: entrySearch(true), hash: location.hash }} state={location.state}>
              {data?.responses.filter(value => value.formId === form.id).length ?? 0} {t({ key: "formEditor.response" })}
            </Link></span>
            <span role="cell">{form.content.questions.filter(question => !["content", "download"].includes(question.type)).length} {t({ key: "formEditor.questions" })}</span>
            <time role="cell" dateTime={new Date(form.createdAt).toISOString()}>
              {formatInstant(locale, form.createdAt, "Asia/Seoul", { dateStyle: "medium" })}
            </time>
          </article>)}
        </div>
      </div> : <p className="forms-empty" role="status">{t({ key: data?.forms.length && search.trim() ? "formEditor.noMatchingForms" : "formEditor.empty" })}</p>}
      {params.has("create") && !["form", "template"].includes(params.get("create")!) && <div role="alert">{t({ key: "formEditor.invalidCreation" })}<button onClick={closeCreate}>{t({ key: "formEditor.reset" })}</button></div>}
      {["form", "template"].includes(params.get("create") ?? "") && data && <FormTemplateBrowser key={query.state.contextRevision} templates={data.templates} scope={query.scope} editable={query.editable && ready} onClose={closeCreate} onCreated={created} />}
    </>}
    </div>
  </section>;
}
