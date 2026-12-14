import { useLocale } from "@/lib/i18n/use-locale";
import { Dialog } from "@/components/ui/dialog";
import type { HelpOutboundKind } from "../data/help-context";
import { HelpAppLink } from "./help-app-link";
export type { HelpOutboundKind } from "../data/help-context";
const destinations = {
  email: { title: "commercialSite.emailSupport", description: "commercialSite.emailDescription" },
  feature: { title: "resources.requests", description: "resources.requestUnavailable" },
  app: { title: "commercialSite.appSupport", description: "commercialSite.appDescription" },
  video: { title: "resources.videoTitle", description: "commercialSite.videoUnavailable" },
  branding: { title: "resources.branding", description: "resources.brandingHelp" },
} as const;
// 기능 : 확인된 외부 목적지와 후속 설정을 로컬 모달로 안내한다.
export function HelpOutbound({ kind, onClose }: { kind: HelpOutboundKind; onClose: () => void }) {
  const { t } = useLocale();
  const email = kind === "email";
  const workspace = kind === "app";
  const branding = kind === "branding";
  const item = destinations[kind];
  return <Dialog title={t({ key: item.title })} description={t({ key: item.description })} onClose={onClose}>
    {email && <p>support@hellobonsai.com</p>}
    {(workspace || branding) && <HelpAppLink target={branding ? "/app/settings/branding" : "/app"} onNavigate={onClose}>
      {t({ key: branding ? "resources.openBranding" : "commercialSite.continueApp" })}
    </HelpAppLink>}
    <p><button type="button" onClick={onClose}>{t({ key: "publicSite.backPage" })}</button></p>
  </Dialog>;
}
