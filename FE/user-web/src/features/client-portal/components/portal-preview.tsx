import { Building2 } from "lucide-react";
import { useLocale } from "@/lib/i18n/use-locale";
import type { CSSProperties } from "react";
import { useObjectUrl } from "@/lib/use-object-url";
import type { PortalData } from "../model/portal-types";
// 기능 : 고객 데이터 없이 저장된 회사 브랜드와 포털 헤더만 관리용 도식으로 표시한다.
export function PortalPreview({ data, expanded = false }: { data: PortalData; expanded?: boolean }) {
  const { t } = useLocale();
  const header = useObjectUrl(data.settings.header?.file ?? null); const logo = useObjectUrl(data.brand.logo);
  return <div className="client-portal-preview" role="img" aria-label={t({ key: "portal.previewName", values: { access: t({ key: data.settings.enabled ? "portal.enabled" : "portal.disabled" }), branding: t({ key: data.settings.bonsaiBranding ? "portal.on" : "portal.off" }) } })} data-portal-id={data.settings.id} data-header-id={data.settings.header?.id} style={{ "--portal-color": data.brand.color, fontFamily: data.brand.font ?? undefined } as CSSProperties}>
    <div className="client-portal-cover" style={header ? { backgroundImage: `url("${header}")` } : undefined}/><span>{logo ? <img src={logo} alt={t({ key: "portal.logo" })}/> : <Building2 size={32} aria-hidden="true" />}</span><i/><i/><b/>
    {expanded && data.settings.bonsaiBranding && <small className="portal-preview-brand">OneHand CRM</small>}
  </div>;
}
