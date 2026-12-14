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
  const origin: unknown = location.state?.clientWorkOrigin;
  if (!/^\/app\/(projects|forms)(?:\/|$)/i.test(location.pathname) || !state.session || !state.workspaceId ||
      !origin || typeof origin !== "object") return null;
  const candidate = origin as Record<string, unknown>;
  const { actorId, workspaceId, pathname, search, hash, state: returnState } = candidate;
  if (actorId !== state.session.id || workspaceId !== state.workspaceId ||
      typeof pathname !== "string" || !/^\/app\/clients\/[^/?#]+\/*$/i.test(pathname) ||
      typeof search !== "string" || (search !== "" && !search.startsWith("?")) ||
      typeof hash !== "string" || (hash !== "" && !hash.startsWith("#"))) return null;
  const target = pathname + search + hash;
  if (previewReturnPath(target) !== target) return null;
  return <Link className="client-business-return" to={{ pathname, search, hash }} state={returnState} onClick={handleReturn}>
    <ArrowLeft size={18} aria-hidden="true" />{t({ key: "workspace.returnClient" })}
  </Link>;
}
