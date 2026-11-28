import { useQuery } from "@tanstack/react-query";
import { useParams, useSearchParams } from "react-router-dom";
import { useFormStore } from "../data/form-context";
import { FormDocument } from "./form-document";
// 기능 : 공개 URL은 저장소의 게시 전용 투영만 읽고 내부 업무 목록이나 편집 권한을 제공하지 않는다.
export function PublicFormView() {
  const { workspaceId = "", formId = "" } = useParams(); const [params, setParams] = useSearchParams(); const { store, state } = useFormStore();
  const query = useQuery({ queryKey: ["public-form", workspaceId, formId, state.version, state.scenario], queryFn: ({ signal }) => store.readPublic(workspaceId, formId, signal), retry: false });
  const invalid = ["embed", "hideHeader"].some(key => params.has(key) && !["true", "false"].includes(params.get(key)!));
  return <main className="public-form-view">{invalid ? <p role="alert">Invalid public form view.<button type="button" onClick={() => { const next = new URLSearchParams(params); next.delete("embed"); next.delete("hideHeader"); setParams(next, { replace: true }); }}>Reset public form view</button></p> : query.isPending ? <p role="status">Loading published form…</p> : query.isError ? <p role="alert">{query.error.message}<button type="button" onClick={() => void query.refetch()}>Retry public form</button></p> : <><FormDocument content={query.data.published.content} settings={query.data.published.settings} hideHeader={params.get("embed") === "true" && params.get("hideHeader") === "true"} /><p className="form-sample-note">Local published preview · version {query.data.published.version}. Response input is not available in this preview yet.</p></>}</main>;
}
