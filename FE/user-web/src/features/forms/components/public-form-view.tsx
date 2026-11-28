import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useFormStore } from "../data/form-context";
import { PublicFormEntry } from "./public-form-entry";
// 기능 : 공개 URL은 저장소의 게시 전용 투영만 읽고 내부 업무 목록이나 편집 권한을 제공하지 않는다.
export function PublicFormView() {
  const { workspaceId = "", formId = "" } = useParams(); const [params] = useSearchParams(); const location = useLocation(); const navigate = useNavigate(); const { store, state } = useFormStore(); const [reload, setReload] = useState(0);
  const query = useQuery({ queryKey: ["public-form", workspaceId, formId, state.version, state.scenario], queryFn: ({ signal }) => store.readPublic(workspaceId, formId, signal), retry: false, placeholderData: (previous, previousQuery) => previousQuery?.queryKey[1] === workspaceId && previousQuery.queryKey[2] === formId && previousQuery.queryKey[4] === state.scenario ? previous : undefined });
  const invalid = ["embed", "hideHeader"].some(key => params.has(key) && !["true", "false"].includes(params.get(key)!));
  return <main id="main-content" tabIndex={-1} className="public-form-view">{invalid ? <p role="alert">Invalid public form view.<button type="button" onClick={() => { const next = new URLSearchParams(params); next.delete("embed"); next.delete("hideHeader"); void navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { replace: true, state: location.state }); }}>Reset public form view</button></p> : query.isPending ? <p role="status">Loading published form…</p> : query.isError ? <p role="alert">{query.error.message}<button type="button" onClick={() => void query.refetch()}>Retry public form</button></p> : <PublicFormEntry key={`${workspaceId}:${formId}:${state.scenario}:${reload}`} form={query.data} shareId={params.get("share")} hideHeader={params.get("embed") === "true" && params.get("hideHeader") === "true"} onReload={() => setReload(value => value + 1)} />}</main>;
}
