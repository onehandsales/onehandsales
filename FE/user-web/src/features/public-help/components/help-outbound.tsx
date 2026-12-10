import { Dialog } from "@/components/ui/dialog";
import type { HelpOutboundKind } from "../data/help-context";
import { HelpAppLink } from "./help-app-link";
export type { HelpOutboundKind } from "../data/help-context";
const destinations = {
  email: { title: "Email support", source: "mailto:support@hellobonsai.com", description: "Contact support at the address below." },
  feature: { title: "Feature Requests", source: "https://bonsai.cnflx.io/", description: "Feature requests are currently unavailable." },
  app: { title: "Chat with us", source: "https://app.hellobonsai.com/vendor/dashboard", description: "Continue to your workspace." },
  video: { title: "Client Portal video unavailable", source: "https://www.youtube.com/embed/m1cRQ1aIIrs", description: "This video is currently unavailable." },
  branding: { title: "Branding settings", source: "https://app.hellobonsai.com/settings/branding", description: "Manage your portal and document branding." },
} as const;
// 기능 : 확인한 외부 목적지와 미제공 영상·후속 설정을 실제 호출 없는 로컬 모달로 안내한다.
export function HelpOutbound({ kind, onClose }: { kind: HelpOutboundKind; onClose: () => void }) {
  const item = destinations[kind];
  return <Dialog title={item.title} description={item.description} onClose={onClose}><p className="help-source-url">{item.source}</p>{(kind === "app" || kind === "branding") && <HelpAppLink target={kind === "branding" ? "/app/settings/branding" : "/app"} onNavigate={onClose}>{kind === "branding" ? "Open branding settings" : "Continue to app"}</HelpAppLink>}<p><button type="button" onClick={onClose}>Back</button></p></Dialog>;
}
