import { useRef, type MouseEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { publicHistoryIndex, readPublicOrigin, usePublicExperience } from "@/features/public-web";
import { useLocale } from "@/lib/i18n/use-locale";
import { safeHelpOrigin } from "../data/help-navigation";

// 기능 : 같은 문서 안에서는 원래 이력을 복원하고 별도 문서에서는 기존 도움말 경로를 사용한다.
export function HelpBack({ supportOnly = false }: { supportOnly?: boolean }) {
  const { t } = useLocale();
  const { state, key } = useLocation();
  const { scope } = usePublicExperience();
  const navigate = useNavigate();
  const closing = useRef<string | undefined>(undefined);
  const origin = safeHelpOrigin(state?.helpOrigin ?? state?.supportOrigin);
  const entry = readPublicOrigin(state?.helpOriginEntry, scope);
  if (supportOnly && !origin?.startsWith("/support")) return null;
  // 기능 : 현재 출발 이력이 직전 항목일 때만 뒤로 이동하고 중복 조작을 차단한다.
  function returnToOrigin(event: MouseEvent<HTMLAnchorElement>) {
    if (!entry || entry.path !== origin || publicHistoryIndex() !== entry.index + 1 ||
        event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (closing.current === key) return;
    closing.current = key;
    void navigate(-1);
  }
  return <Link className="help-back" to={origin ?? "/help"} state={state?.helpReturnState ?? null} onClick={returnToOrigin}>← {t({ key: "resources.helpBack" })}</Link>;
}
