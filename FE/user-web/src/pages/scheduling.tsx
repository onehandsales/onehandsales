import { useEffect } from "react";
import { Navigate, useLocation, useParams } from "react-router-dom";
import { QueryScope } from "@/app/providers/query-scope";
import { usePreviewEnvironment } from "@/features/preview";
import { SchedulingWorkspace, PublicBookingView, SchedulingEntryContext, type SchedulingEntrySource } from "@/features/scheduling";
import "@/styles/scheduling.css";
// 기능 : 예약 페이지의 조회·초안 수명을 계정·작업공간에 한정한다.
export function SchedulingPage({ entrySource }: { entrySource: SchedulingEntrySource }) { const { state } = usePreviewEnvironment(); useEffect(function title() { document.title = "Scheduling | Bonsai"; }, []); return <SchedulingEntryContext.Provider value={entrySource}><QueryScope key={state.revision}><SchedulingWorkspace /></QueryScope></SchedulingEntryContext.Provider>; }
// 기능 : 예약 대기 경로를 외부 query·hash·state 손실 없이 현재 경로로 복구한다.
export function SchedulingRedirect() { const location = useLocation(); return <Navigate replace to={{ pathname: "/app/scheduling", search: location.search, hash: location.hash }} state={location.state} />; }

// 기능 : 공개 조회는 내부 세션 가드 밖에서 읽고 실행 범위·유형 변경 시 이전 조회 캐시를 정리한다.
export function PublicBookingPage({ entrySource }: { entrySource: SchedulingEntrySource }) { const { state } = usePreviewEnvironment(); const { workspaceId, eventTypeId } = useParams(); return <SchedulingEntryContext.Provider value={entrySource}><QueryScope key={`${state.revision}:${workspaceId}:${eventTypeId}`}><PublicBookingView /></QueryScope></SchedulingEntryContext.Provider>; }
