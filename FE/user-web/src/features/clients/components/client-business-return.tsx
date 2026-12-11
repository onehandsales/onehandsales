import { Link, useLocation } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useLocale } from "@/lib/i18n/use-locale";
import { previewReturnPath, usePreviewEnvironment } from "@/features/preview";
import { useClientEntry } from "../hooks/use-client-entry";
import type { MouseEvent } from "react";

// 기능 : 고객에서 연 프로젝트·폼은 같은 사용자·작업공간의 원래 고객 보기와 목록 조건으로 복귀한다.
export function ClientBusinessReturn() {
  const location = useLocation(); const entry = useClientEntry(); const { state } = usePreviewEnvironment(); const { t } = useLocale();
  // 기능 : 이전 방문에서 남은 복귀 클릭은 차단하고 현재 링크의 브라우저 기본 동작을 유지한다.
  function handleReturn(event: MouseEvent<HTMLAnchorElement>) { if (!entry.isCurrent()) event.preventDefault(); }
  const origin = location.state?.clientWorkOrigin;
  if (!/^\/app\/(projects|forms)(?:\/|$)/.test(location.pathname) || !origin || origin.actorId !== state.session?.id || origin.workspaceId !== state.workspaceId || typeof origin.pathname !== "string" || !/^\/app\/clients\/[^/]+$/.test(origin.pathname) || typeof origin.search !== "string" || typeof origin.hash !== "string") return null;
  const target = origin.pathname + origin.search + origin.hash;
  if (previewReturnPath(target) !== target) return null;
  return <Link className="client-business-return" to={{ pathname: origin.pathname, search: origin.search, hash: origin.hash }} state={origin.state} onClick={handleReturn}><ArrowLeft size={18} aria-hidden="true" />{t({ key: "workspace.returnClient" })}</Link>;
}
