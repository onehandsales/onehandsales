import { useEffect } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { QueryScope } from "@/app/providers/query-scope";
import { usePreviewEnvironment } from "@/features/preview";
import { FormWorkspace, PublicFormView, FormEntryContext, type FormEntrySource } from "@/features/forms";
import "@/styles/forms.css";
// 기능 : 폼 페이지의 조회·편집 수명을 계정과 작업공간에 한정한다.
export function FormsPage({ entrySource }: { entrySource: FormEntrySource }) { const { state } = usePreviewEnvironment(); useEffect(function title() { document.title = "Forms | Bonsai"; }, []); return <FormEntryContext.Provider value={entrySource}><QueryScope key={state.revision}><FormWorkspace /></QueryScope></FormEntryContext.Provider>; }
// 기능 : 기존 폼 대기 경로를 외부 query·hash·state 손실 없이 새 업무 경로로 연결한다.
export function FormsRedirect() { const location = useLocation(); const params = new URLSearchParams(location.search); if (location.pathname !== "/app/pending/forms" && !params.has("create")) params.set("create", "form"); return <Navigate replace to={{ pathname: "/app/forms", search: params.toString(), hash: location.hash }} state={location.state} />; }

// 기능 : 공개 폼을 내부 업무 경계와 분리하고 이동마다 조회·입력 수명을 다시 만든다.
export function PublicFormPage({ entrySource }: { entrySource: FormEntrySource }) { const location = useLocation(); const { state } = usePreviewEnvironment(); return <FormEntryContext.Provider value={entrySource}><QueryScope key={`${state.revision}:${location.key}`}><PublicFormView /></QueryScope></FormEntryContext.Provider>; }
