import { useLocale } from "@/lib/i18n/use-locale";
import { useLogoUrl } from "@/features/company-settings/hooks/use-company-logo";
import type { BrandDraft } from "../model/branding-types";
// 기능 : 편집 초안의 헤더·로고만 즉시 표시하고 실제 문서 생성·청구·결제를 수행하지 않는다.
export function SampleInvoice({ draft }: { draft: BrandDraft }) {
  const { t } = useLocale();
  const logo = useLogoUrl(draft.logo); const header = draft.defaults.header;
  return <section className="brand-preview" aria-label={t({ key: "company.brandPreview" })}><h3>{t({ key: "company.brandPreview" })}</h3><div className={"sample-invoice has-" + header} data-header={header}>
    <div className="sample-invoice-heading"><div className="sample-invoice-header" aria-hidden="true" />
      <p className="sample-invoice-number">{t({ key: "company.invoiceNumber" })} <strong>1001</strong></p><div className="sample-invoice-logo">{logo && <img src={logo} alt={t({ key: "company.previewLogo" })} />}</div><p className="sample-invoice-title">{t({ key: "company.sampleInvoice" })}</p>
    </div><div className="sample-invoice-body"><div className="sample-parties"><p><span>{t({ key: "company.from" })}</span>Joe Doe</p><p><span>{t({ key: "company.to" })}</span>{t({ key: "company.sampleClient" })}</p></div><span className="sample-pay">{t({ key: "company.payInvoice" })}</span></div>
  </div></section>;
}
