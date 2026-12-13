import { useLocale } from "@/lib/i18n/use-locale";
import { OneHandBrand } from "@/components/ui/onehand-brand";
import { Link } from "react-router-dom";
import { HelpAppLink } from "./help-app-link";
import { HelpOutbound } from "./help-outbound";
import { useHelpNotice } from "../hooks/use-help-notice";
// 기능 : 당시 도움말 푸터의 앱·메일·제안 목적지를 실제 외부 호출 없이 연결한다.
export function HelpFooter() {
  const { t } = useLocale();
  const notice = useHelpNotice();
  return <footer className="help-footer"><Link to="/help" aria-label={t({ key: "resources.helpHome" })}><OneHandBrand/></Link><nav aria-label={t({ key: "resources.helpFooter" })}><HelpAppLink>{t({ key: "resources.app" })}</HelpAppLink><button type="button" onClick={event => notice.openNotice("email", event.currentTarget)}>{t({ key: "commercialSite.emailSupport" })}</button><button type="button" onClick={event => notice.openNotice("feature", event.currentTarget)}>{t({ key: "resources.requests" })}</button></nav>{notice.notice && <HelpOutbound kind={notice.notice} onClose={notice.closeNotice} />}</footer>;
}
