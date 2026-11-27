import { useEffect } from "react";
import { useLocation, Navigate } from "react-router-dom";
import { QueryScope } from "@/app/providers/query-scope";
import { usePreviewEnvironment } from "@/features/preview";
import { TimeWorkspace } from "@/features/time-tracking/components/time-workspace";
// 기능 : 계정·작업공간별 시간 목록 조회 수명을 분리한다.
export function TimeTrackingPage() { const { state } = usePreviewEnvironment(); useEffect(function pageTitle() { document.title = "Time Tracking | Bonsai"; }, []); return <QueryScope key={state.revision}><TimeWorkspace /></QueryScope>; }
// 기능 : 이전 준비 경로를 query·hash·이력 문맥을 보존해 정식 시간 경로로 연결한다.
export function TimeTrackingRedirect() { const location = useLocation(); return <Navigate replace to={{ pathname: "/app/time-tracking", search: location.search, hash: location.hash }} state={location.state} />; }
