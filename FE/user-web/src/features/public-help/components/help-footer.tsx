import { Link } from "react-router-dom";
import { HelpAppLink } from "./help-app-link";
import { HelpOutbound } from "./help-outbound";
import { useHelpNotice } from "../hooks/use-help-notice";
// 기능 : 당시 도움말 푸터의 앱·메일·제안 목적지를 실제 외부 호출 없이 연결한다.
export function HelpFooter() {
  const notice = useHelpNotice();
  return <footer className="help-footer"><Link to="/help" aria-label="Bonsai Help Center home"><img src="/bonsai-help/asset-00.png" alt="" /></Link><p>© Bonsai 2024</p><nav aria-label="Help footer"><HelpAppLink>Back to Bonsai</HelpAppLink><button type="button" onClick={event => notice.openNotice("email", event.currentTarget)}>Email Support</button><button type="button" onClick={event => notice.openNotice("feature", event.currentTarget)}>Feature Requests</button></nav>{notice.notice && <HelpOutbound kind={notice.notice} onClose={notice.closeNotice} />}</footer>;
}
