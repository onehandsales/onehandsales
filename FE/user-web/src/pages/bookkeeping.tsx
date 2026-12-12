import { useLocale } from "@/lib/i18n/use-locale";
import { useEffect } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { QueryScope } from "@/app/providers/query-scope";
import { usePreviewEnvironment } from "@/features/preview";
import { BookkeepingWorkspace, useBookkeepingStore } from "@/features/bookkeeping";
import "@/styles/bookkeeping.css";
import "@/styles/bookkeeping-bank.css";
// 기능 : 접근 범위나 시나리오 변경 때 이전 장부 결과와 초안을 폐기한다.
export function BookkeepingPage() { const { state: preview } = usePreviewEnvironment(); const { state } = useBookkeepingStore(); const { t } = useLocale(); useEffect(function title() { document.title = `${t({ key: "ledger.title" })} | OneHand CRM`; }, [t]); return <QueryScope key={`${preview.revision}:${state.contextRevision}`}><BookkeepingWorkspace /></QueryScope>; }
// 기능 : 기존 장부·비용 별칭을 query·hash·state와 객체 ID를 보존해 현재 조회 화면으로 연결한다.
export function BookkeepingRedirect({ expenses = false }: { expenses?: boolean }) { const location = useLocation(); const search = new URLSearchParams(location.search); if (expenses) search.set("tab", "expenses"); return <Navigate replace to={{ pathname: "/app/bookkeeping", search: search.toString(), hash: location.hash }} state={location.state} />; }
