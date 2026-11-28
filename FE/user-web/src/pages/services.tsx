import { useEffect } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { QueryScope } from "@/app/providers/query-scope";
import { usePreviewEnvironment } from "@/features/preview";
import { ServiceWorkspace } from "@/features/services";
import "@/styles/services.css";
// 기능 : 서비스 목록의 조회·초안 수명을 계정과 workspace별로 분리한다.
export function ServicesPage() { const { state } = usePreviewEnvironment(); useEffect(function title() { document.title = "Services | Bonsai"; }, []); return <QueryScope key={state.revision}><ServiceWorkspace /></QueryScope>; }
// 기능 : 기존 Services 진입점을 query·hash를 유지하여 정식 경로로 연결한다.
export function ServicesRedirect() { const location = useLocation(); return <Navigate replace to={{ pathname: "/app/services", search: location.search, hash: location.hash }} state={location.state} />; }
