import { OneHandBrand } from "@/components/ui/onehand-brand";
import { useLocale } from "@/lib/i18n/use-locale";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { usePublicFormQuery } from "../hooks/use-public-form-query";
import { PublicFormEntry } from "./public-form-entry";
// 기능 : 공개 게시본 조회 상태와 방문별 답변 초안을 조합하며 내부 데이터는 노출하지 않는다.
export function PublicFormView() {
  const { t, locale } = useLocale();
  const {workspaceId="",formId=""}=useParams();const [params]=useSearchParams();const location=useLocation();const navigate=useNavigate();const query=usePublicFormQuery(workspaceId,formId);
  const embedded = params.get("embed") === "true";
  const invalid=["embed","hideHeader"].some(key=>params.has(key)&&!["true","false"].includes(params.get(key)!));
  // 기능 : 실제 현재 방문의 잘못된 표시 조건만 복구하고 다른 문맥을 보존한다.
  function reset(){if(!query.entry.isCurrent())return;const next=new URLSearchParams(params);next.delete("embed");next.delete("hideHeader");void navigate({pathname:location.pathname,search:next.toString(),hash:location.hash},{replace:true,state:location.state});}
  return <main id="main-content" tabIndex={-1} className="public-form-view" data-embedded={embedded}>
    {!embedded && <header className="form-public-brand"><OneHandBrand /></header>}
    {invalid ? <div className="form-public-status" role="alert">
      <p>{t({ key: "formDelivery.publicInvalid" })}</p><button type="button" onClick={reset}>{t({ key: "formDelivery.publicReset" })}</button>
    </div> : <>
      <div className="form-public-status" ref={query.status} tabIndex={-1} aria-live="polite">
        {query.isFetching ? <p role="status">{t({ key: "formDelivery.publicLoading" })}</p> : query.isError ? <div role="alert">
          <p>{locale === "en" ? query.error.message : t({ key: "formDelivery.publicUnavailable" })}</p>
          <button type="button" onClick={() => void query.retry()}>{t({ key: "formDelivery.publicRetry" })}</button>
        </div> : null}
      </div>
      {query.form && <PublicFormEntry key={query.panelKey} form={query.form} shareId={params.get("share")}
        hideHeader={embedded && params.get("hideHeader") === "true"} canUse={query.canUse} ready={query.ready} onReload={query.reloadPublished} />}
    </>}
  </main>;
}
