import { useEffect } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { QueryScope } from "@/app/providers/query-scope";
import { usePreviewEnvironment } from "@/features/preview";
import { ContractWorkspace } from "@/features/contracts";
import "@/styles/contracts.css";
// 기능 : 계약 페이지의 조회·초안을 현재 계정·workspace 수명에 한정한다.
export function ContractsPage() { const { state } = usePreviewEnvironment(); useEffect(function title() { document.title = "Contracts | Bonsai"; }, []); return <QueryScope key={state.revision}><ContractWorkspace /></QueryScope>; }
// 기능 : 기존 계약 대기 경로에서 query·hash와 복귀 문맥을 유지한다.
export function ContractsRedirect() { const location = useLocation(); return <Navigate replace to={{ pathname: "/app/contracts", search: location.search, hash: location.hash }} state={location.state} />; }
