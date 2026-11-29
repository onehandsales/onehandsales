import { useEffect } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { QueryScope } from "@/app/providers/query-scope";
import { usePreviewEnvironment } from "@/features/preview";
import { BookkeepingWorkspace, useBookkeepingStore } from "@/features/bookkeeping";
import "@/styles/bookkeeping.css";
import "@/styles/bookkeeping-bank.css";
// 기능 : 접근 범위나 시나리오 변경 때 이전 장부 결과와 초안을 폐기한다.
export function BookkeepingPage() { const { state: preview } = usePreviewEnvironment(); const { state } = useBookkeepingStore(); useEffect(function title() { document.title = "Bookkeeping | Bonsai"; }, []); return <QueryScope key={`${preview.revision}:${state.scenario}`}><BookkeepingWorkspace /></QueryScope>; }
// 기능 : 기존 장부 링크의 query·hash·state를 새 내부 경로에 보존한다.
export function BookkeepingRedirect() { const location = useLocation(); return <Navigate replace to={{ pathname: "/app/bookkeeping", search: location.search, hash: location.hash }} state={location.state} />; }
