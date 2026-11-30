import type { CSSProperties } from "react";
import { useObjectUrl } from "@/lib/use-object-url";
import type { PortalData } from "../model/portal-types";
// 기능 : 고객 데이터 없이 저장된 회사 브랜드와 포털 헤더만 관리용 도식으로 표시한다.
export function PortalPreview({ data, expanded = false }: { data: PortalData; expanded?: boolean }) {
  const header = useObjectUrl(data.settings.header?.file ?? null); const logo = useObjectUrl(data.brand.logo);
  return <div className="client-portal-preview" role="img" aria-label={`Client portal preview; access ${data.settings.enabled ? "enabled" : "disabled"}; Bonsai Branding ${data.settings.bonsaiBranding ? "on" : "off"}`} data-portal-id={data.settings.id} data-header-id={data.settings.header?.id} style={{ "--portal-color": data.brand.color, fontFamily: data.brand.font ?? undefined } as CSSProperties}>
    <div className="client-portal-cover" style={header ? { backgroundImage: `url("${header}")` } : undefined}/><span>{logo ? <img src={logo} alt="Company logo"/> : "JD"}</span><i/><i/><b/>
    {expanded && data.settings.bonsaiBranding && <small className="portal-preview-brand">Powered by bonsai</small>}
  </div>;
}
