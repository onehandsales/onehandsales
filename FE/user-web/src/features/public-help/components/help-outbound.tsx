import { useLocale } from "@/lib/i18n/use-locale";
import { Dialog } from "@/components/ui/dialog";
import type { HelpOutboundKind } from "../data/help-context";
import { HelpAppLink } from "./help-app-link";
export type { HelpOutboundKind } from "../data/help-context";
const destinations = {
  email: { title: "Email support", description: "Contact support at the address below." },
  feature: { title: "Feature Requests", description: "Feature requests are currently unavailable." },
  app: { title: "Chat with us", description: "Continue to your workspace." },
  video: { title: "Client Portal video unavailable", description: "This video is currently unavailable." },
  branding: { title: "Branding settings", description: "Manage your portal and document branding." },
} as const;
// 기능 : 확인된 외부 목적지와 후속 설정을 로컬 모달로 안내한다.
export function HelpOutbound({ kind, onClose, source }: { kind: HelpOutboundKind; onClose: () => void; source?: "support" }) {
  const { t } = useLocale();
  const email = kind === "email";
  const workspace = kind === "app";
  const branding = kind === "branding";
  const localized = source === "support" && (email || workspace);
  const item = destinations[kind];
  const title = localized ? t({ key: email ? "commercialSite.emailSupport" : "commercialSite.appSupport" }) : item.title;
  const description = localized ? t({ key: email ? "commercialSite.emailDescription" : "commercialSite.appDescription" }) : item.description;
  return <Dialog title={title} description={description} onClose={onClose}>
    {email && <p>support@hellobonsai.com</p>}
    {(workspace || branding) && <HelpAppLink target={branding ? "/app/settings/branding" : "/app"} onNavigate={onClose}>
      {branding ? "Open branding settings" : localized ? t({ key: "commercialSite.continueApp" }) : "Continue to app"}
    </HelpAppLink>}
    <p><button type="button" onClick={onClose}>{localized ? t({ key: "publicSite.backPage" }) : "Back"}</button></p>
  </Dialog>;
}
