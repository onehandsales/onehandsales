import { useEffect } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { QueryScope } from "@/app/providers/query-scope";
import { usePreviewEnvironment } from "@/features/preview";
import { ProposalWorkspace } from "@/features/proposals";
import "@/styles/proposals.css";
// 기능 : 제안서 조회와 초안 수명을 현재 계정·workspace에 한정한다.
export function ProposalsPage(){const {state}=usePreviewEnvironment();useEffect(function title(){document.title="Proposals | Bonsai";},[]);return <QueryScope key={state.revision}><ProposalWorkspace/></QueryScope>;}
// 기능 : 이전 제안서 진입 경로의 query·hash를 보존한다.
export function ProposalsRedirect(){const location=useLocation();return <Navigate replace to={{pathname:"/app/proposals",search:location.search,hash:location.hash}} state={location.state}/>;}
