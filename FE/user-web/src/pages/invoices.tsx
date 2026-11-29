import { useEffect } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { QueryScope } from "@/app/providers/query-scope";
import { usePreviewEnvironment } from "@/features/preview";
import { InvoiceWorkspace, useInvoiceStore } from "@/features/invoices";
import "@/styles/invoices.css";
// 기능 : 권한·workspace·시나리오·표본 전환마다 오래된 조회와 초안을 폐기한다.
export function InvoicesPage() { const { state: preview } = usePreviewEnvironment(); const { state } = useInvoiceStore(); useEffect(function title() { document.title = "Invoices | Bonsai"; }, []); return <QueryScope key={`${preview.revision}:${state.scenario}:${state.sample}`}><InvoiceWorkspace /></QueryScope>; }
// 기능 : 기존 청구서 진입점을 query·hash·state를 보존하여 연결한다.
export function InvoicesRedirect() { const location = useLocation(); return <Navigate replace to={{ pathname: "/app/invoices", search: location.search, hash: location.hash }} state={location.state} />; }
